from __future__ import annotations
import asyncio
import os
import json
import re
import time
import uuid
import structlog

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

import httpx
import socketio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.deps import get_current_user, get_optional_user
from app.core import health as healthmod

from app.core.config import settings, validate_startup
from app.core.logging_config import configure_logging, maybe_reload
from app.core.database import connect_db, close_db, db_available
from app.core.exceptions import (
    RheosonException,
    Rheoson_exception_handler,
    generic_exception_handler,
    http_exception_handler,
)
from app.websocket.ws_manager import ws_manager
from app.websocket.ws_events import register_events
from app.routers import (
    search_router   as search,
    track_router    as tracks,
    download_router as downloads,
    stream_router   as stream,
    lyrics_router   as lyrics,
    playlist_router as playlists,
    settings_router,
    auth_router,
    recommendation_router,
)
from app.routers import equalizer_router, share_router, analytics_router, smart_playlist_router, clerk_webhook_router
from app.routers import artist_router
from app.routers import messaging_router, blends_router

configure_logging()
log = structlog.get_logger()

# ── Startup validation ────────────────────────────────────────
validate_startup()

VERSION = "2.23.3"

# ── CORS ──────────────────────────────────────────────────────

_BUILTIN_ORIGINS = [
    # The two live hosts. Older Render service names (rheoson-9e4c,
    # rheoson-l4nh, rheoson-web, rheoson-api-vnny) are deliberately gone: an
    # origin that no longer serves anything is not a safety net, it is an
    # allowlist that lies about what this instance trusts.
    "https://rheoson.onrender.com",
    "https://rheoson-api.onrender.com",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:8000",
    "capacitor://localhost",
    "http://localhost",
]

def _parse_cors(val: object) -> list[str]:
    if isinstance(val, list):
        return val
    if not val:
        return []
    if isinstance(val, str):
        s = val.strip()
        if s == "*":
            return ["*"]
        try:
            parsed = json.loads(s)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
        return [v.strip() for v in s.split(",") if v.strip()]
    return []

_extra = _parse_cors(settings.CORS_ORIGINS)
if "*" in _extra:
    _ALLOWED_ORIGINS: list[str] = ["*"]
else:
    _seen: dict[str, None] = {}
    for o in _BUILTIN_ORIGINS + _extra:
        _seen[o] = None
    _ALLOWED_ORIGINS = list(_seen)

# ── Scheduler ─────────────────────────────────────────────────

scheduler = AsyncIOScheduler(timezone="UTC")

_keep_alive_stats: dict = {
    "last_ping":       None,
    "last_status":     None,
    "last_latency_ms": None,
    "total_pings":     0,
    "total_failures":  0,
}


async def _cron_keep_alive() -> None:
    """Ping the API to prevent Render free tier from sleeping.

    Only runs in production (on Render). In dev, the server is always
    running locally — no need to self-ping.
    """
    # Skip keep-alive in development — pinging localhost is pointless
    if settings.is_dev:
        return

    # Default to the canonical Render host so a freshly deployed instance
    # keeps itself warm with no configuration; RENDER_API_URL overrides it
    # for custom domains. The default must be an absolute origin — a relative
    # or dead host would make the pings fail silently and the instance sleep.
    url = settings.RENDER_API_URL or "https://rheoson-api.onrender.com"
    health_url = f"{url}/api/health"
    t0 = time.monotonic()
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(health_url)
        latency = round((time.monotonic() - t0) * 1000)
        _keep_alive_stats.update({
            "last_ping":       datetime.now(timezone.utc).isoformat(),
            "last_status":     resp.status_code,
            "last_latency_ms": latency,
            "total_pings":     _keep_alive_stats["total_pings"] + 1,
        })
        log.info("cron.keep_alive.ok", status=resp.status_code, latency_ms=latency)
    except Exception as e:
        _keep_alive_stats.update({
            "last_ping":      datetime.now(timezone.utc).isoformat(),
            "last_status":    "error",
            "total_pings":    _keep_alive_stats["total_pings"]   + 1,
            "total_failures": _keep_alive_stats["total_failures"] + 1,
        })
        log.warning("cron.keep_alive.failed", error=str(e))


