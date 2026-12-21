@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.rheoson.app.ui.player

import com.rheoson.app.data.local.SeekbarStyle
import com.rheoson.app.R
import androidx.compose.material.icons.rounded.AddCircleOutline
import androidx.compose.material.icons.rounded.CheckCircle
import com.rheoson.app.data.playlist.isLikedIn
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.ui.graphics.luminance
import androidx.compose.foundation.combinedClickable
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.drawable.BitmapDrawable
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.rheoson.app.ui.common.PredictiveBackScreen
import com.rheoson.app.playback.haptics.MusicHapticsConfig
import com.rheoson.app.playback.haptics.MusicHapticsEngineMode
import com.rheoson.app.playback.haptics.MusicHapticsIntensity
import com.rheoson.app.playback.haptics.MusicHapticsMode
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material3.HorizontalDivider
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.derivedStateOf
import androidx.compose.ui.graphics.lerp
import kotlin.math.cos
import kotlin.math.sin
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.foundation.interaction.DragInteraction
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.basicMarquee
import androidx.compose.foundation.clickable
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import kotlin.math.roundToInt
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import com.rheoson.app.ui.common.adaptiveContentWidth
import com.rheoson.app.ui.common.isTabletOrWideScreen
import com.rheoson.app.ui.theme.LocalMd3NavBar
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.ui.layout.ContentScale
import coil.compose.AsyncImage
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AllInclusive
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.ClearAll
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DragHandle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.FastForward
import androidx.compose.material.icons.rounded.FastRewind
import androidx.compose.material.icons.rounded.FormatQuote
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.GraphicEq
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PlaylistAdd
import androidx.compose.material.icons.rounded.QueueMusic
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material.icons.rounded.RepeatOne
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.VolumeMute
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.SmartDisplay
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.automirrored.rounded.ArrowForwardIos
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.SuggestionChipDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.BiasAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.zIndex
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.palette.graphics.Palette
import coil.imageLoader
import coil.request.ImageRequest
import coil.request.SuccessResult
import androidx.media3.common.Player
import com.rheoson.app.data.generate.GeneratedTrack
import com.rheoson.app.data.lyrics.LyricsRepository
import com.rheoson.app.data.lyrics.LyricsResult
import com.rheoson.app.data.lyrics.LyricsSyncType
import kotlinx.coroutines.flow.update
import com.rheoson.app.data.playlist.PlaylistRepository
import com.rheoson.app.data.playlist.SavedPlaylist
import com.rheoson.app.data.playlist.LIKED_SONGS_MODE
import com.rheoson.app.playback.MusicPlayer
import com.rheoson.app.playback.MusicPlayerState
import com.rheoson.app.playback.PlaybackChromeState
import com.rheoson.app.playback.formatSampleRateKHz
import com.rheoson.app.playback.withoutProgress
import com.rheoson.app.playback.isSpatialAudioCodec
import com.rheoson.app.playback.qualityBadgeLabel
import com.rheoson.app.playback.SignalPathReport
import com.rheoson.app.playback.PlaybackProgressState
import androidx.hilt.navigation.compose.hiltViewModel
import com.rheoson.app.data.artwork.ArtworkNormalizer
import com.rheoson.app.playback.PlayableTrack
import com.rheoson.app.playback.toGeneratedTrack
import com.rheoson.app.playback.resolve.MetadataLog
import com.rheoson.app.ui.common.ArtworkImage
import com.rheoson.app.ui.common.ArtworkViewModel
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.combine
import com.rheoson.app.ui.common.ExpressiveInlineLoadingIndicator
import com.rheoson.app.ui.common.ExpressiveMotion
import com.rheoson.app.ui.common.PlaylistCover
import com.rheoson.app.ui.common.TrackContextMenuSheet
import com.rheoson.app.ui.common.TrackMenuCapabilities
import com.rheoson.app.ui.common.TrackMenuTarget
import com.rheoson.app.ui.common.GroupGap
import com.rheoson.app.ui.common.groupPositionFor
import com.rheoson.app.ui.common.groupShape
import com.rheoson.app.ui.theme.LocalLiquidGlass
import com.rheoson.app.ui.theme.LocalIsDarkTheme
import com.rheoson.app.ui.theme.LiquidGlassSurface
import com.rheoson.app.ui.theme.liquidGlass
import com.rheoson.app.ui.theme.liquidGlassChrome
import com.rheoson.app.ui.theme.liquidGlassContainerColor
import com.rheoson.app.ui.theme.liquidGlassSource
import com.rheoson.app.ui.theme.isLiquidGlassBackdropSupported
import com.rheoson.app.ui.theme.LocalLiquidGlassBackdrop
import com.rheoson.app.ui.theme.LocalLiquidGlassOverlayBackdrop
import com.rheoson.app.ui.theme.LiquidGlassPreset
import com.rheoson.app.ui.theme.Backdrop
import com.rheoson.app.ui.theme.rememberLayerBackdrop
import android.graphics.Bitmap
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.graphics.toArgb
import androidx.core.graphics.ColorUtils
import androidx.core.graphics.scale
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import java.nio.IntBuffer
import kotlin.time.Duration.Companion.seconds
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlin.math.abs
import kotlin.math.roundToInt


