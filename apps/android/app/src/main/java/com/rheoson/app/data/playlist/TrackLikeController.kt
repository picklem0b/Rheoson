package com.rheoson.app.data.playlist

import com.rheoson.app.data.generate.GeneratedTrack
import com.rheoson.app.data.generate.LocalAudioFormats
import com.rheoson.app.data.generate.youtubeVideoIdOrNull
import com.rheoson.app.data.local.db.DownloadedTrackDao
import com.rheoson.app.data.localmusic.LocalOfflineRepository
import com.rheoson.app.data.ytmusic.YtMusicAuthManager
import com.rheoson.app.diagnostics.AnalyticsReporting
import com.rheoson.app.playback.PlayableTrack
import com.rheoson.app.playback.isLocalTrack
import com.rheoson.app.playback.toGeneratedTrack
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

/**
 * Coordinates local heart state and optional YouTube Music account likes:
 *
 * - Device-local files (no YouTube id) persist into [LocalOfflineRepository],
 *   isolated from online Liked Songs, Spotify, Last.fm, and YouTube sync.
 * - Online/streaming tracks persist into the local Liked Songs playlist via
 *   [LikedSongsManager].
 * - Both player controls use this same desired state; account sync follows it.
 */
@Singleton
class TrackLikeController @Inject constructor(
    private val likedSongsManager: LikedSongsManager,
    private val localOfflineRepository: LocalOfflineRepository,
    private val ytAuth: YtMusicAuthManager,
    private val downloadedTrackDao: DownloadedTrackDao,
    applicationScope: CoroutineScope,
) {
    val youTubeConnection = ytAuth.connection

    val likedTrackKeys: StateFlow<Set<String>> = combine(
        likedSongsManager.likedTrackKeys,
        localOfflineRepository.likedUrls,
    ) { onlineKeys, offlineUrls ->
        if (offlineUrls.isEmpty()) onlineKeys
        else onlineKeys + offlineUrls.map { "local:$it" }
    }.stateIn(
        scope = applicationScope,
        started = SharingStarted.Eagerly,
        initialValue = likedSongsManager.likedTrackKeys.value +
            localOfflineRepository.likedUrls.value.map { "local:$it" },
    )

    fun isLiked(track: PlayableTrack, likedKeys: Set<String> = likedTrackKeys.value): Boolean =
        if (isDeviceLocalTrack(track)) {
            val norm = LocalAudioFormats.importedPathOrNull(track.playbackUrl) ?: return false
            // A downloaded copy of a song in Liked Songs is still that liked song.
            localOfflineRepository.isLiked(norm) || "local:$norm" in likedKeys ||
                track.onlineSong().isLikedIn(likedKeys)
        } else {
            track.onlineSong().isLikedIn(likedKeys)
        }

    /** Flips the local heart. Returns the new state; throws when storage could not be updated. */
    suspend fun toggle(track: PlayableTrack): Boolean {
        val localUrl = deviceLocalUrl(track)
        val liked = if (localUrl != null) {
            // A downloaded copy stays tied to its Liked Songs entry in both directions.
            if (isInLikedSongs(track) || isDownloadedCopy(track)) {
                val desired = !isLiked(track)
                applyLocalLike(track, localUrl, desired)
                desired
            } else {
                localOfflineRepository.toggleLike(localUrl)
            }
        } else {
            likedSongsManager.toggle(track.onlineSong())
        }
        reportLike(liked, track, "toggle")
        return liked
    }

    /** Idempotent local like for artwork double-tap: it never unlikes. */
    suspend fun like(track: PlayableTrack): Boolean {
        val localUrl = deviceLocalUrl(track)
        val liked = if (localUrl != null) {
            localOfflineRepository.setLiked(localUrl, true)
            if (isDownloadedCopy(track)) likedSongsManager.like(track.onlineSong())
            true
        } else {
            likedSongsManager.like(track.onlineSong())
        }
        reportLike(liked, track, "double_tap")
        return liked
    }

    /** Idempotent media rating / explicit like command. */
    suspend fun setLiked(track: PlayableTrack, liked: Boolean): Boolean {
        val localUrl = deviceLocalUrl(track)
        val result = if (localUrl != null) {
            applyLocalLike(track, localUrl, liked)
            liked
        } else {
            likedSongsManager.setLiked(track.onlineSong(), liked)
        }
        reportLike(result, track, "set")
        return result
    }

    private suspend fun applyLocalLike(track: PlayableTrack, localUrl: String, liked: Boolean) {
        localOfflineRepository.setLiked(localUrl, liked)
        if (!liked && isInLikedSongs(track)) likedSongsManager.setLiked(track.onlineSong(), false)
        else if (liked && isDownloadedCopy(track)) likedSongsManager.setLiked(track.onlineSong(), true)
    }

    private fun reportLike(liked: Boolean, track: PlayableTrack, action: String) {
        AnalyticsReporting.capture(
            if (liked) "track_liked" else "track_unliked",
            mapOf("action" to action, "is_local" to isDeviceLocalTrack(track)),
        )
    }

    /** A local file that matches a download is the downloaded copy of an online song, not a user's own file. */
    private suspend fun isDownloadedCopy(track: PlayableTrack): Boolean =
        runCatching { downloadedTrackDao.findByTitleAndArtist(track.title, track.artist) != null }.getOrDefault(false)

    private fun isInLikedSongs(track: PlayableTrack): Boolean =
        track.onlineSong().isLikedIn(likedSongsManager.likedTrackKeys.value)

    /** The song without its file path: a path would hide the title and YouTube id from the liked check. */
    private fun PlayableTrack.onlineSong(): GeneratedTrack = toGeneratedTrack().copy(
        url = videoId?.takeIf { it.isNotBlank() }?.let { "https://music.youtube.com/watch?v=$it" }.orEmpty(),
    )

    fun canUseYouTubeLike(track: PlayableTrack?): Boolean =
        track != null && ytAuth.connection.value.isConnected && youTubeIdOf(track) != null

    private fun isDeviceLocalTrack(track: PlayableTrack): Boolean = deviceLocalUrl(track) != null

    private fun deviceLocalUrl(track: PlayableTrack): String? {
        if (!track.videoId.isNullOrBlank() || !track.isLocalTrack()) return null
        return LocalAudioFormats.importedPathOrNull(track.playbackUrl)
    }

    private fun youTubeIdOf(track: PlayableTrack): String? =
        track.videoId?.takeIf { it.isNotBlank() } ?: track.toGeneratedTrack().youtubeVideoIdOrNull()

}
