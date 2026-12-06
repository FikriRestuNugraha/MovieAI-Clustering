import json

from api import main as api_main


def test_candidate_score_accepts_tmdb_extended_official_title() -> None:
    ranked, similarity = api_main._poster_candidate_score(
        "The French Dispatch (2021)",
        {
            "title": "The French Dispatch of the Liberty, Kansas Evening Sun",
            "release_date": "2021-10-21",
        },
    )
    assert similarity >= 0.70
    assert ranked >= 0.879


def test_curated_tmdb_id_lookup_returns_poster_when_year_and_media_match(monkeypatch, tmp_path) -> None:
    overrides = tmp_path / "poster_tmdb_overrides.json"
    overrides.write_text(
        json.dumps(
            {
                "version": 1,
                "matches": {
                    "IMDB_0116": {
                        "media": "movie",
                        "tmdb_id": 496243,
                        "year": 2019,
                        "canonical_title": "Parasite",
                        "search_aliases": ["Parasite"],
                    }
                },
            }
        ),
        encoding="utf-8",
    )
    monkeypatch.setattr(api_main, "POSTER_TMDB_OVERRIDES_PATH", overrides)
    api_main._load_poster_tmdb_overrides.cache_clear()
    api_main._tmdb_poster_by_id_lookup.cache_clear()
    api_main._tmdb_poster_lookup.cache_clear()
    requests_seen = []

    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {
                "id": 496243,
                "release_date": "2019-05-30",
                "poster_path": "/parasite.jpg",
            }

    def fake_get(url, params, headers, timeout):
        requests_seen.append(url)
        return FakeResponse()

    monkeypatch.setattr(api_main.requests, "get", fake_get)
    result = api_main._tmdb_poster_lookup(
        "Gisaengchung (2019)", "Movie", "test-token", source_id="IMDB_0116"
    )

    assert result == "https://image.tmdb.org/t/p/w500/parasite.jpg"
    assert requests_seen == [f"{api_main.TMDB_API_BASE}/movie/496243"]
    api_main._load_poster_tmdb_overrides.cache_clear()
    api_main._tmdb_poster_by_id_lookup.cache_clear()
    api_main._tmdb_poster_lookup.cache_clear()


def test_curated_tmdb_id_lookup_rejects_wrong_year(monkeypatch) -> None:
    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {
                "id": 496243,
                "release_date": "2020-01-01",
                "poster_path": "/wrong-year.jpg",
            }

    monkeypatch.setattr(api_main.requests, "get", lambda *args, **kwargs: FakeResponse())
    api_main._tmdb_poster_by_id_lookup.cache_clear()
    assert api_main._tmdb_poster_by_id_lookup("movie", 496243, 2019, "test-token") is None
    api_main._tmdb_poster_by_id_lookup.cache_clear()


def test_poster_endpoint_passes_source_id_to_tmdb_lookup(monkeypatch) -> None:
    monkeypatch.setenv("TMDB_BEARER_TOKEN", "test-token")
    # Isolate the live-lookup path from whichever records happen to be in the manifest.
    monkeypatch.setattr(api_main, "_load_poster_manifest", lambda: {})
    received = {}

    def fake_lookup(title, content_type, token, source_id=None):
        received["source_id"] = source_id
        return "https://image.tmdb.org/t/p/w500/parasite.jpg"

    monkeypatch.setattr(api_main, "_tmdb_poster_lookup", fake_lookup)
    response = api_main.app
    from fastapi.testclient import TestClient

    result = TestClient(response).get(
        "/api/poster",
        params={
            "source_id": "IMDB_0116",
            "title": "Gisaengchung (2019)",
            "content_type": "Movie",
        },
    )

    assert result.status_code == 200
    assert received["source_id"] == "IMDB_0116"
    assert result.json()["source"] == "live"