internal enum class SeekDirection { REWIND, FORWARD }

@Composable
internal fun PlayerProgressSlider(
    /** Read here, not at the call site, so the ticking position recomposes only the slider. */
    value: () -> Float,
    onValueChange: (Float) -> Unit,
    onValueChangeFinished: () -> Unit,
    valueRange: ClosedFloatingPointRange<Float>,
    enabled: Boolean,
    modifier: Modifier = Modifier,
    interactionSource: MutableInteractionSource,
    primaryColor: Color = MaterialTheme.colorScheme.primary,
    tertiaryColor: Color = MaterialTheme.colorScheme.tertiary,
    seekbarStyle: SeekbarStyle = SeekbarStyle.DEFAULT,
    wavy: Boolean = (seekbarStyle == SeekbarStyle.WAVY),
    isPlaying: Boolean = false,
    secondaryColor: Color = MaterialTheme.colorScheme.secondary,
) {
    val playerForeground = LocalPlayerForeground.current
    val effectiveStyle = if (seekbarStyle != SeekbarStyle.DEFAULT) seekbarStyle else if (wavy) SeekbarStyle.WAVY else SeekbarStyle.DEFAULT
    val dragged by interactionSource.collectIsDraggedAsState()
    val primary = if (playerForeground.luminance() < 0.5f) MaterialTheme.colorScheme.primary else remember(primaryColor) {
        primaryColor.ensureLuminousForDarkBackground(0.38f)
    }
    val tertiary = remember(tertiaryColor) {
        tertiaryColor.ensureLuminousForDarkBackground(0.28f)
    }
    val inactive = playerForeground.copy(alpha = if (enabled) 0.24f else 0.14f)
    val range = (valueRange.endInclusive - valueRange.start).coerceAtLeast(0.0001f)
    val current = value()
    val fraction = ((current - valueRange.start) / range).coerceIn(0f, 1f)
    val thumbColor = if (enabled) primary else playerForeground.copy(alpha = 0.34f)

    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Box(
            modifier = modifier.height(44.dp),
            contentAlignment = Alignment.Center,
        ) {
            if (effectiveStyle == SeekbarStyle.WAVEFORM) {
                WaveformSlider(
                    value = current,
                    valueRange = valueRange,
                    onValueChange = onValueChange,
                    onValueChangeFinished = onValueChangeFinished,
                    isPlaying = isPlaying,
                    primaryColor = primaryColor,
                    secondaryColor = secondaryColor,
                    tertiaryColor = tertiaryColor,
                    isTranslucent = true,
                    trackHeight = 44.dp,
                    enabled = enabled,
                    modifier = Modifier.fillMaxSize(),
                )
            } else {
                if (effectiveStyle == SeekbarStyle.WAVY) WavyProgressTrack(
                    fraction = { fraction },
                    isPlaying = isPlaying,
                    dragging = dragged,
                    isTranslucent = true,
                    primaryColor = primaryColor,
                    secondaryColor = secondaryColor,
                    tertiaryColor = tertiaryColor,
                    modifier = Modifier.fillMaxSize(),
                ) else Canvas(modifier = Modifier.fillMaxSize()) {
                // iOS-style progress line: 5 dp capsule with a round knob
                // that grows slightly while dragging.
                val width = size.width
                val centerY = size.height / 2f
                val trackHeightPx = 5.dp.toPx()
                val cornerRadius = CornerRadius(trackHeightPx / 2f, trackHeightPx / 2f)
                val thumbRadiusPx = (if (dragged) 8.dp else 6.5.dp).toPx()
                val thumbCenterX = if (width > thumbRadiusPx * 2f) {
                    (fraction * width).coerceIn(thumbRadiusPx, width - thumbRadiusPx)
                } else {
                    width / 2f
                }

                if (thumbCenterX > 0f) {
                    drawRoundRect(
                        brush = Brush.horizontalGradient(
                            colors = listOf(
                                primary.copy(alpha = if (enabled) 1f else 0.42f),
                                tertiary.copy(alpha = if (enabled) 0.95f else 0.36f),
                            ),
                            startX = 0f,
                            endX = thumbCenterX,
                        ),
                        topLeft = Offset(0f, centerY - trackHeightPx / 2f),
                        size = Size(thumbCenterX, trackHeightPx),
                        cornerRadius = cornerRadius,
                    )
                }
                if (thumbCenterX < width) {
                    drawRoundRect(
                        color = inactive,
                        topLeft = Offset(thumbCenterX, centerY - trackHeightPx / 2f),
                        size = Size(width - thumbCenterX, trackHeightPx),
                        cornerRadius = cornerRadius,
                    )
                }
                drawCircle(
                    color = Color.Black.copy(alpha = 0.22f),
                    radius = thumbRadiusPx + 0.5.dp.toPx(),
                    center = Offset(thumbCenterX, centerY + 0.5.dp.toPx()),
                )
                drawCircle(
                    color = thumbColor,
                    radius = thumbRadiusPx,
                    center = Offset(thumbCenterX, centerY),
                )
            }

            // Transparent Material Slider preserves seeking and accessibility.
            Slider(
                value = current,
                onValueChange = onValueChange,
                onValueChangeFinished = onValueChangeFinished,
                valueRange = valueRange,
                enabled = enabled,
                interactionSource = interactionSource,
                modifier = Modifier.fillMaxSize(),
                colors = SliderDefaults.colors(
                    thumbColor = Color.Transparent,
                    activeTrackColor = Color.Transparent,
                    inactiveTrackColor = Color.Transparent,
                    activeTickColor = Color.Transparent,
                    inactiveTickColor = Color.Transparent,
                    disabledThumbColor = Color.Transparent,
                    disabledActiveTrackColor = Color.Transparent,
                    disabledInactiveTrackColor = Color.Transparent,
                    disabledActiveTickColor = Color.Transparent,
                    disabledInactiveTickColor = Color.Transparent,
                ),
            )
            }
        }
    }
}

