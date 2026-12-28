package com.rheoson.app.ui.search

/** Search chips shown before a query. Tapping one opens its top genre songs. */
internal val EXPLORE_GENRES = listOf(
    "Pop", "Rock", "Hip-Hop", "Lo-Fi", "Electronic", "Indie",
    "R&B", "Bollywood", "Jazz", "Metal", "Acoustic", "Chill",
    "Anime", "Classical", "Synthwave",
)

/**
 * An exact genre chip or suggestion opens genre results instead of a text
 * search, so "Pop" returns popular pop songs rather than a song named "Pop".
 */
internal fun genreSuggestionForQuery(query: String): String? {
    val trimmed = query.trim()
    return EXPLORE_GENRES.firstOrNull { it.equals(trimmed, ignoreCase = true) }
}
