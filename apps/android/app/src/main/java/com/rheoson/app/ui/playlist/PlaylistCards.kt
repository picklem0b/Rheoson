package com.rheoson.app.ui.playlist

import com.rheoson.app.ui.icons.AppIcons
import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.clickable
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import com.rheoson.app.R
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.rheoson.app.data.generate.GeneratedTrack
import com.rheoson.app.data.playlist.SavedPlaylist
import com.rheoson.app.data.playlist.LIKED_SONGS_MODE
import com.rheoson.app.data.playlist.isYouTubeOnly
import com.rheoson.app.playback.toPlayableTrack
import com.rheoson.app.ui.common.ArtworkImage
import com.rheoson.app.ui.common.ExpressiveHeader
import com.rheoson.app.ui.common.ExpressiveMotion
import com.rheoson.app.ui.common.GroupOuterRadius
import com.rheoson.app.ui.common.PlaylistCover
import com.rheoson.app.ui.common.TrackContextMenuSheet
import com.rheoson.app.ui.common.TrackMenuCapabilities
import com.rheoson.app.ui.common.TrackMenuTarget
import com.rheoson.app.ui.common.adaptiveContentWidth
import com.rheoson.app.ui.shell.FloatingNavDefaults
import com.rheoson.app.ui.theme.ExpressivePillShape
import com.rheoson.app.ui.theme.liquidGlassCardBorder
import com.rheoson.app.ui.theme.liquidGlassCardChrome
import com.rheoson.app.ui.theme.liquidGlassCardColor
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Faithful port of playlist.js's saved-playlists screen (§4): card list
 * backed by Room via PlaylistViewModel, expand/collapse with lazy track
 * rendering, export bottom sheet (CSV/M3U) and delete — plus the shared track context
 * menu (§1.7) with Copy + Delete Scrobble enabled (this screen's full
 * capability set, matching the original's playlist.js menu exactly).
 */

@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
internal fun PlaylistCard(
    playlist: SavedPlaylist,
    isNewest: Boolean,
    position: com.rheoson.app.ui.common.GroupPosition,
    currentTrack: com.rheoson.app.playback.PlayableTrack?,
    isPlaying: Boolean,
    playbackSource: String,
    onClick: () -> Unit,
    onExport: () -> Unit,
    onRename: () -> Unit,
    onEditCover: () -> Unit,
    onTogglePin: () -> Unit,
    onDownload: () -> Unit,
    onDelete: () -> Unit,
    onMakeLocal: () -> Unit,
    onPlay: () -> Unit,
    isSelected: Boolean = false,
    onLongClick: () -> Unit = {},
) {
    val clipboard = androidx.compose.ui.platform.LocalClipboardManager.current
    val haptic = androidx.compose.ui.platform.LocalHapticFeedback.current
    val isThisPlaylistPlaying = isPlaying && playbackSource == playlist.title
    var menuExpanded by remember { mutableStateOf(false) }

    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    // Hoisted above the tracks-empty branch: remember calls must run
    // unconditionally so slot-table positions stay stable when YTM sync
    // flips tracks between empty and non-empty.
    val playInteractionSource = remember { MutableInteractionSource() }
    val isPlayPressed by playInteractionSource.collectIsPressedAsState()
    val playScale by animateFloatAsState(
        targetValue = if (isPlayPressed) 0.88f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "playScale",
    )
    val cardScale by animateFloatAsState(
        targetValue = if (isPressed) 0.975f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "cardPress",
    )
    val cardBackground by animateColorAsState(
        targetValue = liquidGlassCardColor(
            when {
                isSelected -> MaterialTheme.colorScheme.primaryContainer
                isThisPlaylistPlaying -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
                else -> MaterialTheme.colorScheme.surfaceContainerHigh
            },
        ),
        animationSpec = tween(350),
        label = "cardBg",
    )
    val cardShape = com.rheoson.app.ui.common.groupShape(position)

    Card(
        shape = cardShape,
        border = liquidGlassCardBorder(),
        colors = CardDefaults.cardColors(containerColor = cardBackground),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = Modifier
            .fillMaxWidth()
            .liquidGlassCardChrome(cardShape)
            .graphicsLayer {
                scaleX = cardScale
                scaleY = cardScale
            },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .combinedClickable(
                    interactionSource = interactionSource,
                    indication = null,
                    onClick = {
                        haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.ContextClick)
                        onClick()
                    },
                    onLongClick = {
                        haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress)
                        onLongClick()
                    },
                )
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(60.dp)) {
                PlaylistCover(playlist = playlist, modifier = Modifier.fillMaxSize(), cornerRadius = 14.dp)
                if (isThisPlaylistPlaying) {
                    com.rheoson.app.ui.player.PlayingWaveBars(
                        Modifier.align(Alignment.BottomEnd).padding(4.dp).size(24.dp, 18.dp),
                    )
                }
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        playlist.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    if (playlist.isPinned) {
                        Spacer(Modifier.width(6.dp))
                        Icon(
                            AppIcons.PushPin,
                            contentDescription = stringResource(R.string.pl_pinned_cd),
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(16.dp).graphicsLayer { rotationZ = -32f },
                        )
                    }
                }
                Spacer(Modifier.height(2.dp))
                Text(
                    if (playlist.isYouTubeOnly) {
                        "YouTube Music • ${playlist.remoteTrackCount?.let { stringResource(R.string.pl_yt_tracks, it) } ?: stringResource(R.string.pl_yt_connected)}"
                    } else {
                        stringResource(R.string.pl_subtitle_local, playlist.tracks.size, formatDate(playlist.createdAtMillis))
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    softWrap = true,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            // Quick play button
            if (playlist.tracks.isNotEmpty()) {
                Surface(
                    onClick = onPlay,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    interactionSource = playInteractionSource,
                    modifier = Modifier
                        .size(38.dp)
                        .graphicsLayer {
                            scaleX = playScale
                            scaleY = playScale
                        },
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            AppIcons.PlayArrow,
                            contentDescription = stringResource(R.string.pl_play_cd),
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }
                Spacer(Modifier.width(4.dp))
            }

            // More options menu
            Box {
                IconButton(onClick = { menuExpanded = true }, modifier = Modifier.size(36.dp)) {
                    Icon(
                        AppIcons.MoreVert,
                        contentDescription = stringResource(R.string.pl_options_cd),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                }
                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false },
                    shape = RoundedCornerShape(22.dp),
                    containerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                    tonalElevation = 4.dp,
                    shadowElevation = 10.dp,
                ) {
                    DropdownMenuItem(
                        text = { Text(if (playlist.isPinned) stringResource(R.string.pl_unpin) else stringResource(R.string.pl_pin)) },
                        leadingIcon = { Icon(AppIcons.PushPin, contentDescription = null, modifier = Modifier.graphicsLayer { rotationZ = -32f }) },
                        onClick = { onTogglePin(); menuExpanded = false },
                    )
                    val isLocalSongs = playlist.mode == com.rheoson.app.data.playlist.LOCAL_SONGS_MODE
                    if (!isLocalSongs) DropdownMenuItem(
                        text = { Text(stringResource(R.string.pl_download_all)) },
                        leadingIcon = { Icon(AppIcons.Download, contentDescription = null) },
                        onClick = { onDownload(); menuExpanded = false },
                    )
                    if (playlist.isYouTubeOnly) {
                        DropdownMenuItem(
                            text = { Text(stringResource(R.string.pl_make_local)) },
                            leadingIcon = { Icon(AppIcons.BookmarkAdd, contentDescription = null) },
                            onClick = { onMakeLocal(); menuExpanded = false },
                        )
                    } else {
                        DropdownMenuItem(
                            text = { Text(stringResource(R.string.pl_change_cover)) },
                            leadingIcon = { Icon(AppIcons.PhotoLibrary, contentDescription = null) },
                            onClick = { onEditCover(); menuExpanded = false },
                        )
                        if (playlist.mode != LIKED_SONGS_MODE) {
                            DropdownMenuItem(
                                text = { Text(stringResource(R.string.common_rename)) },
                                leadingIcon = { Icon(AppIcons.Edit, contentDescription = null) },
                                onClick = { onRename(); menuExpanded = false },
                            )
                        }
                    }
                    if (!playlist.isYouTubeOnly) {
                        DropdownMenuItem(
                            text = { Text(stringResource(R.string.common_export)) },
                            leadingIcon = { Icon(AppIcons.Share, contentDescription = null) },
                            onClick = { onExport(); menuExpanded = false },
                        )
                    }
                    if (!isLocalSongs) DropdownMenuItem(
                        text = { Text(stringResource(R.string.common_delete), color = MaterialTheme.colorScheme.error) },
                        leadingIcon = { Icon(AppIcons.Delete, contentDescription = null, tint = MaterialTheme.colorScheme.error) },
                        onClick = { onDelete(); menuExpanded = false },
                    )
                }
            }
        }
    }
}