/** Scrub detents: a tick as the thumb is picked up, one per 2 % travelled, a thud on release. */
internal class ScrubHaptics(private val haptics: HapticFeedback) {
    private var step = -1

    fun onScrub(fraction: Float) {
        val now = (fraction * 50).toInt()
        if (step == -1) haptics.performHapticFeedback(HapticFeedbackType.GestureThresholdActivate)
        else if (now != step) haptics.performHapticFeedback(HapticFeedbackType.SegmentFrequentTick)
        step = now
    }

    fun onRelease() {
        if (step != -1) haptics.performHapticFeedback(HapticFeedbackType.GestureEnd)
        step = -1
    }
}

@Composable
internal fun rememberScrubHaptics(): ScrubHaptics {
    val haptics = LocalHapticFeedback.current
    return remember(haptics) { ScrubHaptics(haptics) }
}

/**
 * Ensures a color has sufficient perceived luminance and saturation to stand out
 * vibrantly on dark scrims and backgrounds without washing out or disappearing.
 * Uses WCAG 2.1 relative luminance and HSL space to preserve the original hue.
 */
internal fun Color.ensureLuminousForDarkBackground(minLuminance: Float = 0.38f): Color {
    val argb = this.toArgb()
    val currentLuminance = ColorUtils.calculateLuminance(argb).toFloat()
    if (currentLuminance >= minLuminance) {
        return this
    }

    val hsl = FloatArray(3)
    ColorUtils.colorToHSL(argb, hsl)

    // If nearly achromatic (dark gray/black cover art), bring to a clean, crisp off-white/silver
    if (hsl[1] < 0.12f) {
        hsl[2] = hsl[2].coerceAtLeast(0.82f)
        return Color(ColorUtils.HSLToColor(hsl))
    }

    // Elevate lightness iteratively until target relative luminance is met
    var step = 0
    while (step < 20) {
        hsl[2] = (hsl[2] + 0.04f).coerceAtMost(0.92f)
        // Prevent high-saturation low-luminance hues (like deep blue) from staying too dark
        if (hsl[1] > 0.85f && hsl[2] < 0.65f) {
            hsl[1] = (hsl[1] * 0.96f).coerceAtLeast(0.60f)
        }
        val candidate = ColorUtils.HSLToColor(hsl)
        if (ColorUtils.calculateLuminance(candidate).toFloat() >= minLuminance) {
            return Color(candidate)
        }
        step++
    }

    return Color(ColorUtils.HSLToColor(hsl))
}

