package com.rheoson.app

import android.app.Application
import android.app.ActivityManager
import android.content.Context
import android.os.SystemClock
import coil.EventListener
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.annotation.ExperimentalCoilApi
import coil.disk.DiskCache
import coil.memory.MemoryCache
import coil.request.ErrorResult
import coil.request.ImageRequest
import coil.request.SuccessResult
import com.rheoson.app.data.local.CacheStoragePolicy
import com.rheoson.app.data.local.SessionPreferences
import com.rheoson.app.data.local.SettingsPreferences
import com.rheoson.app.data.repository.ThemeRepository
import com.rheoson.app.widget.WidgetUpdater
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import java.util.concurrent.atomic.AtomicLong
import javax.inject.Inject

@HiltAndroidApp
class RheosonApplication : Application(), ImageLoaderFactory {

    @Inject lateinit var themeRepository: dagger.Lazy<ThemeRepository>
    @Inject lateinit var applicationScope: CoroutineScope
    @Inject lateinit var okHttpClient: dagger.Lazy<okhttp3.OkHttpClient>
    @Inject lateinit var innerTubeMusicApi: dagger.Lazy<com.rheoson.app.data.music.InnerTubeMusicApi>
    @Inject lateinit var ytMusicSyncManager: dagger.Lazy<com.rheoson.app.data.ytmusic.YtMusicSyncManager>
    @Inject lateinit var ytMusicHistorySyncManager: dagger.Lazy<com.rheoson.app.data.ytmusic.YtMusicHistorySyncManager>
    @Inject lateinit var likedSongsManager: dagger.Lazy<com.rheoson.app.data.playlist.LikedSongsManager>
    @Inject lateinit var trackDownloadManager: dagger.Lazy<com.rheoson.app.data.download.TrackDownloadManager>
    @Inject lateinit var autoSaveLikedManager: dagger.Lazy<com.rheoson.app.data.download.AutoSaveLikedManager>
    @Inject lateinit var discordPresenceManager: dagger.Lazy<com.rheoson.app.presence.DiscordPresenceManager>
    @Inject lateinit var appLocaleManager: dagger.Lazy<com.rheoson.app.util.AppLocaleManager>
    @Inject lateinit var ytMusicAuthManager: dagger.Lazy<com.rheoson.app.data.ytmusic.YtMusicAuthManager>
    @Inject lateinit var authRepository: dagger.Lazy<com.rheoson.app.data.repository.AuthRepository>
    @Inject lateinit var settingsPreferences: SettingsPreferences
    @Inject lateinit var sessionPreferences: dagger.Lazy<SessionPreferences>

    @Volatile private var cacheTrackingImageLoader: ImageLoader? = null
    private val artworkCacheRefreshAt = AtomicLong(0L)

    override fun attachBaseContext(base: Context) {
        // Pin the selected locale before any component (providers, services,
        // widgets) can load resources with the wrong configuration.
        super.attachBaseContext(com.rheoson.app.util.AppLocaleManager.wrap(base))
        // Content providers (including AndroidX startup/profile components)
        // are created before Application.onCreate(). Install diagnostics here
        // so failures in that earlier device-dependent phase are not lost.
        // This replaces CrashGuard: it records the same uncaught exceptions plus
        // ANRs, native crashes and low-memory kills, keeping the last 10 as
        // separate readable files instead of one truncating log.
        // The trail starts first: Diagnostics records the previous session end on
        // its own thread, and that thread writes a trail marker. Started before
        // begin(), the marker found no file and vanished silently.
        StartupTrail.begin(this)
        com.rheoson.app.diagnostics.Diagnostics.install(this)
        StartupTrail.mark("app.attach")
    }

