package com.rheoson.app.ui.search

import com.google.common.truth.Truth.assertThat
import org.junit.Test

class SearchGenreTest {
    @Test
    fun exactExploreGenreRoutesToGenre() {
        assertThat(genreSuggestionForQuery("Pop")).isEqualTo("Pop")
        assertThat(genreSuggestionForQuery("pop")).isEqualTo("Pop")
        assertThat(genreSuggestionForQuery("  hip-hop ")).isEqualTo("Hip-Hop")
    }

    @Test
    fun longerQueriesStayNormalSearches() {
        assertThat(genreSuggestionForQuery("pop songs")).isNull()
        assertThat(genreSuggestionForQuery("Shape of You")).isNull()
        assertThat(genreSuggestionForQuery("")).isNull()
    }

    @Test
    fun exploreChipsKeepExpectedLabels() {
        assertThat(EXPLORE_GENRES).containsExactly(
            "Pop", "Rock", "Hip-Hop", "Lo-Fi", "Electronic", "Indie",
            "R&B", "Bollywood", "Jazz", "Metal", "Acoustic", "Chill",
            "Anime", "Classical", "Synthwave",
        ).inOrder()
    }
}