/** The 60 ms progress ticker, thinned to what a seek bar can show. */
@Stable
internal class ThrottledProgress {
    /** Moves only when the bar would move a pixel ([barWidthPx] wide). */
    val fraction = mutableFloatStateOf(0f)
    /** Once per second: labels and the invisible slider's semantics. */
    val sliderFraction = mutableFloatStateOf(0f)
    val elapsedSeconds = mutableLongStateOf(0L)
    val durationMs = mutableLongStateOf(0L)
    val barWidthPx = mutableIntStateOf(0)
}

// Collecting the ticker from composition recomposed the whole player and
// redrew the full screen on every tick (~17 fps all song), heating the device.
@Composable
internal fun rememberThrottledProgress(
    progressState: StateFlow<PlaybackProgressState>,
    fallbackDurationMs: Long,
): ThrottledProgress {
    val progress = remember { ThrottledProgress() }
    val currentFallbackDurationMs by rememberUpdatedState(fallbackDurationMs)
    // Keep collecting while obscured (tracking must not stop), but do not publish
    // state that invalidates the full-player window behind the shade/dialog.
    val windowActive = rememberPlayerWindowActive()
    LaunchedEffect(progressState, windowActive) {
        var lastSliderSecond = -1L
        progressState.collect { s ->
            val duration = if (s.durationMs > 0L) s.durationMs else currentFallbackDurationMs.coerceAtLeast(0L)
            val fraction = if (duration > 0L) {
                (s.positionMs.toDouble() / duration.toDouble()).toFloat().coerceIn(0f, 1f)
            } else {
                0f
            }
            val second = s.positionMs / 1000L
            if (!windowActive) return@collect
            val width = progress.barWidthPx.intValue
            if (abs(fraction - progress.fraction.floatValue) * width >= 1f || width == 0) {
                progress.fraction.floatValue = fraction
            }
            progress.durationMs.longValue = duration
            if (second != progress.elapsedSeconds.longValue) progress.elapsedSeconds.longValue = second
            if (second != lastSliderSecond) {
                lastSliderSecond = second
                progress.sliderFraction.floatValue = fraction
            }
        }
    }
    return progress
}

