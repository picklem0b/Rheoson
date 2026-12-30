package com.rheoson.app.ui.settings

import com.rheoson.app.ui.icons.AppIcons
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.AlertDialog
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import com.rheoson.app.ui.common.ExpressiveLoadingIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.rheoson.app.R
import com.rheoson.app.data.local.SettingsPreferences
import com.rheoson.app.diagnostics.AnalyticsReporting
import com.rheoson.app.ui.common.ExpressiveHeader
import com.rheoson.app.ui.common.GlassHeaderLayout
import com.rheoson.app.ui.common.adaptiveContentWidth
import com.rheoson.app.ui.common.safeDrawingBottomPadding
import com.rheoson.app.ui.common.safeHorizontalContentPadding
import com.rheoson.app.ui.player.LocalMiniPlayerScrollClearance
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

val DEFAULT_YT_MUSIC_SECTIONS = listOf(
    "Fresh finds, old favorites",
    "Listen again",
    "Forgotten favorites",
    "Listen together",
    "Mixes to explore",
    "Favourite to revisit",
    "Album for you",
    "Cover and remixes",
    "Recaps",
    "Albums for you",
    "From the community",
    "Heard in shorts",
    "From your library",
    "Your daily discover",
    "Featured playlist for you",
    "Live performances",
    "Similar to",
    "Recommended music videos",
    "COMMUNITY PLAYLISTS",
    "Energy boosters",
    "Feel good",
    "Workout",
    "Relax",
    "Focus",
    "Commute",
    "Party",
    "Romance",
    "Sleep",
)

data class UniversalSectionItem(
    val id: String,
    val titleRes: Int? = null,
    val rawTitle: String? = null,
    val subtitleRes: Int? = null,
    val rawSubtitle: String? = null,
    val isYouTube: Boolean = false,
    val icon: @Composable () -> ImageVector,
)

