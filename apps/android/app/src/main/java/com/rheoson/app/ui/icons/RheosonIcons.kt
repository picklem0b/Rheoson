package com.rheoson.app.ui.icons

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.*
import androidx.compose.material.icons.rounded.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.rheoson.app.data.local.IconProvider
import com.rheoson.app.data.local.IconProviderRuntime
import io.github.crazyunicooorn.lucide.LucideIconDefinition
import io.github.crazyunicooorn.lucide.LucideIcons
import io.github.crazyunicooorn.lucide.all.*

/**
 * One icon used by the app. Both providers are built lazily, so a screen only
 * pays for the icons it actually draws. Reading [vector] reads the provider
 * snapshot state, so Compose scopes that draw icons update when the provider
 * changes. The Lucide vector is built directly from its definition here so
 * call sites can use it outside composition as well as inside it.
 */
internal class IconSlot(
    val name: String,
    material: () -> ImageVector,
    lucide: () -> LucideIconDefinition,
) {
    private val materialVector: ImageVector by lazy(LazyThreadSafetyMode.NONE) { material() }
    private val lucideVector: ImageVector by lazy(LazyThreadSafetyMode.NONE) {
        buildLucideVector(lucide())
    }

    val vector: ImageVector
        get() = when (IconProviderRuntime.current.value) {
            IconProvider.LUCIDE -> lucideVector
            IconProvider.MATERIAL -> materialVector
        }
}

private fun buildLucideVector(definition: LucideIconDefinition): ImageVector =
    ImageVector.Builder(
        name = "Lucide.${definition.name}",
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f,
    ).apply {
        definition.paths(this, 2f, Color.Black)
    }.build()

/**
 * App icon facade. Every Compose icon the Android app uses is listed once.
 * The icon swap setting changes [IconProviderRuntime.current]; it cannot
 * change this list or single icons.
 */