@Composable
internal fun SeekBar(
    progressState: StateFlow<PlaybackProgressState>,
    isPlaying: Boolean,
    trackKey: String?,
    seekbarStyle: SeekbarStyle = SeekbarStyle.DEFAULT,
    wavyEnabled: Boolean = (seekbarStyle == SeekbarStyle.WAVY),
    onSeek: (Long) -> Unit,
    isTranslucent: Boolean = false,
    fallbackDurationMs: Long = 0L,
    primaryColor: Color = MaterialTheme.colorScheme.primary,
    secondaryColor: Color = MaterialTheme.colorScheme.secondary,
    tertiaryColor: Color = MaterialTheme.colorScheme.tertiary,
    telemetry: com.rheoson.app.playback.automix.api.DeckBlendTelemetry = com.rheoson.app.playback.automix.api.DeckBlendTelemetry(),
) {
    val playerForeground = LocalPlayerForeground.current
    val effectiveStyle = if (seekbarStyle != SeekbarStyle.DEFAULT) seekbarStyle else if (wavyEnabled) SeekbarStyle.WAVY else SeekbarStyle.DEFAULT
    val progress = rememberThrottledProgress(progressState, fallbackDurationMs)
    val progressFraction = progress.fraction
    val sliderFraction = progress.sliderFraction
    val progressDurationMs = progress.durationMs
    val elapsedSeconds = progress.elapsedSeconds
    val barWidthPx = progress.barWidthPx
    val boundedDurationMs = (if (progressDurationMs.longValue > 0L) {
        progressDurationMs.longValue
    } else {
        fallbackDurationMs
    }).coerceAtLeast(0L)

    // Current-gesture fraction only; null = finger off, show live position.
    // Nullable (never a stale 0f) so a press without movement seeks nowhere
    // and a gesture that ends without onValueChangeFinished can't pin the bar.
    val seekInteraction = remember(trackKey) { MutableInteractionSource() }
    var isInteracting by remember(trackKey) { mutableStateOf(false) }
    LaunchedEffect(seekInteraction, trackKey) {
        var dragCount = 0
        var pressCount = 0
        seekInteraction.interactions.collect { interaction ->
            when (interaction) {
                is DragInteraction.Start -> dragCount++
                is DragInteraction.Stop, is DragInteraction.Cancel -> dragCount = maxOf(0, dragCount - 1)
                is PressInteraction.Press -> pressCount++
                is PressInteraction.Release, is PressInteraction.Cancel -> pressCount = maxOf(0, pressCount - 1)
            }
            isInteracting = dragCount > 0 || pressCount > 0
        }
    }
    var dragFraction by remember(trackKey) { mutableStateOf<Float?>(null) }
    var lastSeekFraction by remember(trackKey) { mutableStateOf<Float?>(null) }
    // Left label: elapsed by default, remaining after a tap. Right label is always total.
    var showRemaining by rememberSaveable { mutableStateOf(false) }
    // Heal: framework reports finger lifted or cancelled but the finished callback
    // never ran -> drop the dead value and resume live position.
    LaunchedEffect(isInteracting, trackKey) {
        if (!isInteracting) {
            delay(120L)
            dragFraction = null
            lastSeekFraction = null
        }
    }
    // Watchdog: if dragFraction was set by a tap/cancelled gesture while not interacting,
    // ensure it never permanently wedges the seekbar.
    LaunchedEffect(dragFraction, isInteracting, trackKey) {
        if (dragFraction != null && !isInteracting) {
            delay(250L)
            dragFraction = null
            lastSeekFraction = null
        }
    }

    // Second precision for the invisible slider: only changes once per second
    // (or while dragging), so SeekBar composition stays off the 60 ms ticker.
    val sliderValue = (dragFraction ?: sliderFraction.floatValue).coerceIn(0f, 1f)

    val isGlassActive = LocalLiquidGlass.current &&
        isLiquidGlassBackdropSupported() &&
        LocalLiquidGlassBackdrop.current != null
    val effectivePrimary = when {
        isGlassActive -> playerForeground.copy(alpha = 0.95f)
        isTranslucent -> playerForeground
        playerForeground.luminance() < 0.5f -> MaterialTheme.colorScheme.primary
        else -> primaryColor.ensureLuminousForDarkBackground(0.38f)
    }
    val inactiveColor = when {
        isGlassActive -> playerForeground.copy(alpha = 0.20f)
        isTranslucent -> playerForeground.copy(alpha = 0.24f)
        else -> playerForeground.copy(alpha = 0.24f)
    }
    val textColor = when {
        isGlassActive -> playerForeground.copy(alpha = 0.90f)
        isTranslucent -> playerForeground.copy(alpha = 0.85f)
        else -> playerForeground.copy(alpha = 0.82f)
    }

    // Same RTL pin as above: custom Canvas draws LTR, invisible Slider must match it.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
                .onSizeChanged { barWidthPx.intValue = it.width },
            contentAlignment = Alignment.Center,
        ) {
            val scrubHaptics = rememberScrubHaptics()
            if (effectiveStyle == SeekbarStyle.WAVEFORM) {
                WaveformSlider(
                    value = (dragFraction ?: progressFraction.floatValue).coerceIn(0f, 1f),
                    valueRange = 0f..1f,
                    onValueChange = {
                        scrubHaptics.onScrub(it)
                        dragFraction = it
                        lastSeekFraction = it
                    },
                    onValueChangeFinished = {
                        scrubHaptics.onRelease()
                        // Commit only this gesture's value; no value = no seek.
                        val target = (lastSeekFraction ?: dragFraction)?.let {
                            (it * boundedDurationMs).toLong().coerceIn(0L, boundedDurationMs)
                        }
                        dragFraction = null
                        lastSeekFraction = null
                        if (target != null && boundedDurationMs > 0L) {
                            onSeek(target)
                        }
                    },
                    isPlaying = isPlaying,
                    primaryColor = primaryColor,
                    secondaryColor = secondaryColor,
                    tertiaryColor = tertiaryColor,
                    isTranslucent = isTranslucent,
                    trackHeight = 44.dp,
                    enabled = boundedDurationMs > 0L,
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                )
            } else {
                if (effectiveStyle == SeekbarStyle.WAVY) WavyProgressTrack(
                    fraction = { dragFraction ?: progressFraction.floatValue },
                    isPlaying = isPlaying,
                    dragging = isInteracting || dragFraction != null,
                    isTranslucent = isTranslucent,
                    primaryColor = primaryColor,
                    secondaryColor = secondaryColor,
                    tertiaryColor = tertiaryColor,
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                ) else Canvas(modifier = Modifier.fillMaxWidth().height(44.dp)) {
                // Draw-phase read: the 60 ms tick invalidates draw without a recomposition.
                // iOS-style progress line: 5 dp capsule with a round knob that
                // grows slightly while dragging.
                val fraction = (dragFraction ?: progressFraction.floatValue).coerceIn(0f, 1f)
                val width = size.width
                val centerY = size.height / 2f
                val trackHeightPx = 5.dp.toPx()
                val cornerRadius = CornerRadius(trackHeightPx / 2f, trackHeightPx / 2f)
                val dragging = isInteracting || dragFraction != null
                val thumbRadiusPx = (if (dragging) 8.dp else 6.5.dp).toPx()
                val thumbCenterX = if (width > thumbRadiusPx * 2f) {
                    (fraction * width).coerceIn(thumbRadiusPx, width - thumbRadiusPx)
                } else {
                    width / 2f
                }

                if (thumbCenterX > 0f) {
                    drawRoundRect(
                        color = effectivePrimary,
                        topLeft = Offset(0f, centerY - trackHeightPx / 2f),
                        size = Size(thumbCenterX, trackHeightPx),
                        cornerRadius = cornerRadius,
                    )
                }
                if (thumbCenterX < width) {
                    drawRoundRect(
                        color = inactiveColor,
                        topLeft = Offset(thumbCenterX, centerY - trackHeightPx / 2f),
                        size = Size(width - thumbCenterX, trackHeightPx),
                        cornerRadius = cornerRadius,
                    )
                }
                drawCircle(
                    color = Color.Black.copy(alpha = 0.22f),
                    radius = thumbRadiusPx + 0.5.dp.toPx(),
                    center = Offset(thumbCenterX, centerY + 0.5.dp.toPx()),
                )
                drawCircle(
                    color = effectivePrimary,
                    radius = thumbRadiusPx,
                    center = Offset(thumbCenterX, centerY),
                )
            }

            // Invisible Material interaction layer: custom visuals, reliable seeking semantics.
            Slider(
                value = sliderValue,
                onValueChange = {
                    scrubHaptics.onScrub(it)
                    dragFraction = it
                    lastSeekFraction = it
                },
                onValueChangeFinished = {
                    scrubHaptics.onRelease()
                    // Commit only this gesture's value; no value = no seek.
                    val target = (lastSeekFraction ?: dragFraction)?.let {
                        (it * boundedDurationMs).toLong().coerceIn(0L, boundedDurationMs)
                    }
                    dragFraction = null
                    lastSeekFraction = null
                    if (target != null && boundedDurationMs > 0L) {
                        onSeek(target)
                    }
                },
                valueRange = 0f..1f,
                enabled = boundedDurationMs > 0L,
                interactionSource = seekInteraction,
                modifier = Modifier.fillMaxSize(),
                colors = SliderDefaults.colors(
                    thumbColor = Color.Transparent,
                    activeTrackColor = Color.Transparent,
                    inactiveTrackColor = Color.Transparent,
                    activeTickColor = Color.Transparent,
                    inactiveTickColor = Color.Transparent,
                    disabledThumbColor = Color.Transparent,
                    disabledActiveTrackColor = Color.Transparent,
                    disabledInactiveTrackColor = Color.Transparent,
                    disabledActiveTickColor = Color.Transparent,
                    disabledInactiveTickColor = Color.Transparent,
                ),
            )
            }
        }

        // Time labels: elapsed (or remaining) on the left, total on the right.
        // Tapping the styled progress time toggles between elapsed and remaining.
        val durationSecond = boundedDurationMs / 1000L
        val currentSecond = dragFraction?.let {
            (it * durationSecond).toLong().coerceIn(0L, durationSecond)
        } ?: elapsedSeconds.longValue
        val timeStyle = if (isTranslucent) {
            MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Medium)
        } else {
            MaterialTheme.typography.labelMedium
        }
        SeekTimeRow(
            positionMs = currentSecond * 1000L,
            durationMs = durationSecond * 1000L,
            showRemaining = showRemaining,
            onToggleRemaining = { showRemaining = !showRemaining },
            textColor = textColor,
            pillColor = playerForeground.copy(alpha = 0.12f),
            primaryStyle = timeStyle,
        )
    }
    }
}

