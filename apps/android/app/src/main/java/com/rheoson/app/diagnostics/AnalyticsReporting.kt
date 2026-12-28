package com.rheoson.app.diagnostics

import android.content.Context
import com.posthog.PersonProfiles
import com.posthog.PostHog
import com.posthog.android.PostHogAndroid
import com.posthog.android.PostHogAndroidConfig
import com.rheoson.app.BuildConfig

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

    @Volatile private var started = false
    @Volatile private var enabled = true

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
            captureDeepLinks = false
            captureScreenViews = false
            capturePushNotificationSubscriptions = false
            capturePushNotificationOpened = false
            captureElementInteractions = false
            captureRageClicks = false
            captureDeadClicks = false
            sessionReplay = false
            personProfiles = PersonProfiles.ALWAYS
            optOut = !enabled
        }
        runCatching { PostHogAndroid.setup(context.applicationContext, config) }
            .onFailure { AppLog.e("Analytics", "PostHog setup failed", it) }
        started = true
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
    }

    fun screen(name: String, properties: Map<String, Any>? = null) {
        if (!started || !enabled || name.isBlank()) return
        runCatching { PostHog.screen(name, properties) }
    }

    fun capture(event: String, properties: Map<String, Any>? = null) {
        if (!started || !enabled || event.isBlank()) return
        runCatching { PostHog.capture(event, properties = properties) }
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