    override fun onCreate() {
        super.onCreate()
        StartupTrail.mark("app.onCreate.start")
        // After Diagnostics (attachBaseContext): Sentry's crash handler chains to its recorder.
        runCatching { com.rheoson.app.diagnostics.SentryReporting.start(this) }
        runCatching { com.rheoson.app.diagnostics.AnalyticsReporting.start(this) }
        applicationScope.launch(Dispatchers.IO) {
            try {
                sessionPreferences.get().session
                    .filter { it.isLoaded }
                    .map { it.username }
                    .distinctUntilChanged()
                    .collect { username ->
                        com.rheoson.app.diagnostics.AnalyticsReporting.setAccount(username)
                    }
            } catch (cancellation: CancellationException) {
                throw cancellation
            } catch (error: Throwable) {
                com.rheoson.app.diagnostics.AppLog.e("Analytics", "Account identity sync disabled", error)
            }
        }
        applicationScope.launch(Dispatchers.IO) {
            runCatching {
                kotlinx.coroutines.flow.combine(
                    ytMusicAuthManager.get().connection,
                    authRepository.get().authState,
                    sessionPreferences.get().guestMode,
                    settingsPreferences.settings,
                ) { yt, auth, guestMode, misc ->
                    buildMap<String, Any> {
                        put("app_version", BuildConfig.VERSION_NAME)
                        put("app_build", BuildConfig.VERSION_CODE)
                        put("android_sdk", android.os.Build.VERSION.SDK_INT)
                        put("locale", java.util.Locale.getDefault().toLanguageTag())
                        put("device_model", "${android.os.Build.MANUFACTURER} ${android.os.Build.MODEL}".trim())
                        put("android_version", android.os.Build.VERSION.RELEASE.orEmpty())
                        put("youtube_connected", yt.isConnected)
                        if (yt.isConnected) {
                            put("youtube_account", yt.accountName)
                            yt.channelHandle?.takeIf { it.isNotBlank() }?.let { put("youtube_channel", it) }
                        }
                        val lastFmUser = (auth as? com.rheoson.app.data.model.AuthState.SignedIn)?.username
                        put("lastfm_connected", !lastFmUser.isNullOrBlank())
                        if (!lastFmUser.isNullOrBlank()) put("lastfm_username", lastFmUser)
                        put("guest_mode", guestMode)
                        put(
                            "account_type",
                            when {
                                yt.isConnected -> "youtube"
                                !lastFmUser.isNullOrBlank() -> "lastfm"
                                guestMode -> "guest"
                                else -> "none"
                            },
                        )
                        put("wifi_streaming_quality", misc.wifiStreamingQuality)
                        put("cellular_streaming_quality", misc.cellularStreamingQuality)
                        put("download_quality", misc.downloadQuality)
                        put("lossless_streaming", misc.preferLosslessStreaming)
                        put("bit_perfect", misc.isBitPerfectEnabled)
                        put("lyrics_provider", misc.lyricsProvider.id)
                        put("recommendation_source", misc.recommendationSource.id)
                        put("podcasts_enabled", misc.podcastsEnabled)
                        put("home_chip_strip_visible", misc.homeChipStripVisible)
                        put("canvas_enabled", misc.canvasEnabled)
                        put("autoplay_similar", misc.autoplaySimilarEnabled)
                        put("crossfade_enabled", misc.crossfadeEnabled)
                        put("download_structure", misc.downloadStructure.id)
                    }
                }.distinctUntilChanged().collect { properties ->
                    com.rheoson.app.diagnostics.AnalyticsReporting.updatePerson(properties)
                }
            }
        }
        runCatching { com.rheoson.app.util.AppVisibility.install(this) }
        // Sync per-app locale (Settings -> Language) before any UI is drawn.
        // AppCompat restores the last requested locale itself; the collector
        // inside keeps it in sync with DataStore afterwards.
        runCatching { appLocaleManager.get().start() }
        runCatching { com.rheoson.app.playback.PlaybackDiagnostics.install(this) }
        runCatching { com.rheoson.app.data.music.potoken.BotGuardTokenGenerator.initialize(this) }
        // Both touch disk or build heavy statics (SimpleCache scans its directory and opens
        // SQLite; LyricsTranslation's initialiser compiles ICU regexes), so they stay off the
        // main thread. CanvasCache.init is idempotent and synchronized, and translation only
        // reads cacheDir later from a suspend call, so late assignment is safe.
        applicationScope.launch(Dispatchers.IO) {
            runCatching { com.rheoson.app.data.canvas.CanvasCache.init(this@RheosonApplication) }
            // On-demand lyric translation/romanization keeps its bounded result
            // cache under the app cache directory so Android may reclaim it.
            runCatching { com.rheoson.app.data.lyrics.LyricsTranslation.cacheDir = cacheDir }
            // Warm regex-heavy static initialisers here so the first lyrics or scrobble call on the
            // main thread finds them already built (RHEOSON-ANDROID-1H, 1G2).
            runCatching { com.rheoson.app.data.lyrics.LyricsSanitizer.sanitizePlain("") }
            runCatching { com.rheoson.app.util.cleanScrobbleMetadata("", "") }
        }
        // First-song OPUS warmup: visitorData + BotGuard must be
        // ready before the first tap, not 2.5s after. Immediate and never
        // throws; the delayed block below keeps the rest lazy.
        // Duplicate launcher icons after an update or icon change: make sure only
        // the saved icon's alias is enabled. No-op when already correct.
        applicationScope.launch(Dispatchers.IO) {
            runCatching { themeRepository.get().reconcileAppIcon() }
        }
        applicationScope.launch(Dispatchers.IO) {
            // Hydrate saved heart keys immediately so Liked Songs show pink on first open.
            runCatching { likedSongsManager.get().hydrate() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Liked Songs hydration failed", it) }
        }
        // Delay the InnerTube/WebView warmup past the first frames: loading
        // the WebView and compiling the QuickJS cipher scripts took ~2.2 s of
        // CPU and GC and caused skipped frames on the Home screen at launch.
        applicationScope.launch(Dispatchers.IO) {
            delay(PREWARM_PLAYBACK_DELAY_MS)
            // Warm the InnerTube web config (visitor data) so the first
            // playback's direct-URL fast path can attach it immediately.
            runCatching { innerTubeMusicApi.get().preWarmPlayback() }
        }
        // Restore the saved combined cache budget off the main thread; the
        // startup image loader no longer blocks on DataStore for it.
        applicationScope.launch(Dispatchers.IO) {
            runCatching {
                settingsPreferences.storageCacheLimitMb.collect { limitMb ->
                    CacheStoragePolicy.setLimitMb(limitMb)
                }
            }
        }
        applicationScope.launch(Dispatchers.IO) {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            // A process kill can bypass TrackDownloadManager's finally block
            // and strand a full lossless track in cache. Remove only old temp
            // files so cleanup cannot race a newly started download.
            runCatching {
                val orphanCutoff = System.currentTimeMillis() - ORPHAN_TEMP_MAX_AGE_MS
                // Every temp prefix the download/tag/transcode pipeline can
                // leave behind: raw payloads, remuxes, tagged copies,
                // rename backups and transcoder intermediates. Stranded
                // multi-MB files otherwise accumulate with every download.
                val orphanPrefixes = setOf(
                    "dl_raw_", "dl_remux_", "tagged_",
                    "untagged_", "trans_pcm_", "trans_flac_",
                )
                cacheDir.listFiles { file ->
                    file.isFile &&
                        orphanPrefixes.any { prefix -> file.name.startsWith(prefix) } &&
                        file.lastModified() < orphanCutoff
                }?.forEach { file -> runCatching { file.delete() } }
            }
            runCatching { likedSongsManager.get().start() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Liked Songs startup disabled", it) }
        }
        // YouTube Music playlist sync heartbeat (no-ops until an account is
        // connected AND sync is enabled in Settings).
        applicationScope.launch {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { ytMusicSyncManager.get().start() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "YT sync startup disabled", it) }
        }
        // YouTube Music playback-history sync (no-ops until an account is
        // connected AND history sync is enabled in Settings — on by default).
        // Observes playback state only; it can never affect audio delivery.
        applicationScope.launch {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { ytMusicHistorySyncManager.get().start() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "YT history sync startup disabled", it) }
        }
        applicationScope.launch(Dispatchers.IO) {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { com.rheoson.app.data.newreleases.NewReleaseNotifications.schedule(this@RheosonApplication) }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "New release notifications unavailable", it) }
        }
        // Reconcile public download directory & MediaStore with local database
        // asynchronously on startup so offline playback works immediately.
        applicationScope.launch(Dispatchers.IO) {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { trackDownloadManager.get().restoreDownloadsAfterReinstall() }
            runCatching { trackDownloadManager.get().syncDownloadsFromStorage() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Download sync startup failed", it) }
        }
        // Auto-save liked songs on play (no-ops unless the switch is on).
        applicationScope.launch {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { autoSaveLikedManager.get().start() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Auto-save liked startup disabled", it) }
        }
        // Discord Rich Presence (no-ops unless the switch is on AND the Discord
        // app is installed and signed in). Observes playback state only; it can
        // never affect audio delivery, and every failure stays contained here so
        // a missing Discord install cannot reach startup.
        applicationScope.launch {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            runCatching { discordPresenceManager.get().start() }
                .onFailure { com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Discord presence startup disabled", it) }
        }
        // A widget is a separate RemoteViews surface, so it needs an explicit
        // refresh whenever Rheoson's live theme changes. The widget's palette
        // only consumes primary/onPrimary (every other role is fixed), so
        // dedupe on those — otherwise ANY DataStore settings change (pins,
        // toggles, font) rebuilt every placed widget.
        applicationScope.launch(Dispatchers.IO) {
            delay(OPTIONAL_STARTUP_DELAY_MS)
            try {
                themeRepository.get().uiState
                    .map { it.colorScheme.primary to it.colorScheme.onPrimary }
                    .distinctUntilChanged()
                    .collect {
                        WidgetUpdater.refreshTheme(this@RheosonApplication)
                    }
            } catch (cancellation: CancellationException) {
                throw cancellation
            } catch (error: Throwable) {
                com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Widget theme observer disabled", error)
            }
        }
        StartupTrail.mark("app.onCreate.end")
    }

    /**
     * App-wide Coil configuration (purely a performance concern — request
     * semantics are unchanged):
     *  - respectCacheHeaders(false): Last.fm / iTunes artwork URLs are
     *    immutable, but their CDNs send conservative cache headers; honoring
     *    them meant already-seen artwork could be re-fetched over the
     *    network on later scroll-bys. Ignoring the headers makes the disk
     *    cache authoritative, so each artwork downloads at most once.
     *  - Bounded, explicit memory/disk caches so scroll-bys of previously
     *    seen rows are pure in-memory hits.
     *  - Hardware acceleration enabled for fast GPU texture uploading.
     */
    /**
     * Gives memory back when One UI / Android asks, so Rheoson is a less
     * attractive low-memory-kill target. Coil already trims its own cache.
     * Only once the process is an idle background app (TRIM_MEMORY_BACKGROUND
     * and above: no visible UI and no playback foreground service) is the
     * headless BotGuard WebView released; playback rebuilds it on demand.
     */
    @Suppress("DEPRECATION")
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= android.content.ComponentCallbacks2.TRIM_MEMORY_BACKGROUND) {
            applicationScope.launch {
                runCatching { com.rheoson.app.data.music.potoken.BotGuardTokenGenerator.releaseForMemoryPressure() }
            }
        }
    }

    @OptIn(ExperimentalCoilApi::class)
    override fun newImageLoader(): ImageLoader {
        val lowRamDevice = runCatching {
            (getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager)?.isLowRamDevice == true
        }.getOrDefault(false)
        val imageClient = try {
            okHttpClient.get().newBuilder()
            .dispatcher(okhttp3.Dispatcher().apply {
                // Bound decode/network bursts: artwork hosts are shared by
                // many visible rows, and 128 simultaneous responses can turn
                // into a GC/decode storm on mobile CPUs.
                maxRequests = if (lowRamDevice) 16 else 48
                maxRequestsPerHost = if (lowRamDevice) 4 else 8
            })
            .connectionPool(okhttp3.ConnectionPool(if (lowRamDevice) 8 else 16, 5, java.util.concurrent.TimeUnit.MINUTES))
            .connectTimeout(8, java.util.concurrent.TimeUnit.SECONDS)
            .readTimeout(10, java.util.concurrent.TimeUnit.SECONDS)
            .build()
        } catch (error: Exception) {
            com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Shared artwork client unavailable; using isolated client", error)
            okhttp3.OkHttpClient.Builder().build()
        } catch (error: LinkageError) {
            com.rheoson.app.diagnostics.AppLog.e("RheosonStartup", "Shared artwork client unsupported; using isolated client", error)
            okhttp3.OkHttpClient.Builder().build()
        }

        val imageLoader = ImageLoader.Builder(this)
            .okHttpClient(imageClient)
            .memoryCache {
                MemoryCache.Builder(this)
                    .maxSizePercent(if (lowRamDevice) 0.08 else 0.18)
                    .build()
            }
            .diskCache {
                val imageCacheLimitBytes = CacheStoragePolicy.imageCacheBytes(lowRamDevice)
                DiskCache.Builder()
                    .directory(cacheDir.resolve("image_cache"))
                    .maxSizeBytes(imageCacheLimitBytes)
                    .build()
            }
            .eventListenerFactory {
                object : EventListener {
                    private fun updateCacheSize() {
                        refreshArtworkCacheUsage()
                    }

                    override fun onSuccess(request: ImageRequest, result: SuccessResult) {
                        updateCacheSize()
                    }

                    override fun onError(request: ImageRequest, result: ErrorResult) {
                        updateCacheSize()
                    }

                    override fun onCancel(request: ImageRequest) {
                        updateCacheSize()
                    }
                }
            }
            .respectCacheHeaders(false)
            .allowHardware(true)
            .crossfade(150)
            .build()
        cacheTrackingImageLoader = imageLoader
        applicationScope.launch(Dispatchers.IO) { refreshArtworkCacheUsage() }
        return imageLoader
    }

    @OptIn(ExperimentalCoilApi::class)
    private fun refreshArtworkCacheUsage() {
        // DiskLruCache.size() takes its journal lock and has blocked main for
        // >150 ms during startup. Coil reports every image completion on main,
        // so scan off-main and coalesce bursts instead of stalling per image.
        val now = SystemClock.elapsedRealtime()
        val last = artworkCacheRefreshAt.get()
        if (now - last < 2_000L) return
        if (!artworkCacheRefreshAt.compareAndSet(last, now)) return
        applicationScope.launch(Dispatchers.IO) {
            CacheStoragePolicy.setArtworkCacheBytes(
                runCatching { cacheTrackingImageLoader?.diskCache?.size ?: 0L }.getOrDefault(0L),
            )
        }
    }

    private companion object {
        const val ORPHAN_TEMP_MAX_AGE_MS = 6L * 60 * 60 * 1000
        const val OPTIONAL_STARTUP_DELAY_MS = 2_500L
        const val PREWARM_PLAYBACK_DELAY_MS = 5_000L
    }
}