internal fun formatTime(ms: Long): String {
    val total = ms.coerceAtLeast(0L) / 1000L
    val hours = total / 3600L
    val minutes = (total % 3600L) / 60L
    val seconds = total % 60L
    return if (hours > 0L) {
        String.format(java.util.Locale.ROOT, "%d:%02d:%02d", hours, minutes, seconds)
    } else {
        String.format(java.util.Locale.ROOT, "%d:%02d", minutes, seconds)
    }
}

/** Text shown for a seek position: primary is elapsed or remaining, total is the song length. */
internal data class SeekTimeLabels(
    val primary: String,
    val total: String,
    val showingRemaining: Boolean,
)

internal fun seekTimeLabels(
    positionMs: Long,
    durationMs: Long,
    showRemaining: Boolean,
): SeekTimeLabels {
    val duration = durationMs.coerceAtLeast(0L)
    val position = if (duration > 0L) positionMs.coerceIn(0L, duration) else positionMs.coerceAtLeast(0L)
    val total = if (duration > 0L) formatTime(duration) else "--:--"
    val primary = when {
        showRemaining && duration > 0L -> "\u2212${formatTime(duration - position)}"
        else -> formatTime(position)
    }
    return SeekTimeLabels(primary = primary, total = total, showingRemaining = showRemaining && duration > 0L)
}

