package com.rheoson.app.ui.player

import com.google.common.truth.Truth.assertThat
import org.junit.Test

class SeekBarTimeLabelTest {

    @Test
    fun defaultMode_showsElapsedAndTotal() {
        val labels = seekTimeLabels(positionMs = 83_000L, durationMs = 243_000L, showRemaining = false)

        assertThat(labels.primary).isEqualTo("1:23")
        assertThat(labels.total).isEqualTo("4:03")
        assertThat(labels.showingRemaining).isFalse()
    }

    @Test
    fun toggledMode_showsRemainingAndTotal() {
        val labels = seekTimeLabels(positionMs = 83_000L, durationMs = 243_000L, showRemaining = true)

        assertThat(labels.primary).isEqualTo("\u22122:40")
        assertThat(labels.total).isEqualTo("4:03")
        assertThat(labels.showingRemaining).isTrue()
    }

    @Test
    fun positionIsClampedToDuration() {
        val over = seekTimeLabels(positionMs = 999_000L, durationMs = 200_000L, showRemaining = false)
        assertThat(over.primary).isEqualTo("3:20")

        val overRemaining = seekTimeLabels(positionMs = 999_000L, durationMs = 200_000L, showRemaining = true)
        assertThat(overRemaining.primary).isEqualTo("\u22120:00")
    }

    @Test
    fun unknownDuration_showsPlaceholderTotal() {
        val labels = seekTimeLabels(positionMs = 42_000L, durationMs = 0L, showRemaining = true)

        assertThat(labels.primary).isEqualTo("0:42")
        assertThat(labels.total).isEqualTo("--:--")
        assertThat(labels.showingRemaining).isFalse()
    }

    @Test
    fun negativeInputsAreClampedToZero() {
        assertThat(formatTime(-5_000L)).isEqualTo("0:00")
        val labels = seekTimeLabels(positionMs = -10_000L, durationMs = 60_000L, showRemaining = false)
        assertThat(labels.primary).isEqualTo("0:00")
        assertThat(labels.total).isEqualTo("1:00")
    }

    @Test
    fun longDurationsUseHours() {
        assertThat(formatTime(3_661_000L)).isEqualTo("1:01:01")
        val labels = seekTimeLabels(positionMs = 3_661_000L, durationMs = 7_322_000L, showRemaining = false)
        assertThat(labels.primary).isEqualTo("1:01:01")
        assertThat(labels.total).isEqualTo("2:02:02")

        val remaining = seekTimeLabels(positionMs = 3_661_000L, durationMs = 7_322_000L, showRemaining = true)
        assertThat(remaining.primary).isEqualTo("\u22121:01:01")
    }

    @Test
    fun remainingAlwaysComplementsElapsed() {
        val duration = 305_000L
        for (position in listOf(0L, 1_000L, 61_000L, 150_000L, 304_000L, 305_000L)) {
            val elapsed = seekTimeLabels(position, duration, showRemaining = false)
            val remaining = seekTimeLabels(position, duration, showRemaining = true)
            val elapsedSec = position.coerceIn(0L, duration) / 1000L
            val durationSec = duration / 1000L
            assertThat(elapsed.primary).isEqualTo(formatTime(elapsedSec * 1000L))
            assertThat(remaining.primary).isEqualTo("\u2212${formatTime((durationSec - elapsedSec) * 1000L)}")
            assertThat(elapsed.total).isEqualTo(remaining.total)
        }
    }
}