val ALL_DEFAULT_UNIVERSAL_SECTIONS: List<UniversalSectionItem> = listOf(
    UniversalSectionItem("quick_tiles", titleRes = R.string.home_section_quick_tiles_title, subtitleRes = R.string.home_section_quick_tiles_sub, isYouTube = false, icon = { AppIcons.Dashboard }),
    UniversalSectionItem("taste_strip", titleRes = R.string.home_section_taste_strip_title, subtitleRes = R.string.home_section_taste_strip_sub, isYouTube = false, icon = { AppIcons.Sell }),
    UniversalSectionItem("discover_new_music", titleRes = R.string.home_section_discover_title, subtitleRes = R.string.home_section_discover_sub, isYouTube = false, icon = { AppIcons.Explore }),
    UniversalSectionItem("preview_queues", titleRes = R.string.home_section_preview_queues_title, subtitleRes = R.string.home_section_preview_queues_sub, isYouTube = false, icon = { AppIcons.QueueMusic }),
    UniversalSectionItem("quick_picks", titleRes = R.string.home_section_quick_picks_title, subtitleRes = R.string.home_section_quick_picks_sub, isYouTube = false, icon = { AppIcons.Bolt }),
    UniversalSectionItem("because_you_listen_to", titleRes = R.string.home_section_because_title, subtitleRes = R.string.home_section_because_sub, isYouTube = false, icon = { AppIcons.History }),
    UniversalSectionItem("fresh_finds", titleRes = R.string.home_section_fresh_title, subtitleRes = R.string.home_section_fresh_sub, isYouTube = false, icon = { AppIcons.Whatshot }),
    UniversalSectionItem("yt:Fresh finds, old favorites", rawTitle = "Fresh finds, old & favorites", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Whatshot }),
    UniversalSectionItem("yt:Listen again", rawTitle = "Listen again", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Replay }),
    UniversalSectionItem("jump_back_in", titleRes = R.string.home_section_jump_title, subtitleRes = R.string.home_section_jump_sub, isYouTube = false, icon = { AppIcons.Replay }),
    UniversalSectionItem("yt:Forgotten favorites", rawTitle = "Forgotten favorites", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Favorite }),
    UniversalSectionItem("yt:Listen together", rawTitle = "Listen together", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Group }),
    UniversalSectionItem("yt:Mixes to explore", rawTitle = "Mixes to explore", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Shuffle }),
    UniversalSectionItem("spotlight_hero", titleRes = R.string.home_section_spotlight_title, subtitleRes = R.string.home_section_spotlight_sub, isYouTube = false, icon = { AppIcons.Star }),
    UniversalSectionItem("top_artists", titleRes = R.string.home_section_artists_title, subtitleRes = R.string.home_section_artists_sub, isYouTube = false, icon = { AppIcons.People }),
    UniversalSectionItem("yt:Favourite to revisit", rawTitle = "Favourite to revisit", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Favorite }),
    UniversalSectionItem("heavy_rotation", titleRes = R.string.home_section_heavy_title, subtitleRes = R.string.home_section_heavy_sub, isYouTube = false, icon = { AppIcons.Favorite }),
    UniversalSectionItem("albums_in_rotation", titleRes = R.string.home_section_albums_title, subtitleRes = R.string.home_section_albums_sub, isYouTube = false, icon = { AppIcons.Album }),
    UniversalSectionItem("yt:Album for you", rawTitle = "Album for you", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Album }),
    UniversalSectionItem("new_releases", titleRes = R.string.home_section_releases_title, subtitleRes = R.string.home_section_releases_sub, isYouTube = false, icon = { AppIcons.NewReleases }),
    UniversalSectionItem("yt:Cover and remixes", rawTitle = "Cover and remixes", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.GraphicEq }),
    UniversalSectionItem("yt:Recaps", rawTitle = "Recaps", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.BarChart }),
    UniversalSectionItem("yt:Albums for you", rawTitle = "Albums for you", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Album }),
    UniversalSectionItem("trending_charts", titleRes = R.string.home_section_charts_title, subtitleRes = R.string.home_section_charts_sub, isYouTube = false, icon = { AppIcons.TrendingUp }),
    UniversalSectionItem("yt:From the community", rawTitle = "From the community", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Group }),
    UniversalSectionItem("yt:Heard in shorts", rawTitle = "Heard in shorts", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.SmartDisplay }),
    UniversalSectionItem("yt:From your library", rawTitle = "From your library", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.LibraryMusic }),
    UniversalSectionItem("mixed_for_you", titleRes = R.string.home_section_mixes_title, subtitleRes = R.string.home_section_mixes_sub, isYouTube = false, icon = { AppIcons.Shuffle }),
    UniversalSectionItem("yt:Your daily discover", rawTitle = "Your daily discover", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.AutoAwesome }),
    UniversalSectionItem("yt:Featured playlist for you", rawTitle = "Featured playlist for you", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.QueueMusic }),
    UniversalSectionItem("yt:Live performances", rawTitle = "Live performances", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Headphones }),
    UniversalSectionItem("podcast_shelf", rawTitle = "Podcasts", rawSubtitle = "Popular podcast shows", isYouTube = false, icon = { AppIcons.Mic }),
    UniversalSectionItem("moods_and_genres", titleRes = R.string.moods_title, rawSubtitle = "Browse by mood and genre", isYouTube = false, icon = { AppIcons.Category }),
    // Extra default YTM sections
    UniversalSectionItem("yt:Similar to", rawTitle = "Similar to", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Subscriptions }),
    UniversalSectionItem("yt:Music video for you", rawTitle = "Music video for you", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.SmartDisplay }),
    UniversalSectionItem("yt:Trending songs for you", rawTitle = "Trending songs for you", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.TrendingUp }),
    UniversalSectionItem("yt:Recommended music videos", rawTitle = "Recommended music videos", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.SmartDisplay }),
    UniversalSectionItem("yt:Energy boosters", rawTitle = "Energy boosters", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Bolt }),
    UniversalSectionItem("yt:Feel good", rawTitle = "Feel good", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Favorite }),
    UniversalSectionItem("yt:Workout", rawTitle = "Workout", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Whatshot }),
    UniversalSectionItem("yt:Relax", rawTitle = "Relax", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Headphones }),
    UniversalSectionItem("yt:Focus", rawTitle = "Focus", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.GraphicEq }),
    UniversalSectionItem("yt:Commute", rawTitle = "Commute", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Radio }),
    UniversalSectionItem("yt:Party", rawTitle = "Party", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.AutoAwesome }),
    UniversalSectionItem("yt:Romance", rawTitle = "Romance", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Favorite }),
    UniversalSectionItem("yt:Sleep", rawTitle = "Sleep", rawSubtitle = "YouTube Music Section", isYouTube = true, icon = { AppIcons.Headphones }),
)

