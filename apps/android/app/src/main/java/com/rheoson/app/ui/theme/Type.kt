@file:OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)

package com.rheoson.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.rheoson.app.R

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

fun lyricsLeadFontFamily(bold: Boolean): FontFamily = if (bold) LyricsLeadBoldFontFamily else LyricsLeadFontFamily
fun lyricsBackingFontFamily(bold: Boolean): FontFamily = if (bold) LyricsBackingBoldFontFamily else LyricsBackingFontFamily
fun lyricsSubLineFontFamily(bold: Boolean): FontFamily = if (bold) LyricsSubLineBoldFontFamily else LyricsSubLineFontFamily

/**
 * App type scale: Spotify-style hierarchy (bold, tight titles over calm body
 * text) on a slightly tighter iOS-like scale. Sizes are ~10-20% smaller than
 * the old Material defaults so titles wrap in fewer lines and long rows stop
 * clipping. Line heights stay 1.3-1.45x so text never touches its bounds.
 *
 * Scale (sp / line height):
 *   display   44/52  36/43  30/37
 *   headline  26/32  22/28  20/26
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
        lineHeight = 52.sp,
        letterSpacing = (-1.0).sp,
    ),
    displayMedium = TextStyle(
        fontFamily = spotifySans(weight = (740f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 36.sp,
        lineHeight = 43.sp,
        letterSpacing = (-0.75).sp,
    ),
    displaySmall = TextStyle(
        fontFamily = spotifySans(weight = (720f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 30.sp,
        lineHeight = 37.sp,
        letterSpacing = (-0.5).sp,
    ),
    headlineLarge = TextStyle(
        fontFamily = spotifySans(weight = (720f + boost).coerceAtMost(900f)),
        fontWeight = if (boost > 0f) FontWeight.ExtraBold else FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 32.sp,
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
    displayLarge = systemStyle(FontWeight.Bold, 44, 52, -0.8f),
    displayMedium = systemStyle(FontWeight.Bold, 36, 43, -0.6f),
    displaySmall = systemStyle(FontWeight.Bold, 30, 37, -0.4f),
    headlineLarge = systemStyle(FontWeight.Bold, 26, 32, -0.3f),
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
    displayLarge = systemStyle(FontWeight.ExtraBold, 44, 52, -0.8f),
    displayMedium = systemStyle(FontWeight.ExtraBold, 36, 43, -0.6f),
    displaySmall = systemStyle(FontWeight.ExtraBold, 30, 37, -0.4f),
    headlineLarge = systemStyle(FontWeight.ExtraBold, 26, 32, -0.3f),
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