/** Full-width Library card for Local songs and Downloads, styled like a Liked songs playlist card. */
@Composable
private fun LibraryHeroCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    shape: androidx.compose.ui.graphics.Shape,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    onPlay: (() -> Unit)? = null,
    playContentDescription: String? = null,
    badgeOverlay: (@Composable BoxScope.() -> Unit)? = null,
) {
    val haptic = androidx.compose.ui.platform.LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val cardScale by animateFloatAsState(
        targetValue = if (isPressed) 0.975f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "libraryHeroScale",
    )
    val playInteractionSource = remember { MutableInteractionSource() }
    val isPlayPressed by playInteractionSource.collectIsPressedAsState()
    val playScale by animateFloatAsState(
        targetValue = if (isPlayPressed) 0.88f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "libraryHeroPlayScale",
    )

    Card(
        shape = shape,
        border = liquidGlassCardBorder(),
        colors = CardDefaults.cardColors(
            containerColor = liquidGlassCardColor(MaterialTheme.colorScheme.surfaceContainerHigh),
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = modifier
            .fillMaxWidth()
            .liquidGlassCardChrome(shape)
            .graphicsLayer {
                scaleX = cardScale
                scaleY = cardScale
            },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(interactionSource = interactionSource, indication = null) {
                    haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.ContextClick)
                    onClick()
                }
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(60.dp)) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.fillMaxSize(),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = icon,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onPrimaryContainer,
                            modifier = Modifier.size(28.dp),
                        )
                    }
                }
                badgeOverlay?.invoke(this)
            }

            Spacer(Modifier.width(14.dp))

            Column(Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    softWrap = true,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            if (onPlay != null) {
                Spacer(Modifier.width(4.dp))
                Surface(
                    onClick = onPlay,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    interactionSource = playInteractionSource,
                    modifier = Modifier
                        .size(38.dp)
                        .graphicsLayer {
                            scaleX = playScale
                            scaleY = playScale
                        },
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            AppIcons.PlayArrow,
                            contentDescription = playContentDescription,
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }
            }
        }
    }
}

