@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

package com.rheoson.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.rheoson.app.R
import com.rheoson.app.data.local.AppFont

/**
 * Typeface: Figtree, an open (SIL OFL) geometric sans with the same feel as
 * Spotify's Circular/Mix — round shapes, confident bold titles, tight
 * tracking. It is bundled as a variable font (res/font/figtree.ttf) with one
 * axis, wght 300..900, so every cut sets only that axis.
 */
private fun spotifySans(weight: Float): FontFamily = FontFamily(
    Font(
        R.font.figtree,
        weight = when {
            weight >= 700f -> FontWeight.Bold
            weight >= 600f -> FontWeight.SemiBold
            weight >= 500f -> FontWeight.Medium
            else -> FontWeight.Normal
        },
        variationSettings = FontVariation.Settings(
            FontVariation.weight(weight.toInt().coerceIn(300, 900)),
        ),
    ),
)

/**
 * Lyrics type: real variable-font instances instead of fake bold.
 * Lead lines use a heavy cut (700-900); backing lines sit a step lighter.
 */
/**
 * Settings "Use Bold Font": how much heavier (on the wght axis) every cut is
 * drawn. The axis value, not the requested FontWeight, sets the stroke.
 */
const val BOLD_FONT_BOOST = 120f

private fun lyricsFamilyWithWeights(
    boldWeight: Float,
    extraBoldWeight: Float,
): FontFamily = FontFamily(
    Font(
        R.font.figtree,
        weight = FontWeight.Normal,
        variationSettings = FontVariation.Settings(
            FontVariation.weight((boldWeight - 200f).toInt().coerceIn(300, 900)),
        ),
    ),
    Font(
        R.font.figtree,
        weight = FontWeight.SemiBold,
        variationSettings = FontVariation.Settings(
            FontVariation.weight((boldWeight - 80f).toInt().coerceIn(300, 900)),
        ),
    ),
    Font(
        R.font.figtree,
        weight = FontWeight.Bold,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(boldWeight.toInt().coerceIn(300, 900)),
        ),
    ),
    Font(
        R.font.figtree,
        weight = FontWeight.ExtraBold,
        variationSettings = FontVariation.Settings(
            FontVariation.weight(extraBoldWeight.toInt().coerceIn(300, 900)),
        ),
    ),
    Font(
        R.font.figtree,
        weight = FontWeight.Black,
        variationSettings = FontVariation.Settings(
            FontVariation.weight((extraBoldWeight + 50f).toInt().coerceIn(300, 900)),
        ),
    ),
)

private val LyricsLeadFontFamily: FontFamily = lyricsFamilyWithWeights(boldWeight = 760f, extraBoldWeight = 860f)
private val LyricsBackingFontFamily: FontFamily = lyricsFamilyWithWeights(boldWeight = 700f, extraBoldWeight = 780f)
private val LyricsSubLineFontFamily: FontFamily = spotifySans(weight = 560f)
private val LyricsLeadBoldFontFamily: FontFamily = lyricsFamilyWithWeights(
    boldWeight = (760f + BOLD_FONT_BOOST).coerceAtMost(900f),
    extraBoldWeight = (860f + BOLD_FONT_BOOST).coerceAtMost(900f),
)
private val LyricsBackingBoldFontFamily: FontFamily = lyricsFamilyWithWeights(
    boldWeight = (700f + BOLD_FONT_BOOST).coerceAtMost(900f),
    extraBoldWeight = (780f + BOLD_FONT_BOOST).coerceAtMost(900f),
)
private val LyricsSubLineBoldFontFamily: FontFamily = spotifySans(weight = (560f + BOLD_FONT_BOOST).coerceAtMost(900f))

fun lyricsLeadFontFamily(bold: Boolean, appFont: AppFont = AppFont.GOOGLE_SANS_FLEX): FontFamily =
    when (appFont) {
        AppFont.GOOGLE_SANS_FLEX -> if (bold) LyricsLeadBoldFontFamily else LyricsLeadFontFamily
        AppFont.SYSTEM -> FontFamily.Default
        else -> customFontFamily(appFont, if (bold) BOLD_FONT_BOOST else 0f)
    }