object AppIcons {
    private val accountCircleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "AccountCircle",
            material = { Icons.Rounded.AccountCircle },
            lucide = { LucideIcons.All.CircleUserRoundDefinition },
        )
    }
    val AccountCircle: ImageVector get() = accountCircleSlot.value.vector

    private val addSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Add",
            material = { Icons.Rounded.Add },
            lucide = { LucideIcons.All.PlusDefinition },
        )
    }
    val Add: ImageVector get() = addSlot.value.vector

    private val addCircleOutlineSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "AddCircleOutline",
            material = { Icons.Rounded.AddCircleOutline },
            lucide = { LucideIcons.All.CirclePlusDefinition },
        )
    }
    val AddCircleOutline: ImageVector get() = addCircleOutlineSlot.value.vector

    private val albumSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Album",
            material = { Icons.Rounded.Album },
            lucide = { LucideIcons.All.Disc3Definition },
        )
    }
    val Album: ImageVector get() = albumSlot.value.vector

    private val allInclusiveSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "AllInclusive",
            material = { Icons.Rounded.AllInclusive },
            lucide = { LucideIcons.All.InfinityDefinition },
        )
    }
    val AllInclusive: ImageVector get() = allInclusiveSlot.value.vector

    private val androidSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Android",
            material = { Icons.Rounded.Android },
            lucide = { LucideIcons.All.BotDefinition },
        )
    }
    val Android: ImageVector get() = androidSlot.value.vector

    private val appsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Apps",
            material = { Icons.Rounded.Apps },
            lucide = { LucideIcons.All.LayoutGridDefinition },
        )
    }
    val Apps: ImageVector get() = appsSlot.value.vector

    private val arrowBackSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ArrowBack",
            material = { Icons.AutoMirrored.Rounded.ArrowBack },
            lucide = { LucideIcons.All.ArrowLeftDefinition },
        )
    }
    val ArrowBack: ImageVector get() = arrowBackSlot.value.vector

    private val arrowDownwardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ArrowDownward",
            material = { Icons.Rounded.ArrowDownward },
            lucide = { LucideIcons.All.ArrowDownDefinition },
        )
    }
    val ArrowDownward: ImageVector get() = arrowDownwardSlot.value.vector

    private val arrowForwardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ArrowForward",
            material = { Icons.AutoMirrored.Rounded.ArrowForward },
            lucide = { LucideIcons.All.ArrowRightDefinition },
        )
    }
    val ArrowForward: ImageVector get() = arrowForwardSlot.value.vector

    private val arrowForwardIosSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ArrowForwardIos",
            material = { Icons.AutoMirrored.Rounded.ArrowForwardIos },
            lucide = { LucideIcons.All.ChevronRightDefinition },
        )
    }
    val ArrowForwardIos: ImageVector get() = arrowForwardIosSlot.value.vector

    private val arrowUpwardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ArrowUpward",
            material = { Icons.Rounded.ArrowUpward },
            lucide = { LucideIcons.All.ArrowUpDefinition },
        )
    }
    val ArrowUpward: ImageVector get() = arrowUpwardSlot.value.vector

    private val audiotrackSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Audiotrack",
            material = { Icons.Rounded.Audiotrack },
            lucide = { LucideIcons.All.Music2Definition },
        )
    }
    val Audiotrack: ImageVector get() = audiotrackSlot.value.vector

    private val autoAwesomeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "AutoAwesome",
            material = { Icons.Rounded.AutoAwesome },
            lucide = { LucideIcons.All.SparklesDefinition },
        )
    }
    val AutoAwesome: ImageVector get() = autoAwesomeSlot.value.vector

    private val backupSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Backup",
            material = { Icons.Rounded.Backup },
            lucide = { LucideIcons.All.CloudUploadDefinition },
        )
    }
    val Backup: ImageVector get() = backupSlot.value.vector

    private val barChartSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BarChart",
            material = { Icons.Rounded.BarChart },
            lucide = { LucideIcons.All.ChartColumnDefinition },
        )
    }
    val BarChart: ImageVector get() = barChartSlot.value.vector

    private val batterySaverSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BatterySaver",
            material = { Icons.Rounded.BatterySaver },
            lucide = { LucideIcons.All.BatteryChargingDefinition },
        )
    }
    val BatterySaver: ImageVector get() = batterySaverSlot.value.vector

    private val bedtimeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Bedtime",
            material = { Icons.Rounded.Bedtime },
            lucide = { LucideIcons.All.MoonDefinition },
        )
    }
    val Bedtime: ImageVector get() = bedtimeSlot.value.vector

    private val blockSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Block",
            material = { Icons.Rounded.Block },
            lucide = { LucideIcons.All.BanDefinition },
        )
    }
    val Block: ImageVector get() = blockSlot.value.vector

    private val boltSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Bolt",
            material = { Icons.Rounded.Bolt },
            lucide = { LucideIcons.All.ZapDefinition },
        )
    }
    val Bolt: ImageVector get() = boltSlot.value.vector

    private val bookmarkAddSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BookmarkAdd",
            material = { Icons.Rounded.BookmarkAdd },
            lucide = { LucideIcons.All.BookmarkPlusDefinition },
        )
    }
    val BookmarkAdd: ImageVector get() = bookmarkAddSlot.value.vector

    private val brightnessAutoSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BrightnessAuto",
            material = { Icons.Rounded.BrightnessAuto },
            lucide = { LucideIcons.All.SunMoonDefinition },
        )
    }
    val BrightnessAuto: ImageVector get() = brightnessAutoSlot.value.vector

    private val bubbleChartSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BubbleChart",
            material = { Icons.Rounded.BubbleChart },
            lucide = { LucideIcons.All.ChartScatterDefinition },
        )
    }
    val BubbleChart: ImageVector get() = bubbleChartSlot.value.vector

    private val bugReportSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "BugReport",
            material = { Icons.Rounded.BugReport },
            lucide = { LucideIcons.All.BugDefinition },
        )
    }
    val BugReport: ImageVector get() = bugReportSlot.value.vector

    private val calendarMonthSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CalendarMonth",
            material = { Icons.Rounded.CalendarMonth },
            lucide = { LucideIcons.All.CalendarDaysDefinition },
        )
    }
    val CalendarMonth: ImageVector get() = calendarMonthSlot.value.vector

    private val casinoSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Casino",
            material = { Icons.Rounded.Casino },
            lucide = { LucideIcons.All.DicesDefinition },
        )
    }
    val Casino: ImageVector get() = casinoSlot.value.vector

    private val castSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Cast",
            material = { Icons.Rounded.Cast },
            lucide = { LucideIcons.All.CastDefinition },
        )
    }
    val Cast: ImageVector get() = castSlot.value.vector

    private val categorySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Category",
            material = { Icons.Rounded.Category },
            lucide = { LucideIcons.All.ShapesDefinition },
        )
    }
    val Category: ImageVector get() = categorySlot.value.vector

    private val checkSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Check",
            material = { Icons.Rounded.Check },
            lucide = { LucideIcons.All.CheckDefinition },
        )
    }
    val Check: ImageVector get() = checkSlot.value.vector

    private val checkCircleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CheckCircle",
            material = { Icons.Rounded.CheckCircle },
            lucide = { LucideIcons.All.CircleCheckDefinition },
        )
    }
    val CheckCircle: ImageVector get() = checkCircleSlot.value.vector

    private val checklistSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Checklist",
            material = { Icons.Rounded.Checklist },
            lucide = { LucideIcons.All.ListChecksDefinition },
        )
    }
    val Checklist: ImageVector get() = checklistSlot.value.vector

    private val chevronRightSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ChevronRight",
            material = { Icons.Rounded.ChevronRight },
            lucide = { LucideIcons.All.ChevronRightDefinition },
        )
    }
    val ChevronRight: ImageVector get() = chevronRightSlot.value.vector

    private val clearSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Clear",
            material = { Icons.Rounded.Clear },
            lucide = { LucideIcons.All.XDefinition },
        )
    }
    val Clear: ImageVector get() = clearSlot.value.vector

    private val closeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Close",
            material = { Icons.Rounded.Close },
            lucide = { LucideIcons.All.XDefinition },
        )
    }
    val Close: ImageVector get() = closeSlot.value.vector

    private val cloudSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Cloud",
            material = { Icons.Rounded.Cloud },
            lucide = { LucideIcons.All.CloudDefinition },
        )
    }
    val Cloud: ImageVector get() = cloudSlot.value.vector

    private val cloudDownloadSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CloudDownload",
            material = { Icons.Rounded.CloudDownload },
            lucide = { LucideIcons.All.CloudDownloadDefinition },
        )
    }
    val CloudDownload: ImageVector get() = cloudDownloadSlot.value.vector

    private val cloudOffSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CloudOff",
            material = { Icons.Rounded.CloudOff },
            lucide = { LucideIcons.All.CloudOffDefinition },
        )
    }
    val CloudOff: ImageVector get() = cloudOffSlot.value.vector

    private val cloudSyncSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CloudSync",
            material = { Icons.Rounded.CloudSync },
            lucide = { LucideIcons.All.RefreshCwDefinition },
        )
    }
    val CloudSync: ImageVector get() = cloudSyncSlot.value.vector

    private val cloudUploadSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CloudUpload",
            material = { Icons.Rounded.CloudUpload },
            lucide = { LucideIcons.All.CloudUploadDefinition },
        )
    }
    val CloudUpload: ImageVector get() = cloudUploadSlot.value.vector

    private val codeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Code",
            material = { Icons.Rounded.Code },
            lucide = { LucideIcons.All.CodeDefinition },
        )
    }
    val Code: ImageVector get() = codeSlot.value.vector

    private val coffeeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Coffee",
            material = { Icons.Rounded.Coffee },
            lucide = { LucideIcons.All.CoffeeDefinition },
        )
    }
    val Coffee: ImageVector get() = coffeeSlot.value.vector

    private val colorLensSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ColorLens",
            material = { Icons.Rounded.ColorLens },
            lucide = { LucideIcons.All.PaintbrushDefinition },
        )
    }
    val ColorLens: ImageVector get() = colorLensSlot.value.vector

    private val colorizeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Colorize",
            material = { Icons.Rounded.Colorize },
            lucide = { LucideIcons.All.PipetteDefinition },
        )
    }
    val Colorize: ImageVector get() = colorizeSlot.value.vector

    private val computerSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Computer",
            material = { Icons.Rounded.Computer },
            lucide = { LucideIcons.All.MonitorDefinition },
        )
    }
    val Computer: ImageVector get() = computerSlot.value.vector

    private val contentCopySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ContentCopy",
            material = { Icons.Rounded.ContentCopy },
            lucide = { LucideIcons.All.CopyDefinition },
        )
    }
    val ContentCopy: ImageVector get() = contentCopySlot.value.vector

    private val contentPasteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ContentPaste",
            material = { Icons.Rounded.ContentPaste },
            lucide = { LucideIcons.All.ClipboardPasteDefinition },
        )
    }
    val ContentPaste: ImageVector get() = contentPasteSlot.value.vector

    private val contrastSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Contrast",
            material = { Icons.Rounded.Contrast },
            lucide = { LucideIcons.All.ContrastDefinition },
        )
    }
    val Contrast: ImageVector get() = contrastSlot.value.vector

    private val createNewFolderSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "CreateNewFolder",
            material = { Icons.Rounded.CreateNewFolder },
            lucide = { LucideIcons.All.FolderPlusDefinition },
        )
    }
    val CreateNewFolder: ImageVector get() = createNewFolderSlot.value.vector

    private val darkModeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DarkMode",
            material = { Icons.Rounded.DarkMode },
            lucide = { LucideIcons.All.MoonDefinition },
        )
    }
    val DarkMode: ImageVector get() = darkModeSlot.value.vector

    private val dashboardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Dashboard",
            material = { Icons.Rounded.Dashboard },
            lucide = { LucideIcons.All.LayoutDashboardDefinition },
        )
    }
    val Dashboard: ImageVector get() = dashboardSlot.value.vector

    private val dateRangeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DateRange",
            material = { Icons.Rounded.DateRange },
            lucide = { LucideIcons.All.CalendarDefinition },
        )
    }
    val DateRange: ImageVector get() = dateRangeSlot.value.vector

    private val deleteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Delete",
            material = { Icons.Rounded.Delete },
            lucide = { LucideIcons.All.TrashDefinition },
        )
    }
    val Delete: ImageVector get() = deleteSlot.value.vector

    private val deleteOutlineSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DeleteOutline",
            material = { Icons.Rounded.DeleteOutline },
            lucide = { LucideIcons.All.TrashDefinition },
        )
    }
    val DeleteOutline: ImageVector get() = deleteOutlineSlot.value.vector

    private val deleteSweepSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DeleteSweep",
            material = { Icons.Rounded.DeleteSweep },
            lucide = { LucideIcons.All.EraserDefinition },
        )
    }
    val DeleteSweep: ImageVector get() = deleteSweepSlot.value.vector

    private val descriptionSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Description",
            material = { Icons.Rounded.Description },
            lucide = { LucideIcons.All.FileTextDefinition },
        )
    }
    val Description: ImageVector get() = descriptionSlot.value.vector

    private val devicesSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Devices",
            material = { Icons.Rounded.Devices },
            lucide = { LucideIcons.All.MonitorSmartphoneDefinition },
        )
    }
    val Devices: ImageVector get() = devicesSlot.value.vector

    private val dnsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Dns",
            material = { Icons.Rounded.Dns },
            lucide = { LucideIcons.All.ServerDefinition },
        )
    }
    val Dns: ImageVector get() = dnsSlot.value.vector

    private val downloadSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Download",
            material = { Icons.Rounded.Download },
            lucide = { LucideIcons.All.DownloadDefinition },
        )
    }
    val Download: ImageVector get() = downloadSlot.value.vector

    private val downloadDoneSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DownloadDone",
            material = { Icons.Rounded.DownloadDone },
            lucide = { LucideIcons.All.DownloadDefinition },
        )
    }
    val DownloadDone: ImageVector get() = downloadDoneSlot.value.vector

    private val downloadingSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Downloading",
            material = { Icons.Rounded.Downloading },
            lucide = { LucideIcons.All.LoaderCircleDefinition },
        )
    }
    val Downloading: ImageVector get() = downloadingSlot.value.vector

    private val dragHandleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "DragHandle",
            material = { Icons.Rounded.DragHandle },
            lucide = { LucideIcons.All.GripHorizontalDefinition },
        )
    }
    val DragHandle: ImageVector get() = dragHandleSlot.value.vector

    private val editSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Edit",
            material = { Icons.Rounded.Edit },
            lucide = { LucideIcons.All.PencilDefinition },
        )
    }
    val Edit: ImageVector get() = editSlot.value.vector

    private val errorOutlineSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ErrorOutline",
            material = { Icons.Rounded.ErrorOutline },
            lucide = { LucideIcons.All.CircleAlertDefinition },
        )
    }
    val ErrorOutline: ImageVector get() = errorOutlineSlot.value.vector

    private val expandLessSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ExpandLess",
            material = { Icons.Rounded.ExpandLess },
            lucide = { LucideIcons.All.ChevronUpDefinition },
        )
    }
    val ExpandLess: ImageVector get() = expandLessSlot.value.vector

    private val expandMoreSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ExpandMore",
            material = { Icons.Rounded.ExpandMore },
            lucide = { LucideIcons.All.ChevronDownDefinition },
        )
    }
    val ExpandMore: ImageVector get() = expandMoreSlot.value.vector

    private val exploreSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Explore",
            material = { Icons.Rounded.Explore },
            lucide = { LucideIcons.All.CompassDefinition },
        )
    }
    val Explore: ImageVector get() = exploreSlot.value.vector

    private val extensionSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Extension",
            material = { Icons.Rounded.Extension },
            lucide = { LucideIcons.All.PuzzleDefinition },
        )
    }
    val Extension: ImageVector get() = extensionSlot.value.vector

    private val fastForwardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FastForward",
            material = { Icons.Rounded.FastForward },
            lucide = { LucideIcons.All.FastForwardDefinition },
        )
    }
    val FastForward: ImageVector get() = fastForwardSlot.value.vector

    private val fastRewindSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FastRewind",
            material = { Icons.Rounded.FastRewind },
            lucide = { LucideIcons.All.RewindDefinition },
        )
    }
    val FastRewind: ImageVector get() = fastRewindSlot.value.vector

    private val favoriteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Favorite",
            material = { Icons.Rounded.Favorite },
            lucide = { LucideIcons.All.HeartDefinition },
        )
    }
    val Favorite: ImageVector get() = favoriteSlot.value.vector

    private val favoriteBorderSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FavoriteBorder",
            material = { Icons.Rounded.FavoriteBorder },
            lucide = { LucideIcons.All.HeartDefinition },
        )
    }
    val FavoriteBorder: ImageVector get() = favoriteBorderSlot.value.vector

    private val fileDownloadSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FileDownload",
            material = { Icons.Rounded.FileDownload },
            lucide = { LucideIcons.All.FileDownDefinition },
        )
    }
    val FileDownload: ImageVector get() = fileDownloadSlot.value.vector

    private val filterTiltShiftSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FilterTiltShift",
            material = { Icons.Rounded.FilterTiltShift },
            lucide = { LucideIcons.All.SlidersHorizontalDefinition },
        )
    }
    val FilterTiltShift: ImageVector get() = filterTiltShiftSlot.value.vector

    private val folderSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Folder",
            material = { Icons.Rounded.Folder },
            lucide = { LucideIcons.All.FolderDefinition },
        )
    }
    val Folder: ImageVector get() = folderSlot.value.vector

    private val folderOpenSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FolderOpen",
            material = { Icons.Rounded.FolderOpen },
            lucide = { LucideIcons.All.FolderOpenDefinition },
        )
    }
    val FolderOpen: ImageVector get() = folderOpenSlot.value.vector

    private val formatListBulletedSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FormatListBulleted",
            material = { Icons.Rounded.FormatListBulleted },
            lucide = { LucideIcons.All.ListDefinition },
        )
    }
    val FormatListBulleted: ImageVector get() = formatListBulletedSlot.value.vector

    private val formatQuoteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FormatQuote",
            material = { Icons.Rounded.FormatQuote },
            lucide = { LucideIcons.All.QuoteDefinition },
        )
    }
    val FormatQuote: ImageVector get() = formatQuoteSlot.value.vector

    private val formatSizeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FormatSize",
            material = { Icons.Rounded.FormatSize },
            lucide = { LucideIcons.All.CaseSensitiveDefinition },
        )
    }
    val FormatSize: ImageVector get() = formatSizeSlot.value.vector

    private val forward10Slot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Forward10",
            material = { Icons.Rounded.Forward10 },
            lucide = { LucideIcons.All.RotateCwDefinition },
        )
    }
    val Forward10: ImageVector get() = forward10Slot.value.vector

    private val fullscreenSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Fullscreen",
            material = { Icons.Rounded.Fullscreen },
            lucide = { LucideIcons.All.MaximizeDefinition },
        )
    }
    val Fullscreen: ImageVector get() = fullscreenSlot.value.vector

    private val fullscreenExitSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "FullscreenExit",
            material = { Icons.Rounded.FullscreenExit },
            lucide = { LucideIcons.All.MinimizeDefinition },
        )
    }
    val FullscreenExit: ImageVector get() = fullscreenExitSlot.value.vector

    private val graphicEqSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "GraphicEq",
            material = { Icons.Rounded.GraphicEq },
            lucide = { LucideIcons.All.AudioLinesDefinition },
        )
    }
    val GraphicEq: ImageVector get() = graphicEqSlot.value.vector

    private val groupSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Group",
            material = { Icons.Rounded.Group },
            lucide = { LucideIcons.All.UsersDefinition },
        )
    }
    val Group: ImageVector get() = groupSlot.value.vector

    private val headphonesSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Headphones",
            material = { Icons.Rounded.Headphones },
            lucide = { LucideIcons.All.HeadphonesDefinition },
        )
    }
    val Headphones: ImageVector get() = headphonesSlot.value.vector

    private val headsetSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Headset",
            material = { Icons.Rounded.Headset },
            lucide = { LucideIcons.All.HeadsetDefinition },
        )
    }
    val Headset: ImageVector get() = headsetSlot.value.vector

    private val highQualitySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "HighQuality",
            material = { Icons.Rounded.HighQuality },
            lucide = { LucideIcons.All.ShieldCheckDefinition },
        )
    }
    val HighQuality: ImageVector get() = highQualitySlot.value.vector

    private val historySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "History",
            material = { Icons.Rounded.History },
            lucide = { LucideIcons.All.RotateCcwClockDefinition },
        )
    }
    val History: ImageVector get() = historySlot.value.vector

    private val homeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Home",
            material = { Icons.Rounded.Home },
            lucide = { LucideIcons.All.HouseDefinition },
        )
    }
    val Home: ImageVector get() = homeSlot.value.vector

    private val hubSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Hub",
            material = { Icons.Rounded.Hub },
            lucide = { LucideIcons.All.NetworkDefinition },
        )
    }
    val Hub: ImageVector get() = hubSlot.value.vector

    private val imageSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Image",
            material = { Icons.Rounded.Image },
            lucide = { LucideIcons.All.ImageDefinition },
        )
    }
    val Image: ImageVector get() = imageSlot.value.vector

    private val infoSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Info",
            material = { Icons.Rounded.Info },
            lucide = { LucideIcons.All.InfoDefinition },
        )
    }
    val Info: ImageVector get() = infoSlot.value.vector

    private val inputSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Input",
            material = { Icons.Rounded.Input },
            lucide = { LucideIcons.All.ImportDefinition },
        )
    }
    val Input: ImageVector get() = inputSlot.value.vector

    private val iosShareSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "IosShare",
            material = { Icons.Rounded.IosShare },
            lucide = { LucideIcons.All.ShareDefinition },
        )
    }
    val IosShare: ImageVector get() = iosShareSlot.value.vector

    private val keySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Key",
            material = { Icons.Rounded.Key },
            lucide = { LucideIcons.All.KeyRoundDefinition },
        )
    }
    val Key: ImageVector get() = keySlot.value.vector

    private val keyboardArrowDownSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "KeyboardArrowDown",
            material = { Icons.Rounded.KeyboardArrowDown },
            lucide = { LucideIcons.All.ChevronDownDefinition },
        )
    }
    val KeyboardArrowDown: ImageVector get() = keyboardArrowDownSlot.value.vector

    private val keyboardArrowUpSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "KeyboardArrowUp",
            material = { Icons.Rounded.KeyboardArrowUp },
            lucide = { LucideIcons.All.ChevronUpDefinition },
        )
    }
    val KeyboardArrowUp: ImageVector get() = keyboardArrowUpSlot.value.vector

    private val languageSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Language",
            material = { Icons.Rounded.Language },
            lucide = { LucideIcons.All.LanguagesDefinition },
        )
    }
    val Language: ImageVector get() = languageSlot.value.vector

    private val leaderboardSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Leaderboard",
            material = { Icons.Rounded.Leaderboard },
            lucide = { LucideIcons.All.TrophyDefinition },
        )
    }
    val Leaderboard: ImageVector get() = leaderboardSlot.value.vector

    private val libraryMusicSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "LibraryMusic",
            material = { Icons.Rounded.LibraryMusic },
            lucide = { LucideIcons.All.LibraryBigDefinition },
        )
    }
    val LibraryMusic: ImageVector get() = libraryMusicSlot.value.vector

    private val lightModeSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "LightMode",
            material = { Icons.Rounded.LightMode },
            lucide = { LucideIcons.All.SunDefinition },
        )
    }
    val LightMode: ImageVector get() = lightModeSlot.value.vector

    private val linearScaleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "LinearScale",
            material = { Icons.Rounded.LinearScale },
            lucide = { LucideIcons.All.RulerDefinition },
        )
    }
    val LinearScale: ImageVector get() = linearScaleSlot.value.vector

    private val linkSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Link",
            material = { Icons.Rounded.Link },
            lucide = { LucideIcons.All.LinkDefinition },
        )
    }
    val Link: ImageVector get() = linkSlot.value.vector

    private val lockSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Lock",
            material = { Icons.Rounded.Lock },
            lucide = { LucideIcons.All.LockDefinition },
        )
    }
    val Lock: ImageVector get() = lockSlot.value.vector

    private val lockOpenSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "LockOpen",
            material = { Icons.Rounded.LockOpen },
            lucide = { LucideIcons.All.LockOpenDefinition },
        )
    }
    val LockOpen: ImageVector get() = lockOpenSlot.value.vector

    private val logoutSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Logout",
            material = { Icons.Rounded.Logout },
            lucide = { LucideIcons.All.LogOutDefinition },
        )
    }
    val Logout: ImageVector get() = logoutSlot.value.vector

    private val lyricsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Lyrics",
            material = { Icons.Rounded.Lyrics },
            lucide = { LucideIcons.All.MicVocalDefinition },
        )
    }
    val Lyrics: ImageVector get() = lyricsSlot.value.vector

    private val micSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Mic",
            material = { Icons.Rounded.Mic },
            lucide = { LucideIcons.All.MicDefinition },
        )
    }
    val Mic: ImageVector get() = micSlot.value.vector

    private val moreVertSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "MoreVert",
            material = { Icons.Rounded.MoreVert },
            lucide = { LucideIcons.All.EllipsisVerticalDefinition },
        )
    }
    val MoreVert: ImageVector get() = moreVertSlot.value.vector

    private val musicNoteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "MusicNote",
            material = { Icons.Rounded.MusicNote },
            lucide = { LucideIcons.All.MusicDefinition },
        )
    }
    val MusicNote: ImageVector get() = musicNoteSlot.value.vector

    private val musicOffSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "MusicOff",
            material = { Icons.Rounded.MusicOff },
            lucide = { LucideIcons.All.Music2Definition },
        )
    }
    val MusicOff: ImageVector get() = musicOffSlot.value.vector

    private val myLocationSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "MyLocation",
            material = { Icons.Rounded.MyLocation },
            lucide = { LucideIcons.All.LocateFixedDefinition },
        )
    }
    val MyLocation: ImageVector get() = myLocationSlot.value.vector

    private val newReleasesSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "NewReleases",
            material = { Icons.Rounded.NewReleases },
            lucide = { LucideIcons.All.BadgePlusDefinition },
        )
    }
    val NewReleases: ImageVector get() = newReleasesSlot.value.vector

    private val notificationsActiveSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "NotificationsActive",
            material = { Icons.Rounded.NotificationsActive },
            lucide = { LucideIcons.All.BellRingDefinition },
        )
    }
    val NotificationsActive: ImageVector get() = notificationsActiveSlot.value.vector

    private val openInNewSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "OpenInNew",
            material = { Icons.AutoMirrored.Rounded.OpenInNew },
            lucide = { LucideIcons.All.ExternalLinkDefinition },
        )
    }
    val OpenInNew: ImageVector get() = openInNewSlot.value.vector

    private val paletteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Palette",
            material = { Icons.Rounded.Palette },
            lucide = { LucideIcons.All.PaletteDefinition },
        )
    }
    val Palette: ImageVector get() = paletteSlot.value.vector

    private val pauseSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Pause",
            material = { Icons.Rounded.Pause },
            lucide = { LucideIcons.All.PauseDefinition },
        )
    }
    val Pause: ImageVector get() = pauseSlot.value.vector

    private val paymentsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Payments",
            material = { Icons.Rounded.Payments },
            lucide = { LucideIcons.All.CreditCardDefinition },
        )
    }
    val Payments: ImageVector get() = paymentsSlot.value.vector

    private val peopleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "People",
            material = { Icons.Rounded.People },
            lucide = { LucideIcons.All.UsersRoundDefinition },
        )
    }
    val People: ImageVector get() = peopleSlot.value.vector

    private val personSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Person",
            material = { Icons.Rounded.Person },
            lucide = { LucideIcons.All.UserDefinition },
        )
    }
    val Person: ImageVector get() = personSlot.value.vector

    private val personOutlineSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PersonOutline",
            material = { Icons.Rounded.PersonOutline },
            lucide = { LucideIcons.All.UserRoundDefinition },
        )
    }
    val PersonOutline: ImageVector get() = personOutlineSlot.value.vector

    private val photoLibrarySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PhotoLibrary",
            material = { Icons.Rounded.PhotoLibrary },
            lucide = { LucideIcons.All.ImagesDefinition },
        )
    }
    val PhotoLibrary: ImageVector get() = photoLibrarySlot.value.vector

    private val playArrowSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PlayArrow",
            material = { Icons.Rounded.PlayArrow },
            lucide = { LucideIcons.All.PlayDefinition },
        )
    }
    val PlayArrow: ImageVector get() = playArrowSlot.value.vector

    private val playCircleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PlayCircle",
            material = { Icons.Rounded.PlayCircle },
            lucide = { LucideIcons.All.CirclePlayDefinition },
        )
    }
    val PlayCircle: ImageVector get() = playCircleSlot.value.vector

    private val playlistAddSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PlaylistAdd",
            material = { Icons.Rounded.PlaylistAdd },
            lucide = { LucideIcons.All.ListPlusDefinition },
        )
    }
    val PlaylistAdd: ImageVector get() = playlistAddSlot.value.vector

    private val pushPinSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "PushPin",
            material = { Icons.Rounded.PushPin },
            lucide = { LucideIcons.All.PinDefinition },
        )
    }
    val PushPin: ImageVector get() = pushPinSlot.value.vector

    private val queueMusicSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "QueueMusic",
            material = { Icons.AutoMirrored.Rounded.QueueMusic },
            lucide = { LucideIcons.All.ListMusicDefinition },
        )
    }
    val QueueMusic: ImageVector get() = queueMusicSlot.value.vector

    private val queuePlayNextSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "QueuePlayNext",
            material = { Icons.Rounded.QueuePlayNext },
            lucide = { LucideIcons.All.ListVideoDefinition },
        )
    }
    val QueuePlayNext: ImageVector get() = queuePlayNextSlot.value.vector

    private val radioSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Radio",
            material = { Icons.Rounded.Radio },
            lucide = { LucideIcons.All.RadioDefinition },
        )
    }
    val Radio: ImageVector get() = radioSlot.value.vector

    private val refreshSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Refresh",
            material = { Icons.Rounded.Refresh },
            lucide = { LucideIcons.All.RefreshCwDefinition },
        )
    }
    val Refresh: ImageVector get() = refreshSlot.value.vector

    private val repeatSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Repeat",
            material = { Icons.Rounded.Repeat },
            lucide = { LucideIcons.All.RepeatDefinition },
        )
    }
    val Repeat: ImageVector get() = repeatSlot.value.vector

    private val repeatOneSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "RepeatOne",
            material = { Icons.Rounded.RepeatOne },
            lucide = { LucideIcons.All.Repeat1Definition },
        )
    }
    val RepeatOne: ImageVector get() = repeatOneSlot.value.vector

    private val replaySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Replay",
            material = { Icons.Rounded.Replay },
            lucide = { LucideIcons.All.RotateCcwDefinition },
        )
    }
    val Replay: ImageVector get() = replaySlot.value.vector

    private val replay10Slot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Replay10",
            material = { Icons.Rounded.Replay10 },
            lucide = { LucideIcons.All.RotateCcwDefinition },
        )
    }
    val Replay10: ImageVector get() = replay10Slot.value.vector

    private val replySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Reply",
            material = { Icons.AutoMirrored.Rounded.Reply },
            lucide = { LucideIcons.All.ReplyDefinition },
        )
    }
    val Reply: ImageVector get() = replySlot.value.vector

    private val restartAltSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "RestartAlt",
            material = { Icons.Rounded.RestartAlt },
            lucide = { LucideIcons.All.RotateCcwDefinition },
        )
    }
    val RestartAlt: ImageVector get() = restartAltSlot.value.vector

    private val saveSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Save",
            material = { Icons.Rounded.Save },
            lucide = { LucideIcons.All.SaveDefinition },
        )
    }
    val Save: ImageVector get() = saveSlot.value.vector

    private val scheduleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Schedule",
            material = { Icons.Rounded.Schedule },
            lucide = { LucideIcons.All.ClockDefinition },
        )
    }
    val Schedule: ImageVector get() = scheduleSlot.value.vector

    private val searchSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Search",
            material = { Icons.Rounded.Search },
            lucide = { LucideIcons.All.SearchDefinition },
        )
    }
    val Search: ImageVector get() = searchSlot.value.vector

    private val searchOffSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SearchOff",
            material = { Icons.Rounded.SearchOff },
            lucide = { LucideIcons.All.SearchXDefinition },
        )
    }
    val SearchOff: ImageVector get() = searchOffSlot.value.vector

    private val sellSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Sell",
            material = { Icons.Rounded.Sell },
            lucide = { LucideIcons.All.TagDefinition },
        )
    }
    val Sell: ImageVector get() = sellSlot.value.vector

    private val sendSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Send",
            material = { Icons.Rounded.Send },
            lucide = { LucideIcons.All.SendDefinition },
        )
    }
    val Send: ImageVector get() = sendSlot.value.vector

    private val settingsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Settings",
            material = { Icons.Rounded.Settings },
            lucide = { LucideIcons.All.SettingsDefinition },
        )
    }
    val Settings: ImageVector get() = settingsSlot.value.vector

    private val shareSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Share",
            material = { Icons.Rounded.Share },
            lucide = { LucideIcons.All.Share2Definition },
        )
    }
    val Share: ImageVector get() = shareSlot.value.vector

    private val shuffleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Shuffle",
            material = { Icons.Rounded.Shuffle },
            lucide = { LucideIcons.All.ShuffleDefinition },
        )
    }
    val Shuffle: ImageVector get() = shuffleSlot.value.vector

    private val signalCellularAltSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SignalCellularAlt",
            material = { Icons.Rounded.SignalCellularAlt },
            lucide = { LucideIcons.All.SignalDefinition },
        )
    }
    val SignalCellularAlt: ImageVector get() = signalCellularAltSlot.value.vector

    private val skipNextSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SkipNext",
            material = { Icons.Rounded.SkipNext },
            lucide = { LucideIcons.All.SkipForwardDefinition },
        )
    }
    val SkipNext: ImageVector get() = skipNextSlot.value.vector

    private val skipPreviousSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SkipPrevious",
            material = { Icons.Rounded.SkipPrevious },
            lucide = { LucideIcons.All.SkipBackDefinition },
        )
    }
    val SkipPrevious: ImageVector get() = skipPreviousSlot.value.vector

    private val smartDisplaySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SmartDisplay",
            material = { Icons.Rounded.SmartDisplay },
            lucide = { LucideIcons.All.MonitorPlayDefinition },
        )
    }
    val SmartDisplay: ImageVector get() = smartDisplaySlot.value.vector

    private val sortSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Sort",
            material = { Icons.AutoMirrored.Rounded.Sort },
            lucide = { LucideIcons.All.ArrowUpDownDefinition },
        )
    }
    val Sort: ImageVector get() = sortSlot.value.vector

    private val speakerPhoneSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SpeakerPhone",
            material = { Icons.Rounded.SpeakerPhone },
            lucide = { LucideIcons.All.Volume2Definition },
        )
    }
    val SpeakerPhone: ImageVector get() = speakerPhoneSlot.value.vector

    private val starSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Star",
            material = { Icons.Rounded.Star },
            lucide = { LucideIcons.All.StarDefinition },
        )
    }
    val Star: ImageVector get() = starSlot.value.vector

    private val starOutlineSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "StarOutline",
            material = { Icons.Rounded.StarOutline },
            lucide = { LucideIcons.All.StarDefinition },
        )
    }
    val StarOutline: ImageVector get() = starOutlineSlot.value.vector

    private val stayCurrentPortraitSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "StayCurrentPortrait",
            material = { Icons.Rounded.StayCurrentPortrait },
            lucide = { LucideIcons.All.SmartphoneDefinition },
        )
    }
    val StayCurrentPortrait: ImageVector get() = stayCurrentPortraitSlot.value.vector

    private val stopCircleSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "StopCircle",
            material = { Icons.Rounded.StopCircle },
            lucide = { LucideIcons.All.CircleStopDefinition },
        )
    }
    val StopCircle: ImageVector get() = stopCircleSlot.value.vector

    private val subscriptionsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Subscriptions",
            material = { Icons.Rounded.Subscriptions },
            lucide = { LucideIcons.All.ClapperboardDefinition },
        )
    }
    val Subscriptions: ImageVector get() = subscriptionsSlot.value.vector

    private val subtitlesSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Subtitles",
            material = { Icons.Rounded.Subtitles },
            lucide = { LucideIcons.All.CaptionsDefinition },
        )
    }
    val Subtitles: ImageVector get() = subtitlesSlot.value.vector

    private val surroundSoundSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SurroundSound",
            material = { Icons.Rounded.SurroundSound },
            lucide = { LucideIcons.All.SpeakerDefinition },
        )
    }
    val SurroundSound: ImageVector get() = surroundSoundSlot.value.vector

    private val swapHorizSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SwapHoriz",
            material = { Icons.Rounded.SwapHoriz },
            lucide = { LucideIcons.All.ArrowLeftRightDefinition },
        )
    }
    val SwapHoriz: ImageVector get() = swapHorizSlot.value.vector

    private val swapVertSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SwapVert",
            material = { Icons.Rounded.SwapVert },
            lucide = { LucideIcons.All.ArrowUpDownDefinition },
        )
    }
    val SwapVert: ImageVector get() = swapVertSlot.value.vector

    private val switchAccountSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SwitchAccount",
            material = { Icons.Rounded.SwitchAccount },
            lucide = { LucideIcons.All.UsersRoundDefinition },
        )
    }
    val SwitchAccount: ImageVector get() = switchAccountSlot.value.vector

    private val syncSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Sync",
            material = { Icons.Rounded.Sync },
            lucide = { LucideIcons.All.RefreshCwDefinition },
        )
    }
    val Sync: ImageVector get() = syncSlot.value.vector

    private val syncDisabledSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SyncDisabled",
            material = { Icons.Rounded.SyncDisabled },
            lucide = { LucideIcons.All.RefreshCwOffDefinition },
        )
    }
    val SyncDisabled: ImageVector get() = syncDisabledSlot.value.vector

    private val systemUpdateSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "SystemUpdate",
            material = { Icons.Rounded.SystemUpdate },
            lucide = { LucideIcons.All.CircleArrowUpDefinition },
        )
    }
    val SystemUpdate: ImageVector get() = systemUpdateSlot.value.vector

    private val textFieldsSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "TextFields",
            material = { Icons.Rounded.TextFields },
            lucide = { LucideIcons.All.TypeDefinition },
        )
    }
    val TextFields: ImageVector get() = textFieldsSlot.value.vector

    private val thumbDownSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ThumbDown",
            material = { Icons.Rounded.ThumbDown },
            lucide = { LucideIcons.All.ThumbsDownDefinition },
        )
    }
    val ThumbDown: ImageVector get() = thumbDownSlot.value.vector

    private val thumbUpSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "ThumbUp",
            material = { Icons.Rounded.ThumbUp },
            lucide = { LucideIcons.All.ThumbsUpDefinition },
        )
    }
    val ThumbUp: ImageVector get() = thumbUpSlot.value.vector

    private val timerSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Timer",
            material = { Icons.Rounded.Timer },
            lucide = { LucideIcons.All.TimerDefinition },
        )
    }
    val Timer: ImageVector get() = timerSlot.value.vector

    private val translateSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Translate",
            material = { Icons.Rounded.Translate },
            lucide = { LucideIcons.All.LanguagesDefinition },
        )
    }
    val Translate: ImageVector get() = translateSlot.value.vector

    private val trendingUpSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "TrendingUp",
            material = { Icons.Rounded.TrendingUp },
            lucide = { LucideIcons.All.TrendingUpDefinition },
        )
    }
    val TrendingUp: ImageVector get() = trendingUpSlot.value.vector

    private val tuneSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Tune",
            material = { Icons.Rounded.Tune },
            lucide = { LucideIcons.All.SlidersHorizontalDefinition },
        )
    }
    val Tune: ImageVector get() = tuneSlot.value.vector

    private val usbSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Usb",
            material = { Icons.Rounded.Usb },
            lucide = { LucideIcons.All.UsbDefinition },
        )
    }
    val Usb: ImageVector get() = usbSlot.value.vector

    private val verifiedSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Verified",
            material = { Icons.Rounded.Verified },
            lucide = { LucideIcons.All.BadgeCheckDefinition },
        )
    }
    val Verified: ImageVector get() = verifiedSlot.value.vector

    private val verticalAlignBottomSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VerticalAlignBottom",
            material = { Icons.Rounded.VerticalAlignBottom },
            lucide = { LucideIcons.All.ArrowDownToLineDefinition },
        )
    }
    val VerticalAlignBottom: ImageVector get() = verticalAlignBottomSlot.value.vector

    private val vibrationSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Vibration",
            material = { Icons.Rounded.Vibration },
            lucide = { LucideIcons.All.VibrateDefinition },
        )
    }
    val Vibration: ImageVector get() = vibrationSlot.value.vector

    private val videoLibrarySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VideoLibrary",
            material = { Icons.Rounded.VideoLibrary },
            lucide = { LucideIcons.All.VideoDefinition },
        )
    }
    val VideoLibrary: ImageVector get() = videoLibrarySlot.value.vector

    private val visibilitySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Visibility",
            material = { Icons.Rounded.Visibility },
            lucide = { LucideIcons.All.EyeDefinition },
        )
    }
    val Visibility: ImageVector get() = visibilitySlot.value.vector

    private val visibilityOffSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VisibilityOff",
            material = { Icons.Rounded.VisibilityOff },
            lucide = { LucideIcons.All.EyeOffDefinition },
        )
    }
    val VisibilityOff: ImageVector get() = visibilityOffSlot.value.vector

    private val volumeDownSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VolumeDown",
            material = { Icons.Rounded.VolumeDown },
            lucide = { LucideIcons.All.Volume1Definition },
        )
    }
    val VolumeDown: ImageVector get() = volumeDownSlot.value.vector

    private val volumeMuteSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VolumeMute",
            material = { Icons.Rounded.VolumeMute },
            lucide = { LucideIcons.All.VolumeXDefinition },
        )
    }
    val VolumeMute: ImageVector get() = volumeMuteSlot.value.vector

    private val volumeOffSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VolumeOff",
            material = { Icons.AutoMirrored.Rounded.VolumeOff },
            lucide = { LucideIcons.All.VolumeXDefinition },
        )
    }
    val VolumeOff: ImageVector get() = volumeOffSlot.value.vector

    private val volumeUpSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "VolumeUp",
            material = { Icons.Rounded.VolumeUp },
            lucide = { LucideIcons.All.Volume2Definition },
        )
    }
    val VolumeUp: ImageVector get() = volumeUpSlot.value.vector

    private val watchSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Watch",
            material = { Icons.Rounded.Watch },
            lucide = { LucideIcons.All.WatchDefinition },
        )
    }
    val Watch: ImageVector get() = watchSlot.value.vector

    private val wavesSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Waves",
            material = { Icons.Rounded.Waves },
            lucide = { LucideIcons.All.WavesHorizontalDefinition },
        )
    }
    val Waves: ImageVector get() = wavesSlot.value.vector

    private val wbSunnySlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "WbSunny",
            material = { Icons.Rounded.WbSunny },
            lucide = { LucideIcons.All.SunDefinition },
        )
    }
    val WbSunny: ImageVector get() = wbSunnySlot.value.vector

    private val whatshotSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Whatshot",
            material = { Icons.Rounded.Whatshot },
            lucide = { LucideIcons.All.FlameDefinition },
        )
    }
    val Whatshot: ImageVector get() = whatshotSlot.value.vector

    private val wifiSlot = lazy(LazyThreadSafetyMode.NONE) {
        IconSlot(
            name = "Wifi",
            material = { Icons.Rounded.Wifi },
            lucide = { LucideIcons.All.WifiDefinition },
        )
    }
    val Wifi: ImageVector get() = wifiSlot.value.vector

    /** Every icon used by the app, in a fixed order, for the Settings preview. */
    internal val previewSlots: List<Lazy<IconSlot>> = listOf(
        accountCircleSlot, addSlot, addCircleOutlineSlot, albumSlot, allInclusiveSlot, androidSlot,
        appsSlot, arrowBackSlot, arrowDownwardSlot, arrowForwardSlot, arrowForwardIosSlot, arrowUpwardSlot,
        audiotrackSlot, autoAwesomeSlot, backupSlot, barChartSlot, batterySaverSlot, bedtimeSlot,
        blockSlot, boltSlot, bookmarkAddSlot, brightnessAutoSlot, bubbleChartSlot, bugReportSlot,
        calendarMonthSlot, casinoSlot, castSlot, categorySlot, checkSlot, checkCircleSlot,
        checklistSlot, chevronRightSlot, clearSlot, closeSlot, cloudSlot, cloudDownloadSlot,
        cloudOffSlot, cloudSyncSlot, cloudUploadSlot, codeSlot, coffeeSlot, colorLensSlot,
        colorizeSlot, computerSlot, contentCopySlot, contentPasteSlot, contrastSlot, createNewFolderSlot,
        darkModeSlot, dashboardSlot, dateRangeSlot, deleteSlot, deleteOutlineSlot, deleteSweepSlot,
        descriptionSlot, devicesSlot, dnsSlot, downloadSlot, downloadDoneSlot, downloadingSlot,
        dragHandleSlot, editSlot, errorOutlineSlot, expandLessSlot, expandMoreSlot, exploreSlot,
        extensionSlot, fastForwardSlot, fastRewindSlot, favoriteSlot, favoriteBorderSlot, fileDownloadSlot,
        filterTiltShiftSlot, folderSlot, folderOpenSlot, formatListBulletedSlot, formatQuoteSlot, formatSizeSlot,
        forward10Slot, fullscreenSlot, fullscreenExitSlot, graphicEqSlot, groupSlot, headphonesSlot,
        headsetSlot, highQualitySlot, historySlot, homeSlot, hubSlot, imageSlot,
        infoSlot, inputSlot, iosShareSlot, keySlot, keyboardArrowDownSlot, keyboardArrowUpSlot,
        languageSlot, leaderboardSlot, libraryMusicSlot, lightModeSlot, linearScaleSlot, linkSlot,
        lockSlot, lockOpenSlot, logoutSlot, lyricsSlot, micSlot, moreVertSlot,
        musicNoteSlot, musicOffSlot, myLocationSlot, newReleasesSlot, notificationsActiveSlot, openInNewSlot,
        paletteSlot, pauseSlot, paymentsSlot, peopleSlot, personSlot, personOutlineSlot,
        photoLibrarySlot, playArrowSlot, playCircleSlot, playlistAddSlot, pushPinSlot, queueMusicSlot,
        queuePlayNextSlot, radioSlot, refreshSlot, repeatSlot, repeatOneSlot, replaySlot,
        replay10Slot, replySlot, restartAltSlot, saveSlot, scheduleSlot, searchSlot,
        searchOffSlot, sellSlot, sendSlot, settingsSlot, shareSlot, shuffleSlot,
        signalCellularAltSlot, skipNextSlot, skipPreviousSlot, smartDisplaySlot, sortSlot, speakerPhoneSlot,
        starSlot, starOutlineSlot, stayCurrentPortraitSlot, stopCircleSlot, subscriptionsSlot, subtitlesSlot,
        surroundSoundSlot, swapHorizSlot, swapVertSlot, switchAccountSlot, syncSlot, syncDisabledSlot,
        systemUpdateSlot, textFieldsSlot, thumbDownSlot, thumbUpSlot, timerSlot, translateSlot,
        trendingUpSlot, tuneSlot, usbSlot, verifiedSlot, verticalAlignBottomSlot, vibrationSlot,
        videoLibrarySlot, visibilitySlot, visibilityOffSlot, volumeDownSlot, volumeMuteSlot, volumeOffSlot,
        volumeUpSlot, watchSlot, wavesSlot, wbSunnySlot, whatshotSlot, wifiSlot,
    )
}