/** Library's Downloads entry: side-by-side hero card opening the Downloads screen. */
@Composable
internal fun DownloadsHeroCard(
    downloadedCount: Int,
    onClick: () -> Unit,
    shape: androidx.compose.ui.graphics.Shape = RoundedCornerShape(GroupOuterRadius),
    modifier: Modifier = Modifier,
) {
    LibraryHeroCard(
        title = "Downloads",
        subtitle = if (downloadedCount > 0) stringResource(R.string.pd_track_count, downloadedCount) else "0 tracks",
        icon = AppIcons.Download,
        shape = shape,
        onClick = onClick,
        modifier = modifier,
    )
}

@Composable
internal fun LocalSongsHeroCard(
    playlist: SavedPlaylist,
    isPlaying: Boolean,
    playbackSource: String,
    onClick: () -> Unit,
    onPlay: () -> Unit = {},
    shape: androidx.compose.ui.graphics.Shape = RoundedCornerShape(GroupOuterRadius),
    modifier: Modifier = Modifier,
) {
    val isThisPlaylistPlaying = isPlaying && playbackSource == playlist.title
    LibraryHeroCard(
        title = "Local songs",
        subtitle = if (playlist.tracks.isNotEmpty()) {
            stringResource(R.string.pd_track_count, playlist.tracks.size)
        } else {
            stringResource(R.string.local_choose_folder)
        },
        icon = AppIcons.FolderOpen,
        shape = shape,
        onClick = onClick,
        modifier = modifier,
        onPlay = if (playlist.tracks.isNotEmpty()) onPlay else null,
        playContentDescription = stringResource(R.string.pl_play_cd),
        badgeOverlay = if (isThisPlaylistPlaying) {
            {
                com.rheoson.app.ui.player.PlayingWaveBars(
                    Modifier.align(Alignment.BottomEnd).padding(3.dp).size(20.dp, 16.dp),
                )
            }
        } else null,
    )
}