fun lyricsBackingFontFamily(bold: Boolean, appFont: AppFont = AppFont.GOOGLE_SANS_FLEX): FontFamily =
    when (appFont) {
        AppFont.GOOGLE_SANS_FLEX -> if (bold) LyricsBackingBoldFontFamily else LyricsBackingFontFamily
        AppFont.SYSTEM -> FontFamily.Default
        else -> customFontFamily(appFont, if (bold) BOLD_FONT_BOOST else 0f)
    }

fun lyricsSubLineFontFamily(bold: Boolean, appFont: AppFont = AppFont.GOOGLE_SANS_FLEX): FontFamily =
    when (appFont) {
        AppFont.GOOGLE_SANS_FLEX -> if (bold) LyricsSubLineBoldFontFamily else LyricsSubLineFontFamily
        AppFont.SYSTEM -> FontFamily.Default
        else -> customFontFamily(appFont, if (bold) BOLD_FONT_BOOST else 0f)
    }

/**
 * App type scale: Spotify-style hierarchy (bold, tight titles over calm body
 * text) on a slightly tighter iOS-like scale. Sizes are ~10-20% smaller than
 * the old Material defaults so titles wrap in fewer lines and long rows stop
 * clipping. Line heights stay 1.3-1.45x so text never touches its bounds.
 *
 * Scale (sp / line height):
 *   display   44/56  36/46  30/39
 *   headline  26/33  22/28  20/26
 *   title     19/24  15/20  13/18
 *   body      15/21  14/20  12/17
 *   label     13/18  12/16  11/14
 */
val TabularNumbers = TextStyle(fontFeatureSettings = "tnum")

