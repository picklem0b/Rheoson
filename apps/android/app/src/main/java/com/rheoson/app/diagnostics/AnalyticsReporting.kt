package com.rheoson.app.diagnostics

import android.content.Context
import com.posthog.PersonProfiles
import com.posthog.PostHog
import com.posthog.android.PostHogAndroid
import com.posthog.android.PostHogAndroidConfig
import com.rheoson.app.BuildConfig
import java.security.MessageDigest
import java.util.Locale

/**
 * Product analytics through PostHog. Sends usage events to the configured
 * PostHog project when a project token is supplied at build time.
 *
 * The switch lives in plain SharedPreferences (not DataStore) because it is read
 * synchronously in Application.onCreate, before any screen can report. Crash and
 * ANR reports stay with [SentryReporting].
 */
object AnalyticsReporting {
    private const val PREFS = "analytics_reporting"
    private const val KEY_ENABLED = "enabled"
    private const val ACCOUNT_ID_PREFIX = "lastfm:"

    @Volatile private var started = false
    @Volatile private var enabled = true
    @Volatile private var accountName: String? = null
    @Volatile private var currentScreen: String? = null

    fun isEnabled(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_ENABLED, true)

    fun start(context: Context) {
        if (started) return
        enabled = isEnabled(context)
        if (BuildConfig.POSTHOG_PROJECT_TOKEN.isBlank()) return
        // Repackaged copies keep our token but run under another package id.
        if (context.packageName != BuildConfig.APPLICATION_ID) return
        val config = PostHogAndroidConfig(
            projectToken = BuildConfig.POSTHOG_PROJECT_TOKEN,
            host = BuildConfig.POSTHOG_HOST,
        ).apply {
            captureApplicationLifecycleEvents = true
            captureDeepLinks = true
            // NavGraph/MainShell send named Compose screens; SDK Activity screen
            // events would add a second, generic screen view for the same page.
            captureScreenViews = false
            capturePushNotificationSubscriptions = false
            capturePushNotificationOpened = true
            captureElementInteractions = true
            captureRageClicks = true
            captureDeadClicks = true
            sessionReplay = true
            sessionReplayConfig.captureLogcat = true
            sessionReplayConfig.captureNetworkBodies = false
            sessionReplayConfig.captureNetworkHeaders = false
            sessionReplayConfig.maskAllTextInputs = false
            surveys = true
            preloadFeatureFlags = true
            sendFeatureFlagEvent = true
            errorTrackingConfig.autoCapture = true
            errorTrackingConfig.captureLowMemoryKills = true
            errorTrackingConfig.captureNativeCrashes = true
            personProfiles = PersonProfiles.ALWAYS
            optOut = !enabled
        }
        runCatching { PostHogAndroid.setup(context.applicationContext, config) }
            .onFailure { AppLog.e("Analytics", "PostHog setup failed", it) }
        started = true
        registerSuperProperties()
        synchronized(this) { applyAccountIdentityLocked(accountName) }
    }

    fun setEnabled(context: Context, value: Boolean) {
        enabled = value
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_ENABLED, value)
            .apply()
        if (!started) {
            if (value) start(context)
            return
        }
        runCatching { if (value) PostHog.optIn() else PostHog.optOut() }
        if (value) {
            registerSuperProperties()
            synchronized(this) { applyAccountIdentityLocked(accountName) }
        }
    }

    /**
     * Keeps PostHog's distinct id in step with the persisted Last.fm session.
     * The username is hashed, and switching accounts resets first so two users
     * are never merged. Also covers users signed in before PostHog was added.
     */
    fun setAccount(username: String?) {
        val next = username?.trim()?.takeIf { it.isNotEmpty() }
        synchronized(this) {
            accountName = next
            if (!started || !enabled) return
            applyAccountIdentityLocked(next)
        }
    }

    private fun applyAccountIdentityLocked(username: String?) {
        runCatching {
            val currentId = PostHog.distinctId()
            val wasIdentified = currentId.startsWith(ACCOUNT_ID_PREFIX)
            if (username == null) {
                // Leave never-identified users on their anonymous id.
                if (wasIdentified) {
                    PostHog.reset()
                    registerSuperProperties()
                }
                return
            }
            val distinctId = accountDistinctId(username)
            if (currentId == distinctId) return
            // Switching accounts must not merge the two users.
            if (wasIdentified) {
                PostHog.reset()
                registerSuperProperties()
            }
            PostHog.identify(distinctId, userProperties = mapOf<String, Any>("lastfm_username" to username))
        }.onFailure { AppLog.e("Analytics", "Account identity sync failed", it) }
    }

    /** Last.fm usernames are case-insensitive; hash them so the raw name is not the distinct id. */
    private fun accountDistinctId(username: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(username.lowercase(Locale.ROOT).toByteArray(Charsets.UTF_8))
        return ACCOUNT_ID_PREFIX + digest.joinToString("") { "%02x".format(it) }
    }

    private fun registerSuperProperties() {
        if (!started) return
        runCatching {
            val props = buildMap<String, Any> {
                put("app_version", BuildConfig.VERSION_NAME)
                put("app_build", BuildConfig.VERSION_CODE)
                currentScreen?.let { put("current_screen", it) }
            }
            props.forEach { (key, value) -> PostHog.register(key, value) }
        }
    }

    fun screen(name: String, properties: Map<String, Any>? = null) {
        if (name.isBlank()) return
        currentScreen = name
        if (!started || !enabled) return
        runCatching {
            registerSuperProperties()
            PostHog.screen(name, properties)
        }
    }

    fun capture(event: String, properties: Map<String, Any>? = null) {
        if (!started || !enabled || event.isBlank()) return
        val payload = buildMap<String, Any> {
            currentScreen?.let { put("screen", it) }
            properties?.let(::putAll)
        }
        runCatching { PostHog.capture(event, properties = payload.takeIf { it.isNotEmpty() }) }
    }

    fun captureError(event: String, error: Throwable, properties: Map<String, Any> = emptyMap()) {
        val payload = properties + mapOf(
            "event" to event,
            "error_type" to error::class.java.simpleName,
            "error_message" to (error.message ?: "").take(240),
        )
        capture(event, payload)
        if (!started || !enabled) return
        runCatching {
            val exceptionProps = if (currentScreen.isNullOrBlank()) payload else payload + mapOf("screen" to currentScreen!!)
            PostHog.captureException(error, properties = exceptionProps)
        }
    }

    /** Adds person properties to the current device user without changing its id. */
    fun updatePerson(properties: Map<String, Any>) {
        if (!started || !enabled || properties.isEmpty()) return
        runCatching {
            val id = PostHog.distinctId()
            if (id.isNotBlank()) PostHog.identify(id, userProperties = properties)
        }
    }
}