@Composable
internal fun SeekTimeRow(
    positionMs: Long,
    durationMs: Long,
    showRemaining: Boolean,
    onToggleRemaining: () -> Unit,
    textColor: Color,
    pillColor: Color,
    modifier: Modifier = Modifier,
    primaryStyle: androidx.compose.ui.text.TextStyle = MaterialTheme.typography.labelMedium,
) {
    val labels = seekTimeLabels(positionMs, durationMs, showRemaining)
    val style = primaryStyle.copy(fontFeatureSettings = "tnum")
    val elapsedDesc = stringResource(R.string.player_time_elapsed)
    val remainingDesc = stringResource(R.string.player_time_remaining)
    Row(
        modifier = modifier.fillMaxWidth().padding(horizontal = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        SeekTimePill(
            labels = labels,
            onClick = onToggleRemaining,
            style = style,
            textColor = textColor,
            pillColor = pillColor,
            toggleLabel = stringResource(R.string.player_time_toggle_cd),
            stateText = if (labels.showingRemaining) remainingDesc else elapsedDesc,
        )
        Text(
            text = labels.total,
            style = style,
            color = textColor.copy(alpha = minOf(textColor.alpha, 0.82f)),
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.padding(end = 10.dp),
        )
    }
}

/** Styled, tappable progress time: 44 dp hit area around a compact capsule. */
@Composable
internal fun SeekTimePill(
    labels: SeekTimeLabels,
    onClick: () -> Unit,
    style: androidx.compose.ui.text.TextStyle,
    textColor: Color,
    pillColor: Color,
    toggleLabel: String,
    stateText: String,
    modifier: Modifier = Modifier,
) {
    val interaction = remember { MutableInteractionSource() }
    Box(
        modifier = modifier
            .height(44.dp)
            .clip(CircleShape)
            .clickable(
                interactionSource = interaction,
                indication = null,
                onClickLabel = toggleLabel,
                onClick = onClick,
            )
            .semantics { stateDescription = stateText }
            .padding(vertical = 6.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        Box(
            modifier = Modifier
                .clip(CircleShape)
                .background(pillColor)
                .padding(horizontal = 10.dp, vertical = 4.dp),
        ) {
            AnimatedContent(
                targetState = labels.primary,
                transitionSpec = {
                    (fadeIn(tween(150)) + slideInVertically(tween(180)) { it / 2 }) togetherWith
                        (fadeOut(tween(120)) + slideOutVertically(tween(160)) { -it / 2 })
                },
                label = "seekTimePrimary",
            ) { text ->
                Text(text = text, style = style, color = textColor, maxLines = 1, softWrap = false)
            }
        }
    }
}