@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
internal fun SpotifyPlaylistCard(
    playlist: com.rheoson.app.data.playlist.SpotifyUserPlaylist,
    position: com.rheoson.app.ui.common.GroupPosition = com.rheoson.app.ui.common.GroupPosition.SINGLE,
    onClick: () -> Unit,
) {
    val haptic = androidx.compose.ui.platform.LocalHapticFeedback.current
    val isLiked = playlist.id == "liked"
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val cardScale by animateFloatAsState(
        targetValue = if (isPressed) 0.975f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "spCardScale",
    )

    val cardShape = com.rheoson.app.ui.common.groupShape(position)
    Card(
        shape = cardShape,
        border = liquidGlassCardBorder(),
        colors = CardDefaults.cardColors(
            containerColor = liquidGlassCardColor(MaterialTheme.colorScheme.surfaceContainerHigh),
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = Modifier
            .fillMaxWidth()
            .liquidGlassCardChrome(cardShape)
            .graphicsLayer {
                scaleX = cardScale
                scaleY = cardScale
            },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .combinedClickable(
                    interactionSource = interactionSource,
                    indication = null,
                    onClick = {
                        haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.ContextClick)
                        onClick()
                    },
                )
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(60.dp)
                    .clip(RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center,
            ) {
                if (isLiked) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                androidx.compose.ui.graphics.Brush.linearGradient(
                                    colors = listOf(
                                        androidx.compose.ui.graphics.Color(0xFF1DB954),
                                        androidx.compose.ui.graphics.Color(0xFF191414),
                                    ),
                                ),
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = AppIcons.Favorite,
                            contentDescription = null,
                            modifier = Modifier.size(26.dp),
                            tint = androidx.compose.ui.graphics.Color.White,
                        )
                    }
                } else if (!playlist.artworkUrl.isNullOrBlank()) {
                    coil.compose.AsyncImage(
                        model = playlist.artworkUrl,
                        contentDescription = playlist.name,
                        contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(MaterialTheme.colorScheme.surfaceContainerHighest),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = AppIcons.QueueMusic,
                            contentDescription = null,
                            modifier = Modifier.size(26.dp),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            Spacer(Modifier.width(14.dp))

            Column(Modifier.weight(1f)) {
                Text(
                    text = playlist.name,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.height(2.dp))
                val trackCount = playlist.trackCount
                Text(
                    text = when {
                        isLiked -> "Spotify • ${trackCount?.let { stringResource(R.string.pl_yt_tracks, it) } ?: stringResource(R.string.spotify_liked_songs_sub)}"
                        trackCount != null -> "Spotify • ${stringResource(R.string.pl_yt_tracks, trackCount)}"
                        else -> "Spotify"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    softWrap = true,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
internal fun OfflinePlaylistCard(
    playlist: com.rheoson.app.data.localmusic.LocalOfflineRepository.OfflinePlaylist,
    firstTrack: GeneratedTrack?,
    position: com.rheoson.app.ui.common.GroupPosition,
    onClick: () -> Unit,
    onRename: () -> Unit,
    onDelete: () -> Unit,
) {
    val haptic = androidx.compose.ui.platform.LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val cardScale by animateFloatAsState(
        targetValue = if (isPressed) 0.975f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "offlineCardScale",
    )
    var menuExpanded by remember { mutableStateOf(false) }

    val cardShape = com.rheoson.app.ui.common.groupShape(position)
    Card(
        shape = cardShape,
        border = liquidGlassCardBorder(),
        colors = CardDefaults.cardColors(
            containerColor = liquidGlassCardColor(MaterialTheme.colorScheme.surfaceContainerHigh),
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
        modifier = Modifier
            .fillMaxWidth()
            .liquidGlassCardChrome(cardShape)
            .graphicsLayer {
                scaleX = cardScale
                scaleY = cardScale
            },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .combinedClickable(
                    interactionSource = interactionSource,
                    indication = null,
                    onClick = {
                        haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.ContextClick)
                        onClick()
                    },
                )
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ArtworkImage(
                name = firstTrack?.name ?: playlist.name,
                artist = firstTrack?.artist ?: "",
                embeddedUrl = firstTrack?.artworkUrl,
                fallbackIcon = AppIcons.QueueMusic,
                modifier = Modifier
                    .size(60.dp)
                    .clip(RoundedCornerShape(14.dp)),
            )

            Spacer(Modifier.width(14.dp))

            Column(Modifier.weight(1f)) {
                Text(
                    text = playlist.name,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = "Offline • ${stringResource(R.string.pl_yt_tracks, playlist.trackUrls.size)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Box {
                IconButton(onClick = { menuExpanded = true }) {
                    Icon(
                        imageVector = AppIcons.MoreVert,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false },
                ) {
                    DropdownMenuItem(
                        text = { Text(stringResource(R.string.local_rename_playlist)) },
                        leadingIcon = { Icon(AppIcons.Edit, contentDescription = null) },
                        onClick = {
                            menuExpanded = false
                            onRename()
                        },
                    )
                    DropdownMenuItem(
                        text = { Text(stringResource(R.string.local_delete_playlist), color = MaterialTheme.colorScheme.error) },
                        leadingIcon = { Icon(AppIcons.Delete, contentDescription = null, tint = MaterialTheme.colorScheme.error) },
                        onClick = {
                            menuExpanded = false
                            onDelete()
                        },
                    )
                }
            }
        }
    }
}
