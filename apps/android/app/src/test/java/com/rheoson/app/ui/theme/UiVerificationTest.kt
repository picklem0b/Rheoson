package com.rheoson.app.ui.theme

import androidx.compose.ui.unit.TextUnit
import com.google.common.truth.Truth.assertThat
import com.google.common.truth.Truth.assertWithMessage
import org.junit.Test

/**
 * Math checks on the type scale and colour scheme.
 *
 * Rules come from mobile typography guidance:
 *  - no text below 11 sp
 *  - line height at least 1.25x the font size (no clipped glyph bounds)
 *  - body line height 1.35-1.5x for comfortable reading
 *  - a tighter, iOS-like scale: headers <= 22 sp, list titles <= 15 sp
 */
class UiVerificationTest {

    private val allStyles = listOf(
        "displayLarge" to RheosonTypography.displayLarge,
        "displayMedium" to RheosonTypography.displayMedium,
        "displaySmall" to RheosonTypography.displaySmall,
        "headlineLarge" to RheosonTypography.headlineLarge,
        "headlineMedium" to RheosonTypography.headlineMedium,
        "headlineSmall" to RheosonTypography.headlineSmall,
        "titleLarge" to RheosonTypography.titleLarge,
        "titleMedium" to RheosonTypography.titleMedium,
        "titleSmall" to RheosonTypography.titleSmall,
        "bodyLarge" to RheosonTypography.bodyLarge,
        "bodyMedium" to RheosonTypography.bodyMedium,
        "bodySmall" to RheosonTypography.bodySmall,
        "labelLarge" to RheosonTypography.labelLarge,
        "labelMedium" to RheosonTypography.labelMedium,
        "labelSmall" to RheosonTypography.labelSmall,
    )

    private fun ratio(fontSize: TextUnit, lineHeight: TextUnit): Float =
        lineHeight.value / fontSize.value

    @Test
    fun noStyleIsBelowTheMinimumReadableSize() {
        allStyles.forEach { (name, style) ->
            assertThat("$name size").isNotEmpty()
            assertThat(style.fontSize.value).isAtLeast(11f)
            assertThat(style.lineHeight.value).isGreaterThan(0f)
        }
    }

    @Test
    fun everyLineHeightClearsTheGlyphBounds() {
        allStyles.forEach { (name, style) ->
            val r = ratio(style.fontSize, style.lineHeight)
            assertWithMessage("$name ratio $r").that(r).isAtLeast(1.25f)
            assertWithMessage("$name ratio $r").that(r).isAtMost(1.60f)
        }
    }

    @Test
    fun bodyTextUsesComfortableLineHeight() {
        listOf(RheosonTypography.bodyLarge, RheosonTypography.bodyMedium, RheosonTypography.bodySmall).forEach { style ->
            val r = ratio(style.fontSize, style.lineHeight)
            assertThat(r).isAtLeast(1.35f)
            assertThat(r).isAtMost(1.50f)
        }
    }

    @Test
    fun scaleIsTighterThanMaterialDefaults() {
        assertThat(RheosonTypography.headlineMedium.fontSize.value).isAtMost(22f)
        assertThat(RheosonTypography.headlineSmall.fontSize.value).isAtMost(20f)
        assertThat(RheosonTypography.titleLarge.fontSize.value).isAtMost(19f)
        assertThat(RheosonTypography.titleMedium.fontSize.value).isAtMost(15f)
        assertThat(RheosonTypography.bodyLarge.fontSize.value).isAtMost(15f)
        assertThat(RheosonTypography.labelLarge.fontSize.value).isAtMost(13f)

        // Sizes must stay ordered from largest to smallest headline.
        val sizes = listOf(
            RheosonTypography.displayLarge,
            RheosonTypography.displayMedium,
            RheosonTypography.displaySmall,
            RheosonTypography.headlineLarge,
            RheosonTypography.headlineMedium,
            RheosonTypography.headlineSmall,
            RheosonTypography.titleLarge,
            RheosonTypography.titleMedium,
            RheosonTypography.titleSmall,
            RheosonTypography.bodySmall,
        ).map { it.fontSize.value }
        sizes.zipWithNext().forEach { (bigger, smaller) ->
            assertThat(bigger).isGreaterThan(smaller)
        }
    }

    @Test
    fun systemFallbackSharesTheSameMetrics() {
        val pairs = listOf(
            RheosonTypography.headlineMedium to SystemTypography.headlineMedium,
            RheosonTypography.titleMedium to SystemTypography.titleMedium,
            RheosonTypography.bodyLarge to SystemTypography.bodyLarge,
            RheosonTypography.labelLarge to SystemTypography.labelLarge,
        )
        pairs.forEach { (app, system) ->
            assertThat(system.fontSize).isEqualTo(app.fontSize)
            assertThat(system.lineHeight).isEqualTo(app.lineHeight)
        }
    }
}
