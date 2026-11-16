"""Typing the API's own address answers JSON.

The deployment has two Render services: this API and the static SPA. The SPA's
catch-all route answers `/api/*` with `index.html` and HTTP 200, so a typed API
URL can look like a working page while returning the wrong thing entirely. The
two hosts are separated now (the app calls the API origin directly, and the SPA
redirects `/api/*` at it), and these tests pin the API's half: a bare URL is a
JSON service card, not a 307 to the docs.
"""

from __future__ import annotations

import pytest


@pytest.mark.asyncio
async def test_the_api_root_is_json(client_anon):
    res = await client_anon.get("/")

    assert res.status_code == 200
    assert res.headers["content-type"].startswith("application/json")
    body = res.json()
    assert body["service"] == "rheoson-api"
    assert body["version"]
    assert body["health"] == "/api/health"
    assert body["api"] == "https://rheoson-api.onrender.com"
    assert body["frontend"] == "https://rheoson.onrender.com"
    assert "spotify_import" in body["endpoints"]


@pytest.mark.asyncio
@pytest.mark.parametrize("path", ["/api", "/api/"])
async def test_the_api_index_is_json_too(client_anon, path):
    """Both spellings answer directly — no redirect to chase in a URL bar."""
    res = await client_anon.get(path)

    assert res.status_code == 200
    assert res.headers["content-type"].startswith("application/json")
    assert res.json()["service"] == "rheoson-api"


@pytest.mark.asyncio
async def test_the_spotify_import_route_is_advertised(client_anon):
    body = (await client_anon.get("/")).json()

    assert body["endpoints"]["spotify_import"] == "/api/downloads/spotify"


@pytest.mark.asyncio
async def test_the_card_leads_with_identity_and_liveness(client_anon):
    """Order is part of the contract: a person skimming this page must hit
    version, status and the services block before anything else."""
    body = (await client_anon.get("/")).json()
    keys = list(body)

    assert keys[:5] == ["service", "name", "version", "status", "message"]
    assert "runtime" in body and "services" in body and "activity" in body
    assert body["services"]["database"] in (True, False)
    assert "canDownload" in body["services"]["tools"]
    assert keys.index("startHere") < keys.index("endpoints") < keys.index("routes")


@pytest.mark.asyncio
async def test_every_route_the_app_calls_is_visible(client_anon):
    """The route table is generated, so it can never drift from the app."""
    body = (await client_anon.get("/")).json()
    routes = body["routes"]

    for area in ("search", "stream", "tracks", "downloads", "playlists", "auth"):
        assert area in routes, f"{area} missing from the route card"

    flat = [entry for group in routes.values() for entry in group]
    assert len(flat) >= 90, f"only {len(flat)} routes listed — schema not built?"
    assert all({"method", "path", "summary"} <= set(entry) for entry in flat)
    assert any(entry["path"] == "/api/stream/{track_id}/audio" for entry in flat)


@pytest.mark.asyncio
async def test_the_card_leaks_no_configuration_secrets(client_anon):
    """Anonymous route: booleans and public URLs only."""
    raw = (await client_anon.get("/")).text

    for needle in ("sk_", "MONGODB_URL", "mongodb://", "SECRET", "CLERK_SECRET"):
        assert needle not in raw
