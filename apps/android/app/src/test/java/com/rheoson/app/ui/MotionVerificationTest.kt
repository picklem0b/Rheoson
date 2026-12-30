package com.rheoson.app.ui

import androidx.compose.animation.core.SpringSpec
import com.google.common.truth.Truth.assertThat
import com.rheoson.app.ui.common.ExpressiveMotion
import com.rheoson.app.ui.player.PlayerSheetCloseSpec
import com.rheoson.app.ui.player.PlayerSheetOpenSpec
import org.junit.Test
import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.sqrt

/**
 * Mathematical checks for the app's motion specs.
 *
 * A mass-spring system with stiffness k and damping ratio z settles along
 * e^(-z * sqrt(k) * t). Time to stay within a fraction f of the target is
 *   t(f) = -ln(f) / (z * sqrt(k))
 * and peak overshoot for an underdamped spring is
 *   exp(-pi * z / sqrt(1 - z^2)).
 *
 * These tests lock the budgets so a future edit cannot silently bring back
 * the slow 110-stiffness player sheet (~430 ms to 2%) or a bouncy press.
 */
class MotionVerificationTest {

    private fun settleSeconds(spec: SpringSpec<Float>, fraction: Float = 0.02f): Double {
        val omega = sqrt(spec.stiffness.toDouble())
        return -ln(fraction.toDouble()) / (spec.dampingRatio * omega)
    }

    private fun overshoot(spec: SpringSpec<Float>): Double {
        val z = spec.dampingRatio.toDouble()
        if (z >= 1.0) return 0.0
        return exp(-Math.PI * z / sqrt(1.0 - z * z))
    }

    @Test
    fun playerSheetOpen_settlesQuicklyWithoutBounce() {
        assertThat(PlayerSheetOpenSpec.dampingRatio).isAtLeast(0.85f)
        assertThat(settleSeconds(PlayerSheetOpenSpec)).isLessThan(0.25)
        assertThat(overshoot(PlayerSheetOpenSpec)).isLessThan(0.01)
    }

    @Test
    fun playerSheetClose_settlesQuicklyWithoutBounce() {
        assertThat(PlayerSheetCloseSpec.dampingRatio).isAtLeast(0.85f)
        assertThat(settleSeconds(PlayerSheetCloseSpec)).isLessThan(0.25)
        assertThat(overshoot(PlayerSheetCloseSpec)).isLessThan(0.01)
    }

    @Test
    fun sharedMotion_meetsInteractionBudgets() {
        val fast = ExpressiveMotion.spatialFast<Float>()
        val default = ExpressiveMotion.spatialDefault<Float>()
        val slow = ExpressiveMotion.spatialSlow<Float>()
        val effectsFast = ExpressiveMotion.effectsFast<Float>()
        val effectsDefault = ExpressiveMotion.effectsDefault<Float>()

        assertThat(settleSeconds(fast)).isLessThan(0.15)
        assertThat(settleSeconds(default)).isLessThan(0.20)
        assertThat(settleSeconds(slow)).isLessThan(0.25)
        assertThat(settleSeconds(effectsFast)).isLessThan(0.15)
        assertThat(settleSeconds(effectsDefault)).isLessThan(0.20)

        listOf(fast, default, slow).forEach { spec ->
            assertThat(spec.dampingRatio).isAtLeast(0.85f)
            assertThat(overshoot(spec)).isLessThan(0.01)
        }
        // Effects animate alpha/colour: no overshoot allowed.
        assertThat(effectsFast.dampingRatio).isAtLeast(1f)
        assertThat(effectsDefault.dampingRatio).isAtLeast(1f)
    }
}