/**
 * True when every toggleable Home section is hidden ("Hide all"). The greeting
 * and Infinite Radio rows are permanent, so Home shows them only while at
 * least one toggleable section is enabled.
 */
fun areAllHomeSectionsHidden(hiddenIds: Set<String>): Boolean =
    ALL_DEFAULT_UNIVERSAL_SECTIONS.all { it.id in hiddenIds }

/** Default-feed paging is skipped while every Home section is hidden; chip paging and music prefetch stay active. */
fun shouldRequestNextHomePage(
    nearListEnd: Boolean,
    prefetchMusic: Boolean,
    allSectionsHidden: Boolean,
    isChipActive: Boolean,
): Boolean = prefetchMusic || (nearListEnd && !(allSectionsHidden && !isChipActive))

@HiltViewModel
class HomeSectionsViewModel @Inject constructor(
    private val settingsPreferences: SettingsPreferences,
) : ViewModel() {
    data class UiState(
        val sections: List<UniversalSectionItem> = ALL_DEFAULT_UNIVERSAL_SECTIONS,
        val hiddenSections: Set<String> = emptySet(),
        val pinnedSections: Set<String> = emptySet(),
        val homeChipStripVisible: Boolean = true,
        val isLoaded: Boolean = false,
    )

    private val _uiState = MutableStateFlow(UiState())
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            val settings = settingsPreferences.settings.first()
            val hiddenInApp = settings.hiddenHomeSections
            val ytHidden = settings.ytMusicHiddenSections
            val storedOrder = settings.homeSectionsOrder
            val pinned = settings.pinnedHomeSections
            val allHidden = hiddenInApp + ytHidden.map { "yt:$it" }.toSet()

            val defaultList = ALL_DEFAULT_UNIVERSAL_SECTIONS
            val orderedList = if (storedOrder.isEmpty()) {
                defaultList
            } else {
                val itemMap = defaultList.associateBy { it.id }
                val list = storedOrder
                    .filter { it != "hero_greeting" && it != "infinite_radio" }
                    .mapNotNull { itemMap[it] }
                    .toMutableList()
                for (defaultItem in defaultList) {
                    if (list.none { it.id == defaultItem.id }) {
                        list.add(defaultItem)
                    }
                }
                list
            }

            _uiState.value = UiState(
                sections = orderedList,
                hiddenSections = allHidden,
                pinnedSections = pinned,
                homeChipStripVisible = settings.homeChipStripVisible,
                isLoaded = true,
            )
        }
    }

    fun moveSection(fromIndex: Int, toIndex: Int) {
        val current = _uiState.value
        if (!current.isLoaded) return
        val list = current.sections.toMutableList()
        if (fromIndex !in list.indices || toIndex !in list.indices) return
        val item = list.removeAt(fromIndex)
        list.add(toIndex, item)
        _uiState.update { it.copy(sections = list) }
        saveState(list, current.hiddenSections, current.pinnedSections)
    }

    fun moveSectionLive(fromIndex: Int, toIndex: Int) {
        val current = _uiState.value
        if (!current.isLoaded) return
        val list = current.sections.toMutableList()
        if (fromIndex !in list.indices || toIndex !in list.indices) return
        val item = list.removeAt(fromIndex)
        list.add(toIndex, item)
        _uiState.update { it.copy(sections = list) }
    }

    fun commitOrder() {
        val current = _uiState.value
        if (!current.isLoaded) return
        saveState(current.sections, current.hiddenSections, current.pinnedSections)
    }

    fun toggleVisibility(id: String, visible: Boolean) {
        val current = _uiState.value
        if (!current.isLoaded) return
        val newHidden = if (visible) current.hiddenSections - id else current.hiddenSections + id
        _uiState.update { it.copy(hiddenSections = newHidden) }
        saveState(current.sections, newHidden, current.pinnedSections)
    }

    fun setHomeChipStripVisible(visible: Boolean) {
        val current = _uiState.value
        if (!current.isLoaded) return
        _uiState.update { it.copy(homeChipStripVisible = visible) }
        viewModelScope.launch { settingsPreferences.setHomeChipStripVisible(visible) }
        AnalyticsReporting.capture(
            "setting_changed",
            mapOf("action" to if (visible) "show_home_chip_strip" else "hide_home_chip_strip"),
        )
    }

    fun togglePin(id: String) {
        val current = _uiState.value
        if (!current.isLoaded) return
        val isCurrentlyPinned = id in current.pinnedSections
        val newPinned = if (isCurrentlyPinned) current.pinnedSections - id else current.pinnedSections + id
        val list = current.sections.toMutableList()
        if (!isCurrentlyPinned) {
            val idx = list.indexOfFirst { it.id == id }
            if (idx > 0) {
                val item = list.removeAt(idx)
                list.add(0, item)
            }
        }
        _uiState.update { it.copy(sections = list, pinnedSections = newPinned) }
        saveState(list, current.hiddenSections, newPinned)
    }

    fun showAll() {
        val current = _uiState.value
        if (!current.isLoaded) return
        _uiState.update { it.copy(hiddenSections = emptySet()) }
        saveState(current.sections, emptySet(), current.pinnedSections)
    }

    fun hideAll() {
        val current = _uiState.value
        if (!current.isLoaded) return
        val allHidden = current.hiddenSections + current.sections.map { it.id }
        _uiState.update { it.copy(hiddenSections = allHidden) }
        saveState(current.sections, allHidden, current.pinnedSections)
    }

    fun resetAll() {
        if (!_uiState.value.isLoaded) return
        val defaultList = ALL_DEFAULT_UNIVERSAL_SECTIONS
        _uiState.value = UiState(
            sections = defaultList,
            hiddenSections = emptySet(),
            pinnedSections = emptySet(),
            homeChipStripVisible = true,
            isLoaded = true,
        )
        viewModelScope.launch {
            settingsPreferences.resetUniversalHomeSections()
        }
    }

    private fun saveState(sections: List<UniversalSectionItem>, hidden: Set<String>, pinned: Set<String>) {
        viewModelScope.launch {
            settingsPreferences.saveUniversalHomeSections(
                order = sections.map { it.id },
                hidden = hidden,
                pinned = pinned,
            )
        }
    }
}