private fun rheosonTypography(boost: Float) = Typography(
    displayLarge = TextStyle(
        fontFamily = spotifySans(weight = (760f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 44.sp,
        lineHeight = 56.sp,
        letterSpacing = (-1.0).sp,
    ),
    displayMedium = TextStyle(
        fontFamily = spotifySans(weight = (740f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 36.sp,
        lineHeight = 46.sp,
        letterSpacing = (-0.75).sp,
    ),
    displaySmall = TextStyle(
        fontFamily = spotifySans(weight = (720f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 30.sp,
        lineHeight = 39.sp,
        letterSpacing = (-0.5).sp,
    ),
    headlineLarge = TextStyle(
        fontFamily = spotifySans(weight = (720f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 33.sp,
        letterSpacing = (-0.4).sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = spotifySans(weight = (700f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.3).sp,
    ),
    headlineSmall = TextStyle(
        fontFamily = spotifySans(weight = (660f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.SemiBold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        letterSpacing = (-0.25).sp,
    ),
    titleLarge = TextStyle(
        fontFamily = spotifySans(weight = (650f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.SemiBold,
        fontSize = 19.sp,
        lineHeight = 24.sp,
        letterSpacing = (-0.2).sp,
    ),
    titleMedium = TextStyle(
        fontFamily = spotifySans(weight = (600f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 20.sp,
        letterSpacing = (-0.1).sp,
    ),
    titleSmall = TextStyle(
        fontFamily = spotifySans(weight = (600f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        letterSpacing = 0.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = spotifySans(weight = (400f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Medium else FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 21.sp,
        letterSpacing = 0.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = spotifySans(weight = (400f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Medium else FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        letterSpacing = 0.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = spotifySans(weight = (400f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Medium else FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 17.sp,
        letterSpacing = 0.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = spotifySans(weight = (600f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        letterSpacing = 0.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = spotifySans(weight = (560f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = spotifySans(weight = (500f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.Bold else FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        letterSpacing = 0.sp,
    ),
)

const val REGULAR_FONT_TRIM = 0f
val RheosonTypography = rheosonTypography(REGULAR_FONT_TRIM)
val RheosonBoldTypography = rheosonTypography(BOLD_FONT_BOOST)

/** Aliased typography maintaining backward compatibility. */
val RheosonThinTypography = RheosonTypography

/**
 * The "Use Application Font" toggle's off-state: plain platform default
 * (FontFamily.Default), same sizes and line heights as [RheosonTypography]
 * so turning the toggle off changes ONLY the typeface, not the scale.
 */
private fun systemStyle(
    weight: FontWeight,
    size: Int,
    lineHeight: Int,
    letterSpacing: Float,
): TextStyle = TextStyle(
    fontFamily = FontFamily.Default,
    fontWeight = weight,
    fontSize = size.sp,
    lineHeight = lineHeight.sp,
    letterSpacing = letterSpacing.sp,
)

val SystemTypography = Typography(
    displayLarge = systemStyle(FontWeight.Bold, 44, 56, -0.8f),
    displayMedium = systemStyle(FontWeight.Bold, 36, 46, -0.6f),
    displaySmall = systemStyle(FontWeight.Bold, 30, 39, -0.4f),
    headlineLarge = systemStyle(FontWeight.Bold, 26, 33, -0.3f),
    headlineMedium = systemStyle(FontWeight.Bold, 22, 28, -0.2f),
    headlineSmall = systemStyle(FontWeight.SemiBold, 20, 26, -0.2f),
    titleLarge = systemStyle(FontWeight.SemiBold, 19, 24, -0.15f),
    titleMedium = systemStyle(FontWeight.SemiBold, 15, 20, -0.1f),
    titleSmall = systemStyle(FontWeight.SemiBold, 13, 18, 0f),
    bodyLarge = systemStyle(FontWeight.Normal, 15, 21, 0f),
    bodyMedium = systemStyle(FontWeight.Normal, 14, 20, 0f),
    bodySmall = systemStyle(FontWeight.Normal, 12, 17, 0f),
    labelLarge = systemStyle(FontWeight.SemiBold, 13, 18, 0f),
    labelMedium = systemStyle(FontWeight.Medium, 12, 16, 0f),
    labelSmall = systemStyle(FontWeight.Medium, 11, 14, 0f),
)

/**
 * The "Use Application Font" off-state when "Use Bold Font" is enabled.
 */
val SystemBoldTypography = Typography(
    displayLarge = systemStyle(FontWeight.ExtraBold, 44, 56, -0.8f),
    displayMedium = systemStyle(FontWeight.ExtraBold, 36, 46, -0.6f),
    displaySmall = systemStyle(FontWeight.ExtraBold, 30, 39, -0.4f),
    headlineLarge = systemStyle(FontWeight.ExtraBold, 26, 33, -0.3f),
    headlineMedium = systemStyle(FontWeight.ExtraBold, 22, 28, -0.2f),
    headlineSmall = systemStyle(FontWeight.Bold, 20, 26, -0.2f),
    titleLarge = systemStyle(FontWeight.Bold, 19, 24, -0.15f),
    titleMedium = systemStyle(FontWeight.Bold, 15, 20, -0.1f),
    titleSmall = systemStyle(FontWeight.Bold, 13, 18, 0f),
    bodyLarge = systemStyle(FontWeight.Medium, 15, 21, 0f),
    bodyMedium = systemStyle(FontWeight.Medium, 14, 20, 0f),
    bodySmall = systemStyle(FontWeight.Medium, 12, 17, 0f),
    labelLarge = systemStyle(FontWeight.Bold, 13, 18, 0f),
    labelMedium = systemStyle(FontWeight.Bold, 12, 16, 0f),
    labelSmall = systemStyle(FontWeight.Bold, 11, 14, 0f),
)

// ── Curated custom app fonts (Settings → Appearance → App Font) ──────────────

private data class VariableFontSpec(
    val resId: Int,
    val minWeight: Int,
    val maxWeight: Int,
    val minOpsz: Float = 0f,
    val maxOpsz: Float = 0f,
) {
    val hasOpsz: Boolean get() = maxOpsz > 0f
}

private val VariableSpecs: Map<AppFont, VariableFontSpec> = mapOf(
    AppFont.INTER to VariableFontSpec(R.font.inter, 100, 900, 14f, 32f),
    AppFont.PLUS_JAKARTA_SANS to VariableFontSpec(R.font.plus_jakarta_sans, 200, 800),
    AppFont.DM_SANS to VariableFontSpec(R.font.dm_sans, 100, 1000, 9f, 40f),
    AppFont.MANROPE to VariableFontSpec(R.font.manrope, 200, 800),
    AppFont.OUTFIT to VariableFontSpec(R.font.outfit, 100, 900),
    AppFont.SPACE_GROTESK to VariableFontSpec(R.font.space_grotesk, 300, 700),
    AppFont.RED_HAT_DISPLAY to VariableFontSpec(R.font.red_hat_display, 300, 900),
    AppFont.RUBIK to VariableFontSpec(R.font.rubik, 300, 900),
    AppFont.WORK_SANS to VariableFontSpec(R.font.work_sans, 100, 900),
    AppFont.IBM_PLEX_SANS to VariableFontSpec(R.font.ibm_plex_sans, 100, 700),
    AppFont.MONTSERRAT to VariableFontSpec(R.font.montserrat, 100, 900),
    AppFont.NUNITO to VariableFontSpec(R.font.nunito, 200, 1000),
    AppFont.QUICKSAND to VariableFontSpec(R.font.quicksand, 300, 700),
    AppFont.BRICOLAGE_GROTESQUE to VariableFontSpec(R.font.bricolage_grotesque, 200, 800, 12f, 96f),
    AppFont.FRAUNCES to VariableFontSpec(R.font.fraunces_soft, 100, 900, 9f, 144f),
)

private val RalewayAppFamily: FontFamily by lazy {
    FontFamily(
        Font(R.font.raleway_400_normal, FontWeight.Normal),
        Font(R.font.raleway_500_normal, FontWeight.Medium),
        Font(R.font.raleway_600_normal, FontWeight.SemiBold),
        Font(R.font.raleway_700_normal, FontWeight.Bold),
    )
}

private val PlayfairDisplayAppFamily: FontFamily by lazy {
    FontFamily(
        Font(R.font.playfair_display_400_normal, FontWeight.Normal, FontStyle.Normal),
        Font(R.font.playfair_display_400_italic, FontWeight.Normal, FontStyle.Italic),
        Font(R.font.playfair_display_600_normal, FontWeight.SemiBold, FontStyle.Normal),
        Font(R.font.playfair_display_600_italic, FontWeight.SemiBold, FontStyle.Italic),
        Font(R.font.playfair_display_700_normal, FontWeight.Bold, FontStyle.Normal),
        Font(R.font.playfair_display_700_italic, FontWeight.Bold, FontStyle.Italic),
    )
}

private val SpaceMonoAppFamily: FontFamily by lazy {
    FontFamily(
        Font(R.font.space_mono_400_normal, FontWeight.Normal),
        Font(R.font.space_mono_700_normal, FontWeight.Bold),
    )
}

private fun buildVariableFamily(spec: VariableFontSpec, boost: Float, opticalSize: Float? = null): FontFamily {
    val boostInt = boost.toInt()
    val weights = listOf(
        FontWeight.Normal to 400,
        FontWeight.Medium to 500,
        FontWeight.SemiBold to 600,
        FontWeight.Bold to 700,
        FontWeight.ExtraBold to 800,
        FontWeight.Black to 900,
    )
    return FontFamily(
        weights.map { (fw, raw) ->
            val w = (raw + boostInt).coerceIn(spec.minWeight, spec.maxWeight)
            val settings = if (spec.hasOpsz && opticalSize != null) {
                FontVariation.Settings(
                    FontVariation.weight(w),
                    FontVariation.Setting("opsz", opticalSize.coerceIn(spec.minOpsz, spec.maxOpsz)),
                )
            } else {
                FontVariation.Settings(FontVariation.weight(w))
            }
            Font(spec.resId, weight = fw, variationSettings = settings)
        },
    )
}

private val customFamilyCache = HashMap<Pair<AppFont, Boolean>, FontFamily>()
private val previewFamilyCache = HashMap<AppFont, FontFamily>()
private val typographyCache = HashMap<Pair<AppFont, Boolean>, Typography>()

private fun customFontFamily(font: AppFont, boost: Float): FontFamily {
    val isBold = boost > 0f
    return synchronized(customFamilyCache) {
        customFamilyCache.getOrPut(font to isBold) {
            when (font) {
                AppFont.RALEWAY -> RalewayAppFamily
                AppFont.PLAYFAIR_DISPLAY -> PlayfairDisplayAppFamily
                AppFont.SPACE_MONO -> SpaceMonoAppFamily
                AppFont.SYSTEM -> FontFamily.Default
                AppFont.GOOGLE_SANS_FLEX -> gsFlex(
                    weight = (450f + boost).coerceAtMost(1000f),
                    round = 55f,
                    opticalSize = 16f,
                )
                else -> VariableSpecs[font]?.let { buildVariableFamily(it, boost) } ?: FontFamily.Default
            }
        }
    }
}

/** FontFamily tuned for rendering [font]'s own name in the Appearance font menu. */
fun appFontPreviewFamily(font: AppFont): FontFamily = synchronized(previewFamilyCache) {
    previewFamilyCache.getOrPut(font) {
        when (font) {
            AppFont.GOOGLE_SANS_FLEX -> gsFlex(weight = 500f, round = 55f, opticalSize = 16f)
            AppFont.SYSTEM -> FontFamily.Default
            AppFont.RALEWAY -> RalewayAppFamily
            AppFont.PLAYFAIR_DISPLAY -> PlayfairDisplayAppFamily
            AppFont.SPACE_MONO -> SpaceMonoAppFamily
            else -> VariableSpecs[font]?.let { buildVariableFamily(it, 0f, opticalSize = 16f) } ?: FontFamily.Default
        }
    }
}

private fun customTypography(font: AppFont, bold: Boolean): Typography {
    val boost = if (bold) BOLD_FONT_BOOST else 0f
    val spec = VariableSpecs[font]
    fun familyFor(opticalSize: Float): FontFamily =
        if (spec != null && spec.hasOpsz) buildVariableFamily(spec, boost, opticalSize) else customFontFamily(font, boost)

    val displayFamily = familyFor(45f)
    val headlineFamily = familyFor(28f)
    val titleFamily = familyFor(18f)
    val bodyFamily = familyFor(15f)
    val labelFamily = familyFor(13f)

    // For static fonts lacking heavier cuts, bump the requested FontWeight when Bold Font is on.
    val isStatic = spec == null
    fun w(normal: FontWeight, bumped: FontWeight): FontWeight = if (bold && isStatic) bumped else normal

    return Typography(
        displayLarge = BaseM3Typography.displayLarge.copy(fontFamily = displayFamily, fontWeight = w(FontWeight.Bold, FontWeight.ExtraBold), letterSpacing = (-0.5).sp),
        displayMedium = BaseM3Typography.displayMedium.copy(fontFamily = displayFamily, fontWeight = w(FontWeight.Bold, FontWeight.ExtraBold), letterSpacing = (-0.25).sp),
        displaySmall = BaseM3Typography.displaySmall.copy(fontFamily = displayFamily, fontWeight = w(FontWeight.Bold, FontWeight.ExtraBold)),
        headlineLarge = BaseM3Typography.headlineLarge.copy(fontFamily = headlineFamily, fontWeight = w(FontWeight.Bold, FontWeight.ExtraBold), lineHeight = 38.sp),
        headlineMedium = BaseM3Typography.headlineMedium.copy(fontFamily = headlineFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        headlineSmall = BaseM3Typography.headlineSmall.copy(fontFamily = headlineFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        titleLarge = BaseM3Typography.titleLarge.copy(fontFamily = titleFamily, fontWeight = w(FontWeight.Bold, FontWeight.ExtraBold)),
        titleMedium = BaseM3Typography.titleMedium.copy(fontFamily = titleFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        titleSmall = BaseM3Typography.titleSmall.copy(fontFamily = titleFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        bodyLarge = BaseM3Typography.bodyLarge.copy(fontFamily = bodyFamily, fontWeight = w(FontWeight.Normal, FontWeight.Medium)),
        bodyMedium = BaseM3Typography.bodyMedium.copy(fontFamily = bodyFamily, fontWeight = w(FontWeight.Normal, FontWeight.Medium)),
        bodySmall = BaseM3Typography.bodySmall.copy(fontFamily = bodyFamily, fontWeight = w(FontWeight.Normal, FontWeight.Medium)),
        labelLarge = BaseM3Typography.labelLarge.copy(fontFamily = labelFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        labelMedium = BaseM3Typography.labelMedium.copy(fontFamily = labelFamily, fontWeight = w(FontWeight.SemiBold, FontWeight.Bold)),
        labelSmall = BaseM3Typography.labelSmall.copy(fontFamily = labelFamily, fontWeight = w(FontWeight.Medium, FontWeight.Bold)),
    )
}

/** Cached Material 3 [Typography] for the selected [AppFont] and bold-font toggle. */
fun appTypography(font: AppFont, bold: Boolean): Typography = when (font) {
    AppFont.GOOGLE_SANS_FLEX -> if (bold) RheosonBoldTypography else RheosonTypography
    AppFont.SYSTEM -> if (bold) SystemBoldTypography else SystemTypography
    else -> synchronized(typographyCache) {
        typographyCache.getOrPut(font to bold) { customTypography(font, bold) }
    }
}
