package com.rheoson.app.ui.common

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.rheoson.app.ui.theme.isLiquidGlassBackdropSupported
import com.rheoson.app.ui.theme.liquidGlassCardBorder
import com.rheoson.app.ui.theme.liquidGlassCardChrome
import com.rheoson.app.ui.theme.liquidGlassCardColor


/**
 * Keeps content composition stable when Liquid Glass is toggled.
 * When app-wide Liquid Glass is on the card becomes a translucent glass
 * tile with a light sheen and rim, with no backdrop capture or blur cost.
 */
@Composable
fun LiquidGlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(24.dp),
    enabled: Boolean = false,
    tintColor: Color = Color.Unspecified,
    contentColor: Color = Color.Unspecified,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val glass = isLiquidGlassBackdropSupported()
    val resolvedContentColor = if (contentColor.isSpecified) {
        contentColor
    } else {
        MaterialTheme.colorScheme.onSurface
    }

    val baseColor = if (tintColor.isSpecified) tintColor else MaterialTheme.colorScheme.surfaceContainer
    val cardColor = if (glass) liquidGlassCardColor(baseColor) else baseColor
    val clickModifier = if (onClick != null) {
        Modifier.clickable(
            role = Role.Button,
            onClick = onClick,
        )
    } else Modifier

    Card(
        modifier = modifier
            .then(if (glass) Modifier.liquidGlassCardChrome(shape) else Modifier)
            .then(clickModifier),
        shape = shape,
        border = if (glass) liquidGlassCardBorder() else null,
        colors = CardDefaults.cardColors(
            containerColor = cardColor,
            contentColor = resolvedContentColor,
        ),
    ) {
        Column(Modifier.padding(16.dp), content = content)
    }
}