@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
@Composable
fun HomeSectionsScreen(
    onBack: () -> Unit,
    viewModel: HomeSectionsViewModel = hiltViewModel(),
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val visibleCount = uiState.sections.count { it.id !in uiState.hiddenSections }

    Box(
        modifier = Modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        GlassHeaderLayout(
            modifier = Modifier
                .fillMaxSize()
                .adaptiveContentWidth(maxWidth = 860.dp)
                .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal)),
            header = { headerModifier, headerBackdrop ->
            ExpressiveHeader(
                modifier = headerModifier,
                backdrop = headerBackdrop,
                title = stringResource(R.string.settings_home_sections),
                subtitle = if (uiState.isLoaded) stringResource(
                    R.string.home_sections_visible,
                    visibleCount,
                    uiState.sections.size,
                ) else null,
                onBack = onBack,
                bottomContent = {
                    FlowRow(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 8.dp)
                            .padding(top = 2.dp, bottom = 2.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        TextButton(
                            onClick = { viewModel.showAll() },
                            enabled = uiState.isLoaded && visibleCount < uiState.sections.size,
                        ) {
                            Icon(AppIcons.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(stringResource(R.string.home_sections_show_all))
                        }
                        TextButton(
                            onClick = { viewModel.hideAll() },
                            enabled = uiState.isLoaded && visibleCount > 0,
                        ) {
                            Icon(AppIcons.VisibilityOff, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(stringResource(R.string.home_sections_hide_all))
                        }
                    }
                },
            )
            },
        ) { headerInset ->
        Column(Modifier.fillMaxSize().padding(top = headerInset)) {

            if (!uiState.isLoaded) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    ExpressiveLoadingIndicator()
                }
                return@Column
            }

            Spacer(Modifier.height(4.dp))

            val listState = rememberLazyListState()
            val haptics = LocalHapticFeedback.current
            var draggingIndex by remember { mutableIntStateOf(-1) }
            var dragOffsetY by remember { mutableFloatStateOf(0f) }

            LazyColumn(
                state = listState,
                contentPadding = PaddingValues(
                    start = 16.dp,
                    end = 16.dp,
                    top = 4.dp,
                    bottom = 32.dp + LocalMiniPlayerScrollClearance.current + safeDrawingBottomPadding(),
                ),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxSize().safeHorizontalContentPadding(),
            ) {
                item(key = "home_chip_strip_toggle") {
                    Card(
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.secondaryContainer,
                                modifier = Modifier.size(36.dp),
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = AppIcons.Dashboard,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onSecondaryContainer,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                            Spacer(Modifier.width(10.dp))
                            Column(Modifier.weight(1f)) {
                                Text(
                                    text = "Home chip strip",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = MaterialTheme.colorScheme.onSurface,
                                )
                                Text(
                                    text = "Show the All, Podcasts, Music and other chips under the Home header",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Spacer(Modifier.width(8.dp))
                            Switch(
                                checked = uiState.homeChipStripVisible,
                                onCheckedChange = { viewModel.setHomeChipStripVisible(it) },
                            )
                        }
                    }
                }
                itemsIndexed(uiState.sections, key = { _, item -> item.id }) { index, item ->
                    val isVisible = item.id !in uiState.hiddenSections
                    val isItemPinned = item.id in uiState.pinnedSections
                    val isDragging = draggingIndex == index

                    Card(
                        shape = RoundedCornerShape(20.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isItemPinned) {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                            } else if (isDragging) {
                                MaterialTheme.colorScheme.surfaceContainerHighest
                            } else {
                                MaterialTheme.colorScheme.surfaceContainerHigh
                            },
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .zIndex(if (isDragging) 10f else 1f)
                            .graphicsLayer {
                                translationY = if (isDragging) dragOffsetY else 0f
                            }
                            .animateItem(),
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            // Drag Handle (Queue Style Reorder Button)
                            Icon(
                                imageVector = AppIcons.DragHandle,
                                contentDescription = "Reorder",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = if (isDragging) 1f else 0.7f),
                                modifier = Modifier
                                    .padding(end = 8.dp)
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(
                                        if (isDragging) MaterialTheme.colorScheme.primary.copy(alpha = 0.18f)
                                        else MaterialTheme.colorScheme.surfaceContainerHighest.copy(alpha = 0.7f),
                                    )
                                    .padding(6.dp)
                                    .pointerInput(item.id) {
                                        detectDragGestures(
                                            onDragStart = {
                                                draggingIndex = index
                                                dragOffsetY = 0f
                                                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                            },
                                            onDragEnd = {
                                                draggingIndex = -1
                                                dragOffsetY = 0f
                                                viewModel.commitOrder()
                                            },
                                            onDragCancel = {
                                                draggingIndex = -1
                                                dragOffsetY = 0f
                                            },
                                            onDrag = { change, dragAmount ->
                                                change.consume()
                                                val source = draggingIndex
                                                if (source < 0) return@detectDragGestures
                                                dragOffsetY += dragAmount.y
                                                val layoutInfo = listState.layoutInfo
                                                val draggedInfo = layoutInfo.visibleItemsInfo
                                                    .firstOrNull { it.index == source }
                                                    ?: return@detectDragGestures
                                                val draggedCenter = draggedInfo.offset + draggedInfo.size / 2 + dragOffsetY.toInt()
                                                val target = layoutInfo.visibleItemsInfo.firstOrNull { info ->
                                                    info.index != source &&
                                                        info.index in uiState.sections.indices &&
                                                        draggedCenter in info.offset..(info.offset + info.size)
                                                }?.index
                                                if (target != null && target != source) {
                                                    viewModel.moveSectionLive(source, target)
                                                    val targetInfo = layoutInfo.visibleItemsInfo.firstOrNull { it.index == target }
                                                    if (targetInfo != null) {
                                                        dragOffsetY += (draggedInfo.offset - targetInfo.offset).toFloat()
                                                    }
                                                    draggingIndex = target
                                                    haptics.performHapticFeedback(HapticFeedbackType.SegmentFrequentTick)
                                                }
                                            }
                                        )
                                    },
                            )

                            // Section Icon
                            Surface(
                                shape = CircleShape,
                                color = if (item.isYouTube) {
                                    MaterialTheme.colorScheme.tertiaryContainer
                                } else {
                                    MaterialTheme.colorScheme.secondaryContainer
                                },
                                modifier = Modifier.size(36.dp),
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = item.icon(),
                                        contentDescription = null,
                                        tint = if (item.isYouTube) {
                                            MaterialTheme.colorScheme.onTertiaryContainer
                                        } else {
                                            MaterialTheme.colorScheme.onSecondaryContainer
                                        },
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }

                            Spacer(Modifier.width(10.dp))

                            // Title & Subtitle
                            Column(Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = item.titleRes?.let { stringResource(it) } ?: item.rawTitle.orEmpty(),
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (isItemPinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                                    )
                                    if (item.isYouTube) {
                                        Spacer(Modifier.width(6.dp))
                                        Surface(
                                            shape = RoundedCornerShape(6.dp),
                                            color = MaterialTheme.colorScheme.tertiary.copy(alpha = 0.16f),
                                            modifier = Modifier.padding(vertical = 1.dp),
                                        ) {
                                            Text(
                                                text = "YT",
                                                style = MaterialTheme.typography.labelSmall,
                                                fontWeight = FontWeight.Bold,
                                                color = MaterialTheme.colorScheme.tertiary,
                                                modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp),
                                            )
                                        }
                                    }
                                }
                                Text(
                                    text = item.subtitleRes?.let { stringResource(it) } ?: item.rawSubtitle.orEmpty(),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }

                            // Pin Button
                            IconButton(
                                onClick = {
                                    viewModel.togglePin(item.id)
                                },
                                modifier = Modifier.size(32.dp),
                            ) {
                                Icon(
                                    imageVector = if (isItemPinned) AppIcons.PushPin else AppIcons.PushPin,
                                    contentDescription = if (isItemPinned) "Unpin" else "Pin to top",
                                    tint = if (isItemPinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp).graphicsLayer { rotationZ = -32f },
                                )
                            }

                            Spacer(Modifier.width(4.dp))

                            // Visibility Switch
                            Switch(
                                checked = isVisible,
                                onCheckedChange = { checked ->
                                    viewModel.toggleVisibility(item.id, checked)
                                },
                            )
                        }
                    }
                }
            }
        }
        }
    }
}
