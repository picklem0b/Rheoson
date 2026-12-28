package com.rheoson.app.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.rheoson.app.data.backup.BackupCheck
import com.rheoson.app.data.backup.BackupRepository
import com.rheoson.app.data.backup.RestoreResult
import com.rheoson.app.data.model.AuthState
import com.rheoson.app.data.repository.LastFmAuthCallbackCoordinator
import com.rheoson.app.data.repository.AuthRepository
import com.rheoson.app.diagnostics.AnalyticsReporting
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

/** Completes Last.fm web authentication from its deep-link callback token. */
sealed interface WebAuthState {
    data object Idle : WebAuthState
    data class AwaitingApproval(val authUrl: String) : WebAuthState
    data object CompletingSignIn : WebAuthState
    data object RestoringBackup : WebAuthState
    data class Error(val message: String) : WebAuthState
}

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val authCallback: LastFmAuthCallbackCoordinator,
    private val backupRepository: BackupRepository,
    private val sessionPreferences: com.rheoson.app.data.local.SessionPreferences,
) : ViewModel() {

    val authState: StateFlow<AuthState> = authRepository.authState

    /**
     * Guest onboarding state. True once the user taps "Continue as Guest";
     * LaunchGate treats it as onboarded (skip Login) exactly like a YouTube
     * Music connection or a Last.fm session.
     */
    val isGuestMode: StateFlow<Boolean> = sessionPreferences.guestMode

    private val _webAuthState = MutableStateFlow<WebAuthState>(WebAuthState.Idle)
    val webAuthState: StateFlow<WebAuthState> = _webAuthState.asStateFlow()

    private var completingToken: String? = null
    private var pendingRestoreContent: String? = null

    init {
        viewModelScope.launch {
            authCallback.pendingToken.collect { token ->
                token ?: return@collect
                completeSignIn(token)
            }
        }
    }

    /** Opens Last.fm's callback-based web authorization flow. */
    fun beginSignIn() {
        pendingRestoreContent = null
        AnalyticsReporting.capture("sign_in_started", mapOf("service" to "lastfm", "method" to "web"))
        val url = authRepository.authUrl()
        if (url == null) {
            AnalyticsReporting.capture(
                "sign_in_failed",
                mapOf("service" to "lastfm", "method" to "web", "reason" to "missing_api_key"),
            )
            _webAuthState.value = WebAuthState.Error("Add your Last.fm API key in Settings → Integrations first")
            return
        }
        _webAuthState.value = WebAuthState.AwaitingApproval(url)
    }

    fun signInDirect(username: String) {
        if (username.isBlank()) return
        AnalyticsReporting.capture("sign_in_attempted", mapOf("service" to "lastfm", "method" to "direct"))
        _webAuthState.value = WebAuthState.CompletingSignIn
        viewModelScope.launch {
            val res = authRepository.signInDirect(username)
            if (res.isSuccess) {
                AnalyticsReporting.capture("sign_in_succeeded", mapOf("service" to "lastfm", "method" to "direct"))
                _webAuthState.value = WebAuthState.Idle
            } else {
                AnalyticsReporting.capture(
                    "sign_in_failed",
                    mapOf(
                        "service" to "lastfm",
                        "method" to "direct",
                        "reason" to (res.exceptionOrNull()?.let { it::class.java.simpleName } ?: "unknown"),
                    ),
                )
                _webAuthState.value = WebAuthState.Error(res.exceptionOrNull()?.message ?: "Sign in failed")
            }
        }
    }

    fun beginRestoreAndSignIn(content: String) {
        AnalyticsReporting.capture("backup_restore_started", mapOf("source" to "lastfm_sign_in"))
        when (backupRepository.checkBackup(content)) {
            is BackupCheck.Valid -> {
                val url = authRepository.authUrl()
                if (url == null) {
                    AnalyticsReporting.capture(
                        "sign_in_failed",
                        mapOf("service" to "lastfm", "method" to "web", "reason" to "missing_api_key"),
                    )
                    _webAuthState.value = WebAuthState.Error("Add your Last.fm API key in Settings → Integrations first")
                    return
                }
                pendingRestoreContent = content
                _webAuthState.value = WebAuthState.AwaitingApproval(url)
            }
            BackupCheck.UnsupportedSchema -> {
                AnalyticsReporting.capture(
                    "backup_restore_failed",
                    mapOf("source" to "lastfm_sign_in", "reason" to "unsupported_schema"),
                )
                _webAuthState.value = WebAuthState.Error("This backup was created by a newer Rheoson version")
            }
            BackupCheck.Invalid -> {
                AnalyticsReporting.capture(
                    "backup_restore_failed",
                    mapOf("source" to "lastfm_sign_in", "reason" to "invalid_file"),
                )
                _webAuthState.value = WebAuthState.Error("That file is not a valid Rheoson backup")
            }
        }
    }

    /**
     * Onboarding restore path for the YouTube Music-first flow: restores the
     * backup immediately without requiring Last.fm web auth. The LaunchGate
     * then routes based on whatever session the backup itself contained
     * (YouTube cookies, Last.fm session, or guest flag).
     */
    fun restoreBackupOnly(content: String) {
        AnalyticsReporting.capture("backup_restore_started", mapOf("source" to "onboarding"))
        when (backupRepository.checkBackup(content)) {
            BackupCheck.UnsupportedSchema -> {
                AnalyticsReporting.capture(
                    "backup_restore_failed",
                    mapOf("source" to "onboarding", "reason" to "unsupported_schema"),
                )
                _webAuthState.value = WebAuthState.Error("This backup was created by a newer Rheoson version")
                return
            }
            BackupCheck.Invalid -> {
                AnalyticsReporting.capture(
                    "backup_restore_failed",
                    mapOf("source" to "onboarding", "reason" to "invalid_file"),
                )
                _webAuthState.value = WebAuthState.Error("That file is not a valid Rheoson backup")
                return
            }
            is BackupCheck.Valid -> Unit
        }
        _webAuthState.value = WebAuthState.RestoringBackup
        viewModelScope.launch {
            val restoreResult = backupRepository.restore(
                content = content,
                preserveSignedInSession = false,
            )
            _webAuthState.value = when (restoreResult) {
                is RestoreResult.Success -> {
                    AnalyticsReporting.capture("backup_restore_succeeded", mapOf("source" to "onboarding"))
                    WebAuthState.Idle
                }
                RestoreResult.UnsupportedSchema -> {
                    AnalyticsReporting.capture(
                        "backup_restore_failed",
                        mapOf("source" to "onboarding", "reason" to "unsupported_schema"),
                    )
                    WebAuthState.Error("This backup was created by a newer Rheoson version")
                }
                RestoreResult.InvalidFile -> {
                    AnalyticsReporting.capture(
                        "backup_restore_failed",
                        mapOf("source" to "onboarding", "reason" to "invalid_file"),
                    )
                    WebAuthState.Error("That file is not a valid Rheoson backup")
                }
                is RestoreResult.Failed -> {
                    AnalyticsReporting.capture(
                        "backup_restore_failed",
                        mapOf("source" to "onboarding", "reason" to restoreResult.message.take(120)),
                    )
                    WebAuthState.Error(restoreResult.message)
                }
            }
        }
    }

    /** Lifecycle fallback; the deep link is normally observed in [init]. */
    fun onReturnedFromBrowser() {
        authCallback.pendingToken.value?.let { token ->
            completeSignIn(token)
        }
    }

    private fun completeSignIn(token: String) {
        authCallback.consume(token)
        if (completingToken != null || authState.value is AuthState.SignedIn) return
        completingToken = token
        _webAuthState.value = WebAuthState.CompletingSignIn
        viewModelScope.launch {
            val signInResult = authRepository.completeWebAuth(token)
            if (signInResult.isSuccess) {
                AnalyticsReporting.capture("sign_in_succeeded", mapOf("service" to "lastfm", "method" to "web"))
                val backup = pendingRestoreContent
                if (backup == null) {
                    _webAuthState.value = WebAuthState.Idle
                } else {
                    _webAuthState.value = WebAuthState.RestoringBackup
                    val restoreResult = backupRepository.restore(
                        content = backup,
                        preserveSignedInSession = true,
                    )
                    _webAuthState.value = when (restoreResult) {
                        is RestoreResult.Success -> {
                            AnalyticsReporting.capture("backup_restore_succeeded", mapOf("source" to "lastfm_sign_in"))
                            WebAuthState.Idle
                        }
                        RestoreResult.UnsupportedSchema -> {
                            AnalyticsReporting.capture(
                                "backup_restore_failed",
                                mapOf("source" to "lastfm_sign_in", "reason" to "unsupported_schema"),
                            )
                            WebAuthState.Error("This backup was created by a newer Rheoson version")
                        }
                        RestoreResult.InvalidFile -> {
                            AnalyticsReporting.capture(
                                "backup_restore_failed",
                                mapOf("source" to "lastfm_sign_in", "reason" to "invalid_file"),
                            )
                            WebAuthState.Error("That file is not a valid Rheoson backup")
                        }
                        is RestoreResult.Failed -> {
                            AnalyticsReporting.capture(
                                "backup_restore_failed",
                                mapOf("source" to "lastfm_sign_in", "reason" to restoreResult.message.take(120)),
                            )
                            WebAuthState.Error(restoreResult.message)
                        }
                    }
                    pendingRestoreContent = null
                }
            } else {
                AnalyticsReporting.capture(
                    "sign_in_failed",
                    mapOf(
                        "service" to "lastfm",
                        "method" to "web",
                        "reason" to (signInResult.exceptionOrNull()?.let { it::class.java.simpleName } ?: "unknown"),
                    ),
                )
                _webAuthState.value = WebAuthState.Error(
                    signInResult.exceptionOrNull()?.message ?: "Could not complete Last.fm sign-in",
                )
            }
            completingToken = null
        }
    }

    fun cancelSignIn() {
        AnalyticsReporting.capture("sign_in_cancelled", mapOf("service" to "lastfm"))
        pendingRestoreContent = null
        _webAuthState.value = WebAuthState.Idle
    }

    fun signOut() {
        viewModelScope.launch { authRepository.signOut() }
    }

    /**
     * Account-free onboarding: persist guest mode so the next cold start
     * skips Login entirely. Any later YouTube Music connect or Last.fm
     * sign-in clears it (see SessionPreferences.saveSession/setSignedIn and
     * YouTubeLoginViewModel).
     */
    fun continueAsGuest() {
        AnalyticsReporting.capture("onboarding_guest_selected", mapOf("method" to "guest"))
        viewModelScope.launch {
            runCatching { sessionPreferences.enterGuestMode() }
                .onSuccess {
                    AnalyticsReporting.capture("onboarding_completed", mapOf("method" to "guest"))
                }
                .onFailure {
                    AnalyticsReporting.captureError("onboarding_failed", it, mapOf("method" to "guest"))
                }
        }
    }

    fun exitGuestMode() {
        viewModelScope.launch {
            runCatching { sessionPreferences.exitGuestMode() }
                .onSuccess { AnalyticsReporting.capture("guest_mode_exited") }
                .onFailure { AnalyticsReporting.captureError("guest_mode_exit_failed", it) }
        }
    }

    fun dismissError() {
        pendingRestoreContent = null
        authRepository.clearError()
        _webAuthState.value = WebAuthState.Idle
    }
}
