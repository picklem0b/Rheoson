package com.rheoson.wear

import android.app.Application
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.memory.MemoryCache
import com.rheoson.wear.data.WearRepository
import com.rheoson.wear.sync.WearSyncClient
import com.rheoson.wear.playback.WearCacheManager
import com.rheoson.wear.playback.WatchPlaybackController
import com.rheoson.wear.playback.WatchStreamResolver
import okhttp3.OkHttpClient

class WearApp : Application(), ImageLoaderFactory {
    lateinit var repository: WearRepository
        private set
    lateinit var syncClient: WearSyncClient
        private set
    internal lateinit var cacheManager: WearCacheManager
        private set
    internal lateinit var streamResolver: WatchStreamResolver
        private set
    internal lateinit var playbackController: WatchPlaybackController
        private set

    override fun onCreate() {
        super.onCreate()
        startSentry()
        instance = this
        repository = WearRepository(this)
        syncClient = WearSyncClient(this, repository)
        cacheManager = WearCacheManager(this)
        streamResolver = WatchStreamResolver(OkHttpClient())
        playbackController = WatchPlaybackController(this, repository, syncClient)
    }

    val isSentryEnabled: Boolean
        get() = getSharedPreferences("sentry_reporting", MODE_PRIVATE).getBoolean("enabled", true)

    fun setSentryEnabled(enabled: Boolean) {
        getSharedPreferences("sentry_reporting", MODE_PRIVATE).edit().putBoolean("enabled", enabled).apply()
        if (enabled) startSentry() else io.sentry.Sentry.close()
    }

    private fun startSentry() {
        if (!isSentryEnabled || BuildConfig.SENTRY_DSN.isBlank() || io.sentry.Sentry.isEnabled()) return
        runCatching {
            io.sentry.android.core.SentryAndroid.init(this) { options ->
                options.dsn = BuildConfig.SENTRY_DSN
                options.environment = if (BuildConfig.DEBUG) "debug" else "production"
                options.tracesSampleRate = if (BuildConfig.DEBUG) 1.0 else 0.02
                options.logs.isEnabled = true
                options.isAnrEnabled = true
                // No replay on the watch: small screen, tight battery.
                options.isSendDefaultPii = false
                com.rheoson.core.diagnostics.SentryPrivacy.install(options)
            }
        }
    }

    override fun newImageLoader(): ImageLoader = ImageLoader.Builder(this)
        .memoryCache { MemoryCache.Builder(this).maxSizeBytes(4 * 1024 * 1024).build() }
        .crossfade(false)
        .build()

    companion object {
        lateinit var instance: WearApp
            private set
    }
}
