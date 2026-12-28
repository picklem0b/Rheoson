package com.rheoson.app.data.music

import com.google.common.truth.Truth.assertThat
import io.mockk.mockk
import kotlinx.serialization.json.Json
import org.junit.Test

class MoodsGenreSongsTest {
    @Test
    fun genreSongsSortFromMostToLeastPopular() {
        val songs = parseMoodGenreSongs(Json.parseToJsonElement(FIXTURE), parserApi())

        assertThat(songs.map { it.title }).containsExactly("Top Hit", "Quiet Hit").inOrder()
        assertThat(songs.map { it.artist }).containsExactly("Big Artist", "Small Artist").inOrder()
        assertThat(songs.map { it.videoId }).containsExactly("big000000001", "quiet0000001").inOrder()
    }

    @Test
    fun popularityCountParsesViewsAndPlays() {
        assertThat(parsePopularityCount("1.2B plays")).isEqualTo(1_200_000_000L)
        assertThat(parsePopularityCount("349M views")).isEqualTo(349_000_000L)
        assertThat(parsePopularityCount("15K views")).isEqualTo(15_000L)
        assertThat(parsePopularityCount("1,234 views")).isEqualTo(1_234L)
        assertThat(parsePopularityCount("no count here")).isNull()
    }

    @Test
    fun genreCategoryLabelsMapToYouTubeMusicTiles() {
        assertThat(genreCategoryLabel("pop")).isEqualTo("Pop")
        assertThat(genreCategoryLabel("electronic")).isEqualTo("Dance & electronic")
        assertThat(genreCategoryLabel("r&b")).isEqualTo("R&B & soul")
        assertThat(genreCategoryLabel("Lo-Fi")).isNull()
    }

    private fun parserApi() = InnerTubeMusicApi(
        http = mockk(relaxed = true),
        innerTubeXExtractor = mockk(relaxed = true),
        ytAuth = mockk(relaxed = true),
        settingsPreferences = mockk(relaxed = true),
        appContext = mockk(relaxed = true),
    )

    private companion object {
        val FIXTURE = """
            {"contents":{"singleColumnBrowseResultsRenderer":{"tabs":[{"tabRenderer":{"content":{"sectionListRenderer":{"contents":[
              {"musicCarouselShelfRenderer":{
                "header":{"musicCarouselShelfBasicHeaderRenderer":{"title":{"runs":[{"text":"Featured playlists"}]}}},
                "contents":[{"musicTwoRowItemRenderer":{
                  "title":{"runs":[{"text":"Pop Hits"}]},
                  "navigationEndpoint":{"browseEndpoint":{"browseId":"VLPLtest"}}
                }}]
              }},
              {"musicCarouselShelfRenderer":{
                "header":{"musicCarouselShelfBasicHeaderRenderer":{"title":{"runs":[{"text":"Songs"}]}}},
                "contents":[
                  {"musicResponsiveListItemRenderer":{
                    "navigationEndpoint":{"watchEndpoint":{"videoId":"quiet0000001"}},
                    "flexColumns":[
                      {"musicResponsiveListItemFlexColumnRenderer":{"text":{"runs":[{"text":"Quiet Hit"}]}}},
                      {"musicResponsiveListItemFlexColumnRenderer":{"text":{"runs":[
                        {"text":"Small Artist"},{"text":" • "},{"text":"5M views"}
                      ]}}}
                    ],
                    "thumbnail":{"musicThumbnailRenderer":{"thumbnail":{"thumbnails":[{"url":"https://example.com/quiet.jpg"}]}}}
                  }},
                  {"musicResponsiveListItemRenderer":{
                    "navigationEndpoint":{"watchEndpoint":{"videoId":"big000000001"}},
                    "flexColumns":[
                      {"musicResponsiveListItemFlexColumnRenderer":{"text":{"runs":[{"text":"Top Hit"}]}}},
                      {"musicResponsiveListItemFlexColumnRenderer":{"text":{"runs":[
                        {"text":"Big Artist"},{"text":" • "},{"text":"1.2B views"}
                      ]}}}
                    ],
                    "thumbnail":{"musicThumbnailRenderer":{"thumbnail":{"thumbnails":[{"url":"https://example.com/top.jpg"}]}}}
                  }}
                ]
              }}
            ]}}}}]}}}
        """.trimIndent()
    }
}
