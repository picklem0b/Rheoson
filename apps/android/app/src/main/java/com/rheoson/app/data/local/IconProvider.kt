package com.rheoson.app.data.local

import androidx.compose.runtime.mutableStateOf

/**
 * Which library draws the app's Compose icons.
 *
 * The icon list itself is fixed: the setting swaps the provider for every icon
 * the app uses, not single icons.
 */
enum class IconProvider(val storageValue: String) {
    LUCIDE("lucide"),
    MATERIAL("material"),
    PHOSPHOR("phosphor");

    companion object {
        fun fromStorage(value: String?): IconProvider =
            entries.firstOrNull { it.storageValue == value } ?: LUCIDE
    }
}

/**
 * Snapshot state read by every icon slot. Compose scopes that draw icons
 * subscribe to it, so one provider change redraws the visible icons only.
 */
object IconProviderRuntime {
    val current = mutableStateOf(IconProvider.LUCIDE)

    fun set(provider: IconProvider) {
        if (current.value != provider) current.value = provider
    }
}