async def _cron_library_scan() -> None:
    try:
        from app.routers.track_router import invalidate_track_index
        from app.routers.stream_router import invalidate_stream_cache, cleanup_expired_buffers, _failure_cache
        invalidate_track_index()
        invalidate_stream_cache()
        now = time.monotonic()
        stale = [k for k, exp in _failure_cache.items() if exp <= now]
        for k in stale:
            _failure_cache.pop(k, None)
        if stale:
            log.info("cron.failure_cache.cleaned", count=len(stale))
        await cleanup_expired_buffers()
        log.info("cron.library_scan.done")
    except Exception as e:
        log.error("cron.library_scan.failed", error=str(e))


async def _cron_ytdlp_update() -> None:
    """Keep yt-dlp ahead of YouTube's player changes.

    Runs through the resolved binary (see core.toolchain) rather than assuming
    one is on PATH, and logs the host's overall tool readiness so a missing
    ffmpeg is visible in the daily log instead of only when a download fails.
    """
    from app.core import toolchain

    try:
        ok, output = await asyncio.to_thread(toolchain.upgrade_ytdlp)
        if ok:
            log.info("cron.ytdlp_update.done", output=output[:200] if output else "no output")
        else:
            log.warning("cron.ytdlp_update.failed", output=output[:200])
    except Exception as e:
        log.error("cron.ytdlp_update.failed", error=str(e))

    caps = toolchain.capabilities()
    if not caps["canDownload"]:
        log.error("cron.toolchain.no_downloader")
    elif not caps["canTranscode"]:
        log.warning("cron.toolchain.no_ffmpeg", hint=caps["ffmpeg"]["installHint"])


async def _cron_job_cleanup() -> None:
    try:
        from app.services.download_service import _jobs
        if len(_jobs) > 100:
            sorted_ids = sorted(
                _jobs.keys(),
                key=lambda jid: _jobs[jid].get("createdAt", ""),
                reverse=True,
            )
            for jid in sorted_ids[100:]:
                _jobs.pop(jid, None)
        log.info("cron.job_cleanup.done", remaining=len(_jobs))
    except Exception as e:
        log.error("cron.job_cleanup.failed", error=str(e))


async def _cron_weekly_categories() -> None:
    """Pre-fetch every category's top-5 for the upcoming week (Sunday 23:30 UTC).

    Users must never wait on a category tile: the new week's lists are cached
    before the ISO week flips, so opening a tile is instant all week long.
    Also runs at boot for the CURRENT bucket (below), covering a server that
    was off all Sunday.
    """
    try:
        from app.services import weekly_cache
        await weekly_cache.prewarm_categories()
    except Exception as e:
        log.error("cron.weekly_categories.failed", error=str(e))


# ── App + Socket.IO ───────────────────────────────────────────

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=_ALLOWED_ORIGINS,
    logger=False,
    engineio_logger=False,
    ping_interval=25,
    ping_timeout=10,
)

app = FastAPI(
    title="Rheoson API",
    version=VERSION,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)

socket_app = socketio.ASGIApp(sio, other_asgi_app=app)

ws_manager.init(sio)
register_events(sio)


