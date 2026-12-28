package com.rheoson.app.data.local

import java.util.Locale

/**
 * Market defaults for catalogue requests. Rheoson is a South African app, so
 * South Africa is the default region whenever the device has no usable one.
 */
object AppRegion {
    const val DEFAULT_COUNTRY = "ZA"

    private val PSEUDO_COUNTRIES = setOf("XA", "XB", "XC", "ZZ")

    /** Normalizes a two-letter region code, or returns null when it is not usable. */
    fun normalize(raw: String?): String? = raw
        ?.trim()
        ?.uppercase(Locale.ROOT)
        ?.takeIf { it.length == 2 && it.all { c -> c in 'A'..'Z' } && it !in PSEUDO_COUNTRIES }

    /** The device country code, or South Africa when the device has no usable country. */
    fun deviceCountry(): String =
        normalize(runCatching { Locale.getDefault().country }.getOrDefault(""))
            ?: DEFAULT_COUNTRY

    /** Lowercase storefront code for services such as Apple Music. */
    fun deviceStorefront(): String = deviceCountry().lowercase(Locale.ROOT)
}
