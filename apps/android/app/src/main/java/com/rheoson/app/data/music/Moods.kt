package com.rheoson.app.data.music

import androidx.compose.runtime.Immutable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject

internal const val MOODS_BROWSE_ID = "FEmusic_moods_and_genres"
internal const val MOOD_CATEGORY_BROWSE_ID = "FEmusic_moods_and_genres_category"

@Immutable
data class MoodTile(
    val label: String,
    val colorArgb: Long,
    val browseId: String,
    val params: String,
) {
    val key: String get() = "$browseId:$params"
}

@Immutable
data class MoodGroup(
    val title: String,
    val tiles: List<MoodTile>,
)

@Immutable
data class MoodCategory(
    val title: String,
    val shelves: List<HomeShelf>,
)

/** Reads only the page's ordered navigation grids, without personalized response metadata. */
internal fun parseMoodGroups(root: JsonElement): List<MoodGroup> {
    val sections = root.obj("contents")
        ?.obj("singleColumnBrowseResultsRenderer")
        ?.array("tabs")?.firstOrNull()
        ?.obj("tabRenderer")?.obj("content")
        ?.obj("sectionListRenderer")?.array("contents")
        ?: return emptyList()

    return sections.mapNotNull { section ->
        val grid = section.obj("gridRenderer") ?: return@mapNotNull null
        val title = homeRunsText(grid.obj("header")?.obj("gridHeaderRenderer")?.obj("title"))
            ?: return@mapNotNull null
        val tiles = grid.array("items").orEmpty().mapNotNull tile@{ item ->
            val button = item.obj("musicNavigationButtonRenderer") ?: return@tile null
            val label = homeRunsText(button.obj("buttonText")) ?: return@tile null
            val endpoint = button.obj("clickCommand")?.obj("browseEndpoint") ?: return@tile null
            val browseId = endpoint.string("browseId")
                ?.takeIf { it == MOOD_CATEGORY_BROWSE_ID } ?: return@tile null
            val params = endpoint.string("params")?.takeIf { it.isNotBlank() } ?: return@tile null
            val color = button.obj("solid")?.string("leftStripeColor")?.toLongOrNull()
                ?.takeIf { it in 0L..0xFFFFFFFFL } ?: return@tile null
            MoodTile(label = label, colorArgb = color, browseId = browseId, params = params)
        }
        MoodGroup(title = title, tiles = tiles)
    }
}

internal fun parseMoodCategory(root: JsonElement, api: InnerTubeMusicApi): MoodCategory =
    MoodCategory(
        title = homeRunsText(root.obj("header")?.obj("musicHeaderRenderer")?.obj("title")).orEmpty(),
        shelves = api.parseHomeShelves(root).mapNotNull { shelf ->
            val playlists = shelf.items.filterIsInstance<HomeShelfItem.Playlist>()
            if (playlists.isEmpty()) null else shelf.copy(items = playlists)
        },
    )

private val POPULARITY_PATTERN = Regex(
    """(\d+(?:[.,]\d+)?)\s*([KMB])?\s*(?:views?|plays?)\b""",
    RegexOption.IGNORE_CASE,
)

/** Parses YouTube Music's "349M views" / "1.2B plays" labels into a comparable count. */
internal fun parsePopularityCount(text: String): Long? {
    val match = POPULARITY_PATTERN.find(text) ?: return null
    val suffix = match.groupValues[2].uppercase()
    val raw = match.groupValues[1]
    val amount = if (suffix.isEmpty()) {
        raw.replace(",", "").toDoubleOrNull()
    } else {
        raw.replace(',', '.').toDoubleOrNull()
    } ?: return null
    val multiplier = when (suffix) {
        "K" -> 1_000.0
        "M" -> 1_000_000.0
        "B" -> 1_000_000_000.0
        else -> 1.0
    }
    return (amount * multiplier).toLong()
}

/** Maps search chip labels to the YouTube Music moods/genres tile labels. */
internal fun genreCategoryLabel(genre: String): String? = when (genre.trim().lowercase()) {
    "pop" -> "Pop"
    "rock" -> "Rock"
    "hip-hop" -> "Hip-hop"
    "electronic" -> "Dance & electronic"
    "indie" -> "Indie & alternative"
    "r&b" -> "R&B & soul"
    "bollywood" -> "Bollywood & Indian"
    "jazz" -> "Jazz"
    "metal" -> "Metal"
    "acoustic" -> "Folk & acoustic"
    "classical" -> "Classical"
    else -> null
}

private fun JsonObject.popularityTexts(): List<String> {
    val texts = mutableListOf<String>()
    array("flexColumns").orEmpty().forEach { column ->
        column.asObject()?.obj("musicResponsiveListItemFlexColumnRenderer")
            ?.obj("text")?.array("runs").orEmpty().forEach { run ->
                run.asObject()?.string("text")?.let(texts::add)
            }
    }
    array("fixedColumns").orEmpty().forEach { column ->
        column.asObject()?.obj("musicResponsiveListItemFixedColumnRenderer")
            ?.obj("text")?.array("runs").orEmpty().forEach { run ->
                run.asObject()?.string("text")?.let(texts::add)
            }
    }
    obj("subtitle")?.array("runs").orEmpty().forEach { run ->
        run.asObject()?.string("text")?.let(texts::add)
    }
    return texts
}

/**
 * Reads the "Songs" shelf of a YouTube Music genre category, ordered from most
 * to least views. Categories without a song shelf (moods) return an empty list.
 */
internal fun parseMoodGenreSongs(root: JsonElement, api: InnerTubeMusicApi): List<YouTubeMusicTrack> {
    val shelves = mutableListOf<JsonObject>()
    collectObjects(root, "musicCarouselShelfRenderer", shelves)
    for (shelf in shelves) {
        val items = shelf.array("contents") ?: continue
        if (items.isEmpty()) continue
        val rows = items.mapNotNull { it.asObject()?.obj("musicResponsiveListItemRenderer") }
        if (rows.size != items.size) continue
        val songs = rows.map { renderer ->
            val popularity = renderer.popularityTexts().firstNotNullOfOrNull(::parsePopularityCount) ?: 0L
            api.parseSong(renderer)?.let { it to popularity }
        }
        if (songs.all { it != null }) {
            return songs.filterNotNull().sortedByDescending { it.second }.map { it.first }
        }
    }
    return emptyList()
}