# ── Lifespan ──────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(_app: FastAPI):
    log.info("Rheoson.api.starting", version=VERSION, env=settings.ENV, has_clerk=settings.has_clerk, has_redis=settings.has_redis)
    music_path = Path(settings.MUSIC_DIR)
    if not music_path.exists():
        try:
            music_path.mkdir(parents=True, exist_ok=True)
            log.info("lifespan.music_dir.created", path=str(music_path))
        except OSError as e:
            log.error("lifespan.music_dir.unusable", path=str(music_path), error=str(e))
    else:
        if not os.access(str(music_path), os.R_OK | os.W_OK):
            log.warning("lifespan.music_dir.no_access", path=str(music_path))
    Path(settings.DOWNLOADS_DIR).mkdir(parents=True, exist_ok=True)

    from app.routers.stream_router import _failure_cache
    _failure_cache.clear()

    scheduler.add_job(_cron_keep_alive,    "interval", minutes=14, id="keep_alive",   replace_existing=True)
    scheduler.add_job(_cron_library_scan,  "interval", minutes=30, id="library_scan", replace_existing=True)
    scheduler.add_job(_cron_ytdlp_update,  "cron", hour=3,         id="ytdlp_update", replace_existing=True)
    scheduler.add_job(_cron_job_cleanup,   "interval", hours=6,    id="job_cleanup",  replace_existing=True)
    # Sunday 23:30 UTC: still the old ISO week, so prewarm writes into the
    # upcoming bucket explicitly (see weekly_cache.next_bucket). A server that
    # boots mid-week still fills the current bucket lazily on first request.
    scheduler.add_job(_cron_weekly_categories, "cron", day_of_week="sun", hour=23, minute=30,
                      id="weekly_categories", replace_existing=True)
    await connect_db()
    from app.core.supabase import connect_supabase
    await connect_supabase()
    scheduler.start()

    # Fill the CURRENT week's category cache at boot if empty — covers a
    # server that was off during the Sunday prewarm window.
    try:
        from app.services import weekly_cache
        asyncio.get_event_loop().create_task(weekly_cache.prewarm_categories())
    except Exception as e:
        log.warning("startup.weekly_prewarm.failed", error=str(e))

    # Health subsystem: mark boot time and start the background probe loop so
    # the public /api/health snapshot is cheap and always fresh.
    healthmod.app_started()

    async def _health_probe_loop():
        while True:
            try:
                await healthmod.refresh_probe()
            except Exception:
                log.error("health.probe.failed", exc_info=True)
            await asyncio.sleep(healthmod._PROBE_TTL)

    _health_task = asyncio.create_task(_health_probe_loop())

    # Smart-logging reload loop: touching rheoson.logconfig.json (or flipping
    # a RHEOSON_LOG_* env var in-process) applies new floors without a
    # restart. Same cadence as the health probes — this is a file mtime
    # stat, not a scan.
    async def _log_reload_loop():
        while True:
            try:
                maybe_reload()
            except Exception:
                log.error("logging.reload.failed", exc_info=True)
            await asyncio.sleep(15)

    _log_reload_task = asyncio.create_task(_log_reload_loop())

    log.info("Rheoson.api.ready", cron_jobs=[j.id for j in scheduler.get_jobs()])
    yield
    _health_task.cancel()
    _log_reload_task.cancel()
    scheduler.shutdown(wait=False)
    await close_db()
    log.info("Rheoson.api.stopped")

app.router.lifespan_context = lifespan


# ── Middleware ────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"],
    allow_headers=["*"],
    expose_headers=["Content-Range", "Content-Length", "X-Cache"],
)

# ── Middleware imports ────────────────────────────────────────
import collections
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request as StarletteRequest
from starlette.responses import JSONResponse as _RateJSON


# ── Request ID middleware ─────────────────────────────────────
class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attach a unique request ID to every request/response for tracing."""
    async def dispatch(self, request: StarletteRequest, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())[:8]
        structlog.contextvars.bind_contextvars(request_id=request_id)
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        structlog.contextvars.unbind_contextvars("request_id")
        return response

app.add_middleware(RequestIDMiddleware)


# ── Security headers middleware ───────────────────────────────
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: StarletteRequest, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        host = request.headers.get("host", "")
        if host and not host.startswith("localhost") and not host.startswith("127."):
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

app.add_middleware(SecurityHeadersMiddleware)


# ── Rate limiting middleware ──────────────────────────────────

class RateLimitMiddleware(BaseHTTPMiddleware):
    """In-memory sliding-window rate limiter per IP.

    Falls back to this when Redis is not configured.
    For production with Redis, see the Redis-backed version.
    """

    def __init__(self, app, limits: dict[str, int]):
        super().__init__(app)
        self._limits = limits
        self._hits: dict[str, collections.deque] = {}
        self._max_keys = 10_000

    def _prune(self, now: float, window: float) -> None:
        """Drop stale buckets so per-IP keys don't leak forever."""
        if len(self._hits) <= self._max_keys:
            return
        stale = [
            k for k, dq in self._hits.items()
            if not dq or dq[-1] < now - window
        ]
        for k in stale:
            del self._hits[k]

    async def dispatch(self, request: StarletteRequest, call_next):
        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path

        limit = None
        for prefix, max_req in self._limits.items():
            if path.startswith(prefix):
                limit = max_req
                break

        now = time.monotonic()
        window = 60.0
        self._prune(now, window)

        if limit is None:
            return await call_next(request)

        parts = path.split('/')
        segment = parts[2] if len(parts) > 2 else 'root'
        key = f'{client_ip}:{segment}'

        if key not in self._hits:
            self._hits[key] = collections.deque()

        dq = self._hits[key]
        while dq and dq[0] < now - window:
            dq.popleft()

        if len(dq) >= limit:
            retry_after = int(dq[0] + window - now) + 1
            return _RateJSON(
                status_code=429,
                content={"detail": "Too many requests. Try again later."},
                headers={"Retry-After": str(retry_after)},
            )

        dq.append(now)
        return await call_next(request)

app.add_middleware(RateLimitMiddleware, limits={
    "/api/search":    settings.RATE_LIMIT_SEARCH,
    "/api/downloads": settings.RATE_LIMIT_DOWNLOAD,
    "/api/auth":      settings.RATE_LIMIT_AUTH,
    "/api/stream":    settings.RATE_LIMIT_STREAM,
    "/api/lyrics":    settings.RATE_LIMIT_LYRICS,
})


# ── Request metrics middleware ────────────────────────────────
class MetricsMiddleware(BaseHTTPMiddleware):
    """Feed the bounded in-memory metrics collector (status, latency,
    recent-5xx ring). Adds no logging and stores no bodies."""

    async def dispatch(self, request: StarletteRequest, call_next):
        t0 = time.monotonic()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            healthmod.metrics.record(
                status,
                (time.monotonic() - t0) * 1000,
                request.method,
                request.url.path,
            )


app.add_middleware(MetricsMiddleware)

app.add_exception_handler(RheosonException, Rheoson_exception_handler)
# HTTPException needs its own registration: Starlette's built-in handler would
# otherwise render these without the ``code`` field the frontend reads.
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(Exception,        generic_exception_handler)


# ── Routers ───────────────────────────────────────────────────

app.include_router(search.router,          prefix="/api/search",    tags=["search"])
app.include_router(tracks.router,          prefix="/api/tracks",    tags=["tracks"])
app.include_router(downloads.router,       prefix="/api/downloads", tags=["downloads"])
app.include_router(stream.router,          prefix="/api/stream",    tags=["stream"])
app.include_router(lyrics.router,          prefix="/api/lyrics",    tags=["lyrics"])
app.include_router(playlists.router,       prefix="/api/playlists", tags=["playlists"])
app.include_router(settings_router.router, prefix="/api/settings",  tags=["settings"])
app.include_router(auth_router.router,      prefix="/api/auth",      tags=["auth"])
app.include_router(recommendation_router.router, prefix="/api/recommendations", tags=["recommendations"])
app.include_router(equalizer_router.router, prefix="/api/equalizer", tags=["equalizer"])
app.include_router(share_router.router, prefix="/api/share", tags=["share"])
app.include_router(analytics_router.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(smart_playlist_router.router, prefix="/api/smart-playlists", tags=["smart-playlists"])
# Registered before the /api/artists/{artist_id} detail route further down so
# the reserved /api/artists/following path is matched by this router first.
app.include_router(artist_router.router,   prefix="/api/artists",  tags=["artists"])
app.include_router(messaging_router.router, prefix="/api/messages", tags=["messages"])
app.include_router(blends_router.router,    prefix="/api/blends",   tags=["blends"])
app.include_router(clerk_webhook_router.router, prefix="/api", tags=["webhooks"])


# ── Root ──────────────────────────────────────────────────────

# The order the API card lists its own surface in. The things the player
# calls on every screen come first; admin and webhook plumbing comes last.
# Alphabetical would open with analytics and blends and bury search five
# screens down, which is backwards for the only reader this page has: a human
# who typed the API's address and wants to know what is answering.
_SURFACE_ORDER = (
    "search", "stream", "tracks", "downloads", "playlists", "auth",
    "library", "artists", "recommendations", "lyrics", "analytics",
    "smart-playlists", "share", "messages", "blends", "settings",
    "equalizer", "health", "version", "webhooks",
)

_HTTP_METHODS = ("get", "post", "put", "patch", "delete", "head")

_openapi_paths: dict | None = None


def _api_surface() -> dict[str, list[dict]]:
    """Every route this process actually serves, grouped and ordered.

    Generated from the same OpenAPI schema `/api/openapi.json` serves rather
    than hand-maintained, so a route can never be added and left out of this
    page. The schema is built once and cached: it is pure introspection, but
    not free.
    """
    global _openapi_paths
    if _openapi_paths is None:
        try:
            _openapi_paths = app.openapi().get("paths", {})
        except Exception:  # noqa: BLE001 — a broken schema must not kill /
            _openapi_paths = {}

    grouped: dict[str, list[dict]] = {}
    for path, operations in _openapi_paths.items():
        for method, op in operations.items():
            if method not in _HTTP_METHODS:
                continue
            tag = (op.get("tags") or ["other"])[0]
            # A docstring says what the route is for; the auto-generated
            # summary is just the function name ("List Categories"). Prefer
            # the sentence, and fall back to the name when there is none.
            description = (op.get("description") or "").strip().splitlines()
            sentence = description[0].strip() if description else ""
            summary = (sentence or op.get("summary") or op.get("operationId") or "").strip()
            grouped.setdefault(tag, []).append({
                "method":  method.upper(),
                "path":    path,
                "summary": summary[:160],
            })

    ordered: dict[str, list[dict]] = {}
    for tag in _SURFACE_ORDER:
        if tag in grouped:
            ordered[tag] = sorted(grouped.pop(tag), key=lambda e: (e["path"], e["method"]))
    for tag in sorted(grouped):
        ordered[tag] = sorted(grouped[tag], key=lambda e: (e["path"], e["method"]))
    return ordered


@app.get("/", include_in_schema=False)
@app.get("/api", include_in_schema=False)
@app.get("/api/", include_in_schema=False)
async def root():
    """What this host is, as JSON.

    This used to redirect to the Swagger UI. That is the wrong answer for the
    question a bare URL asks — and worse, the SPA host's catch-all route
    answered `/api/*` with `index.html`, so a typed API URL looked like a
    working page returning the wrong thing. A JSON card says exactly which
    service answered, which build it is, and where the rest lives; a browser
    still finds the docs from `docs` below.

    The card is ordered by what a person checking a deployment needs first:
    identity, then liveness, then the handful of calls worth trying by hand,
    then the complete route list the app reads. Secrets and filesystem paths
    never appear here — this route is anonymous, and `/api/health/diag` is the
    authenticated place for anything deeper.
    """
    from app.core import toolchain

    snapshot = await healthmod.snapshot("")
    uptime_s = int(snapshot.get("uptimeS") or 0)

    tools = {
        "ytdlp":        toolchain.ytdlp().available,
        "ffmpeg":      toolchain.ffmpeg().available,
    }
    tools["canDownload"] = tools["ytdlp"]
    tools["canTranscode"] = tools["ytdlp"] and tools["ffmpeg"]

    return JSONResponse(
        {
            # ── Identity ─────────────────────────────────────
            "service":   "rheoson-api",
            "name":      "Rheoson",
            "version":   VERSION,
            "status":    "ok",
            "message":   "Rheoson API. Every path below is live at this origin.",
            "api":       "https://rheoson-api.onrender.com",
            "frontend":  "https://rheoson.onrender.com",
            "docs":      "/api/docs",
            "openapi":   "/api/openapi.json",
            "health":    "/api/health",
            "websocket": "/socket.io",

            # ── Is it actually working? ──────────────────────
            "runtime": {
                "env":    settings.ENV,
                "python": __import__("sys").version.split()[0],
                "uptime": _uptime_hhmmss(uptime_s),
                "uptimeSeconds": uptime_s,
                "memory": _memory_info(),
            },
            "services": {
                "database": db_available(),
                "accounts": settings.has_clerk,
                "spotify":  settings.has_spotify,
                "cache": {
                    "configured": settings.has_redis,
                    "reachable":  snapshot.get("checks", {}).get("redis", {}).get("status") == "passing",
                },
                "tools": tools,
            },
            "activity": {
                "downloads":  await _active_downloads(),
                "keepAlive":  _keep_alive_stats,
                "cronJobs": [
                    {
                        "id":      job.id,
                        "nextRun": job.next_run_time.isoformat() if job.next_run_time else None,
                    }
                    for job in scheduler.get_jobs()
                ],
            },

            # ── Try these first ──────────────────────────────
            "startHere": [
                {"method": "GET",  "path": "/api/search?q=daft+punk", "what": "Search music"},
                {"method": "GET",  "path": "/api/stream/{videoId}/audio", "what": "Stream a track (range-supporting audio)"},
                {"method": "GET",  "path": "/api/stream/{videoId}/artwork", "what": "Track artwork"},
                {"method": "GET",  "path": "/api/tracks/liked", "what": "The signed-in user's liked tracks"},
                {"method": "GET",  "path": "/api/playlists/", "what": "The signed-in user's playlists"},
                {"method": "POST", "path": "/api/downloads", "what": "Queue a download job"},
                {"method": "GET",  "path": "/api/lyrics/{trackId}?title=&artist=", "what": "Lyrics lookup"},
                {"method": "GET",  "path": "/api/health", "what": "Dependency snapshot (no auth)"},
            ],

            # ── Flat lookup: what name maps to which path ────
            "endpoints": {
                "search":         "/api/search?q=",
                "suggest":        "/api/search/suggest",
                "resolve":        "/api/search/resolve",
                "categories":     "/api/search/categories",
                "tracks":         "/api/tracks",
                "liked":          "/api/tracks/liked",
                "recentlyPlayed": "/api/tracks/recently-played",
                "trending":       "/api/tracks/trending",
                "playlists":      "/api/playlists",
                "downloads":      "/api/downloads",
                "spotify_import": "/api/downloads/spotify",
                "stream":         "/api/stream/{id}/audio",
                "artwork":        "/api/stream/{id}/artwork",
                "lyrics":         "/api/lyrics/{id}",
                "auth":           "/api/auth/me",
                "preferences":    "/api/auth/me/preferences",
                "recommendations": "/api/recommendations/home",
                "artists":        "/api/artists/{id}",
                "messages":       "/api/messages/conversations",
                "blends":         "/api/blends",
                "analytics":      "/api/analytics/stats",
                "smartPlaylists": "/api/smart-playlists/discover",
                "share":          "/api/share/{id}/link",
                "settings":       "/api/settings/directories",
                "doctor":         "/api/settings/doctor/scan",
                "health":         "/api/health",
                "selftest":       "/api/health/selftest",
                "version":        "/api/version",
            },

            # ── Everything, grouped by area, player-first ────
            "routes": _api_surface(),

            # ── Footnotes ────────────────────────────────────
            "notes": [
                "Every /api data route needs a Clerk session (Authorization: Bearer <token>); / and /api/health do not.",
                "Socket.IO lives at /socket.io — it is the ASGI wrapper, not a path under /api.",
                "Deeper diagnostics: /api/health/diag (auth) and /api/health/selftest (auth).",
            ],
        }
    )


# ── Health & diagnostics ─────────────────────────────────────
# Depth separation:
#   /health/live        — process alive (zero I/O)
#   /health/ready       — can serve requests (fast storage/config probe)
#   /api/health         — cheap full snapshot (dependency probes run in the
#                         background every 60 s; this endpoint never blocks
#                         on slow subsystems and never scans the filesystem)
#   /api/health/diag    — authenticated deep diagnostics (fresh probe)
# The payload contains no secrets, tokens, connection strings, or private
# filesystem paths.


def _memory_info() -> dict:
    try:
        import resource
        u = resource.getrusage(resource.RUSAGE_SELF)
        return {"rss_mb": round(u.ru_maxrss / 1024, 1)}
    except Exception:
        return {}


def _uptime_hhmmss(uptime_s: int) -> str:
    hr, rem = divmod(uptime_s, 3600)
    mn, sc = divmod(rem, 60)
    return f"{hr:02d}:{mn:02d}:{sc:02d}"


async def _active_downloads() -> dict:
    try:
        from app.services.download_service import _jobs
        statuses: dict[str, int] = {}
        for job in _jobs.values():
            s = job.get("status", "unknown")
            statuses[s] = statuses.get(s, 0) + 1
        return {"total": len(_jobs), "by_status": statuses}
    except Exception:
        return {"total": 0, "by_status": {}}


@app.get("/health/live", tags=["health"])
async def health_live(request: Request):
    """Liveness: is the process alive? Zero I/O, never fails a request."""
    return healthmod.live(request.headers.get("x-request-id", ""))


@app.get("/health/ready", tags=["health"])
async def health_ready(request: Request):
    """Readiness: can this instance serve requests right now?

    Checks storage availability + config validity (fast). Dependency
    status is reported by /api/health, not here.
    """
    return await healthmod.ready(request.headers.get("x-request-id", ""))


# Two decorators rather than `api_route(methods=["GET", "HEAD"])`: FastAPI
# derives one operationId per registered route, so the multi-method form with
# an explicit `operation_id` emitted the same id twice and made the generated
# schema violate OpenAPI's operationId uniqueness rule.
@app.get("/api/health", tags=["health"], operation_id="health_api_health")
@app.head("/api/health", tags=["health"], operation_id="health_api_health_head")
async def health(request: Request):
    """Full cheap health snapshot with per-subsystem checks.

    Backed by the background probe cache — no expensive work per request.
    """
    payload = await healthmod.snapshot(request.headers.get("x-request-id", ""))
    uptime_s = payload["uptimeS"]
    payload.update({
        "version":     VERSION,
        "env":         settings.ENV,
        "uptime":      _uptime_hhmmss(uptime_s),
        "python":      __import__("sys").version.split()[0],
        "memory":      _memory_info(),
        "services": {
            "mongodb": db_available(),
            "clerk":   settings.has_clerk,
            # Split configuration from reachability. The old flat boolean was
            # `bool(REDIS_URL)` — a string check — so setting the variable made
            # this endpoint assert a working cache that did not exist (no code
            # path imported a Redis client). `reachable` now comes from the
            # bounded PING in core.health.
            "redis": {
                "configured": settings.has_redis,
                "reachable":  payload.get("checks", {}).get("redis", {}).get("status") == "passing",
            },
            "spotify": settings.has_spotify,
        },
        "spotify": {
            "connected": settings.has_spotify,
        },
        "downloads":   await _active_downloads(),
        "keep_alive":  _keep_alive_stats,
        "cron_jobs": [
            {
                "id":       j.id,
                "next_run": j.next_run_time.isoformat() if j.next_run_time else None,
            }
            for j in scheduler.get_jobs()
        ],
    })
    return JSONResponse(payload)


@app.get("/api/health/diag", tags=["health"])
async def health_diag(request: Request, _user: dict = Depends(get_current_user)):
    """Authenticated deep diagnostics: forces a fresh, bounded probe of every
    subsystem (DB ping latency, yt-dlp/ffmpeg versions, config validation)
    and returns recent error/latency metrics."""
    return await healthmod.diagnostics(request.headers.get("x-request-id", ""))


@app.get("/api/health/selftest", tags=["health"])
async def health_selftest(request: Request, _user: dict = Depends(get_current_user)):
    """Route-level self-test: drives a bounded, read-only request suite
    through the app's own ASGI stack (search, library, stream HEAD, job
    store, socket handshake, lyrics, categories) and reports per-route
    pass/fail with latency. Complements /api/health/diag, which checks
    dependencies — this checks that the routes built on them cooperate."""
    from app.core.selftest import run_selftest
    return await run_selftest(app)


@app.get("/api/version", tags=["version"])
async def version_info():
    return JSONResponse({
        "version":     VERSION,
        "name":        "Rheoson",
        "releaseDate": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    })


# ── Library aggregates ────────────────────────────────────────

@app.get("/api/library/featured", tags=["library"])
async def library_featured(
    limit: int = Query(10, ge=1, le=50),
    user: dict | None = Depends(get_optional_user),
):
    from app.routers.playlist_router import _load
    # Guest-first: an anonymous visitor has no playlists yet — an empty hero
    # beats a 401 wall in front of the whole home page.
    data = list(_load(user["sub"]).values())[:limit] if user else []
    return [
        {
            "id":         pl["id"],
            "title":      pl["title"],
            "subtitle":   f"{pl.get('trackCount', len(pl.get('tracks', [])))} songs",
            "artworkUrl": pl.get("artworkUrl"),
            "type":       "playlist",
        }
        for pl in data
    ]


@app.get("/api/library/albums", tags=["library"])
async def library_albums(_user: dict | None = Depends(get_optional_user)):
    from app.routers.track_router import _build_index
    idx  = await _build_index()
    seen: dict[str, dict] = {}
    for t in idx.values():
        key = t.get("album", {}).get("title") or ""
        if not key or key in seen:
            continue
        seen[key] = {
            "id":          t["album"].get("id") or key,
            "title":       t["album"]["title"],
            "artworkUrl":  t.get("artworkUrl"),
            "releaseYear": t["album"].get("releaseYear", 0),
            "trackCount":  sum(
                1 for x in idx.values()
                if x.get("album", {}).get("title") == key
            ),
            "artist": t["album"].get("artist", {}),
        }
    return list(seen.values())


@app.get("/api/library/artists", tags=["library"])
async def library_artists(_user: dict | None = Depends(get_optional_user)):
    from app.routers.track_router import _build_index
    idx  = await _build_index()
    seen: dict[str, dict] = {}
    for t in idx.values():
        artist = t.get("artist", {})
        aid    = artist.get("id") or artist.get("name") or ""
        if not aid or aid in seen:
            continue
        seen[aid] = {
            "id":         aid,
            "name":       artist.get("name", ""),
            "imageUrl":   artist.get("imageUrl", ""),
            "trackCount": sum(
                1 for x in idx.values()
                if (x.get("artist", {}).get("id") or x.get("artist", {}).get("name")) == aid
            ),
        }
    return list(seen.values())


@app.get("/api/library/albums/{album_id}", tags=["library"])
async def library_album_detail(
    album_id: str,
    name: str = Query("", description="Fallback match by album title"),
    _user: dict | None = Depends(get_optional_user),
):
    """Album detail page: cover + full track list.

    Remote YouTube Music albums (browse IDs like MPREb…) are served from
    ytmusicapi's get_album. Local library albums (md5-derived IDs or a
    ?name= fallback) are aggregated from the file index so the Album page
    works fully offline too.
    """
    from fastapi import HTTPException as _HTTP

    # 1) Remote browse — only when the id is not a plain hex local file id
    if album_id and not re.fullmatch(r"[0-9a-f]{1,32}", album_id):
        try:
            from app.services.ytmusic_service import get_album_with_content
            data = await get_album_with_content(album_id)
            if data.get("title"):
                return data
        except Exception:
            pass  # fall through to the local aggregate below

    # 2) Local library aggregate — match by album id, slugged title, or ?name=
    from app.routers.track_router import _build_index
    idx   = await _build_index()
    slugs = {}
    tracks: list[dict] = []
    for t in idx.values():
        alb     = t.get("album") or {}
        aid     = alb.get("id") or ""
        atitle  = alb.get("title") or ""
        if aid and aid == album_id:
            tracks.append(t)
        elif atitle:
            slug = _artist_slug(atitle)
            if slug == album_id or (name and atitle.lower() == name.lower()):
                tracks.append(t)
                slugs.setdefault(aid, atitle)

    if not tracks:
        raise _HTTP(status_code=404, detail="Album not found")

    first = tracks[0].get("album") or {}
    art   = next((t.get("artworkUrl", "") for t in tracks if t.get("artworkUrl")), "")
    try:
        year = int(first.get("releaseYear") or 0)
    except (ValueError, TypeError):
        year = 0
    tracks.sort(key=lambda t: (int((t.get("album") or {}).get("trackNumber") or 0), t.get("title", "").lower()))
    return {
        "id":          album_id,
        "title":       first.get("title", ""),
        "artworkUrl":  art,
        "releaseYear": year,
        "year":        year,
        "trackCount":  len(tracks),
        "artist":      first.get("artist", {}),
        "tracks":      tracks,
    }


# ── Artist detail ─────────────────────────────────────────────
# Full artist profile + top songs. Tries the YouTube Music artist browse
# first (covers remote artists and the full-player creator tab), then
# falls back to aggregating local library files by artist id/name so
# downloaded artists keep a page even with no network.

def _artist_slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+\s*", "-", name.strip().lower()).strip("-")


@app.get("/api/artists/{artist_id}", tags=["artists"])
async def artist_detail(
    artist_id: str,
    name: str = Query("", description="Fallback match by artist name"),
    _user: dict | None = Depends(get_optional_user),
):
    from fastapi import HTTPException as _HTTP

    # 1) YouTube Music browse (browse ids look like UCaBtyDC... or channel ids)
    if artist_id and artist_id != "unknown" and artist_id != "local":
        try:
            from app.services.ytmusic_service import get_artist_with_content
            data = await get_artist_with_content(artist_id)
            if data.get("name"):
                return data
        except Exception:
            pass  # fall through to the local aggregate below

    # 2) Local library aggregate — match by exact artist id, slugged name,
    #    or the explicit ?name= query the frontend sends for unknown ids.
    from app.routers.track_router import _build_index
    idx  = await _build_index()
    matches: list[dict] = []
    for t in idx.values():
        art    = t.get("artist") or {}
        aid    = art.get("id") or ""
        aname  = art.get("name") or ""
        if aid and aid == artist_id:
            matches.append(t)
        elif aname and (_artist_slug(aname) == artist_id or (name and aname.lower() == name.lower())):
            matches.append(t)
    if not matches:
        raise _HTTP(status_code=404, detail="Artist not found")

    first = matches[0].get("artist") or {}
    return {
        "id":               artist_id,
        "name":             first.get("name", ""),
        "imageUrl":         first.get("imageUrl", "") or matches[0].get("artworkUrl", ""),
        "genres":           first.get("genres", []),
        "description":      "",
        "subscribers":      "",
        "views":            "",
        "monthlyListeners": 0,
        "topTracks":        matches[:20],
        "albums":           [],
        "singles":          [],
        "related":          [],
    }
