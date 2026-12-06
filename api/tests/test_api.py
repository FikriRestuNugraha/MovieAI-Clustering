from api.build_poster_manifest import omdb_poster as build_omdb_poster
from fastapi.testclient import TestClient
from api import main as api_main
from api.main import app, load_store


client = TestClient(app)


def setup_module() -> None:
    load_store.cache_clear()


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_dashboard_uses_research_dataset() -> None:
    response = client.get("/api/dashboard")
    assert response.status_code == 200
    payload = response.json()
    assert payload["summary"]["total_titles"] == 4563
    assert payload["summary"]["feature_count"] == 53
    assert payload["summary"]["cluster_count"] == 3
    assert sum(item["count"] for item in payload["clusters"]["hierarchical"]) == 4563


def test_catalog_filters_and_paginates() -> None:
    response = client.get("/api/catalog", params={"type": "Movie", "limit": 10, "offset": 0})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] > 0
    assert len(payload["items"]) == 10
    assert all(item["content_type"] == "Movie" for item in payload["items"])


def test_catalog_hierarchical_filter_uses_hierarchical_labels() -> None:
    response = client.get(
        "/api/catalog",
        params={"algorithm": "hierarchical", "cluster": 1, "limit": 100},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["algorithm"] == "hierarchical"
    assert payload["total"] > 0
    assert all(item["cluster_hierarchical"] == 1 for item in payload["items"])


def test_comparison_contains_validated_metrics() -> None:
    response = client.get("/api/comparison")
    assert response.status_code == 200
    payload = response.json()
    assert payload["k"] == 3
    assert abs(payload["adjusted_rand_index"] - 0.729556) < 0.00001
    assert payload["metrics"]["kmeans"]["silhouette"] > payload["metrics"]["hierarchical"]["silhouette"]


def test_recommendations_stay_in_selected_cluster() -> None:
    response = client.get("/api/recommendations/IMDB_0001", params={"algorithm": "hierarchical", "limit": 5})
    assert response.status_code == 200
    payload = response.json()
    assert payload["source"]["source_id"] == "IMDB_0001"
    assert len(payload["items"]) <= 5
    assert all(item["cluster_hierarchical"] == payload["cluster"] for item in payload["items"])
    assert all(item["source_id"] != "IMDB_0001" for item in payload["items"])


def test_unknown_movie_returns_404() -> None:
    response = client.get("/api/movies/NOT_FOUND")
    assert response.status_code == 404



def test_tmdb_poster_lookup_selects_best_matching_result(monkeypatch) -> None:
    api_main._tmdb_poster_lookup.cache_clear()
    requested = {}

    class FakeResponse:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {
                "results": [
                    {
                        "id": 370171,
                        "title": "The Time to Die",
                        "release_date": "2020-01-01",
                        "poster_path": "/wrong-poster.jpg",
                        "popularity": 100,
                    },
                    {
                        "id": 370172,
                        "title": "No Time to Die",
                        "release_date": "2021-10-08",
                        "poster_path": "/correct-poster.jpg",
                        "popularity": 10,
                    },
                ]
            }

    def fake_get(url, params, headers, timeout):
        requested["url"] = url
        requested["params"] = params
        requested["headers"] = headers
        return FakeResponse()

    monkeypatch.setattr(api_main.requests, "get", fake_get)
    result = api_main._tmdb_poster_lookup("No Time to Die (2021)", "Movie", "test-token")
    api_main._tmdb_poster_lookup.cache_clear()

    assert requested["url"].endswith("/search/movie")
    assert requested["params"]["query"] == "No Time to Die"
    assert result == "https://image.tmdb.org/t/p/w500/correct-poster.jpg"


def test_tmdb_series_poster_uses_tv_search(monkeypatch) -> None:
    api_main._tmdb_poster_lookup.cache_clear()
    requested = {}

    class FakeResponse:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {
                "results": [
                    {
                        "id": 97546,
                        "name": "Ted Lasso",
                        "first_air_date": "2020-10-01",
                        "poster_path": "/ted-lasso.jpg",
                        "popularity": 20,
                    }
                ]
            }

    def fake_get(url, params, headers, timeout):
        requested["url"] = url
        return FakeResponse()

    monkeypatch.setattr(api_main.requests, "get", fake_get)
    result = api_main._tmdb_poster_lookup("Ted Lasso (2021)", "Series", "test-token")
    api_main._tmdb_poster_lookup.cache_clear()

    assert requested["url"].endswith("/search/tv")
    assert result == "https://image.tmdb.org/t/p/w500/ted-lasso.jpg"


def test_poster_endpoint_reports_missing_token(monkeypatch) -> None:
    monkeypatch.delenv("TMDB_BEARER_TOKEN", raising=False)

    response = client.get(
        "/api/poster",
        params={"title": "Dune (2021)", "content_type": "Movie"},
    )

    assert response.status_code == 200
    assert response.json() == {"poster_url": None, "provider": None, "source": "not_found", "configured": False}


def test_poster_endpoint_uses_server_token(monkeypatch) -> None:
    monkeypatch.setenv("TMDB_BEARER_TOKEN", "test-token")
    monkeypatch.setattr(
        api_main,
        "_tmdb_poster_lookup",
        lambda title, content_type, token, source_id=None: "https://image.tmdb.org/t/p/w500/dune.jpg",
    )

    response = client.get(
        "/api/poster",
        params={"title": "Dune (2021)", "content_type": "Movie"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "poster_url": "https://image.tmdb.org/t/p/w500/dune.jpg",
        "provider": "TMDB",
        "source": "live",
        "configured": True,
    }



def test_omdb_poster_lookup_uses_title_year_and_media_type(monkeypatch) -> None:
    api_main._omdb_poster_lookup.cache_clear()
    requested = {}

    class FakeResponse:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {"Response": "True", "Poster": "https://img.example/dune.jpg"}

    def fake_get(url, params, timeout):
        requested["url"] = url
        requested["params"] = params
        return FakeResponse()

    monkeypatch.setattr(api_main.requests, "get", fake_get)
    result = api_main._omdb_poster_lookup("Dune (2021)", "Movie", "test-key")
    api_main._omdb_poster_lookup.cache_clear()

    assert requested["url"] == "https://www.omdbapi.com/"
    assert requested["params"]["t"] == "Dune"
    assert requested["params"]["y"] == "2021"
    assert requested["params"]["type"] == "movie"
    assert result == "https://img.example/dune.jpg"


def test_poster_endpoint_uses_manifest_before_external_apis(monkeypatch, tmp_path) -> None:
    manifest = tmp_path / "poster_manifest.csv"
    manifest.write_text(
        "source_id,poster_url,provider,status\nIMDB_0001,https://img.example/a.jpg,TMDB,found\n",
        encoding="utf-8",
    )
    monkeypatch.setattr(api_main, "POSTER_MANIFEST_PATH", manifest)
    api_main._load_poster_manifest.cache_clear()
    monkeypatch.delenv("TMDB_BEARER_TOKEN", raising=False)
    monkeypatch.delenv("OMDB_API_KEY", raising=False)

    response = client.get(
        "/api/poster",
        params={"source_id": "IMDB_0001", "title": "Any title", "content_type": "Movie"},
    )

    api_main._load_poster_manifest.cache_clear()
    assert response.status_code == 200
    assert response.json()["poster_url"] == "https://img.example/a.jpg"
    assert response.json()["source"] == "manifest"


def test_poster_endpoint_falls_back_to_omdb(monkeypatch) -> None:
    monkeypatch.delenv("TMDB_BEARER_TOKEN", raising=False)
    monkeypatch.setenv("OMDB_API_KEY", "test-key")
    monkeypatch.setattr(api_main, "_omdb_poster_lookup", lambda title, content_type, key: "https://img.example/fallback.jpg")

    response = client.get(
        "/api/poster",
        params={"title": "Dune (2021)", "content_type": "Movie"},
    )

    assert response.status_code == 200
    assert response.json()["poster_url"] == "https://img.example/fallback.jpg"
    assert response.json()["provider"] == "OMDb"
def test_omdb_poster_lookup_retries_without_year(monkeypatch):
    api_main._omdb_poster_lookup.cache_clear()
    calls = []

    class FakeResponse:
        def __init__(self, payload):
            self.payload = payload

        def raise_for_status(self):
            pass

        def json(self):
            return self.payload

    responses = [
        {"Response": "False", "Error": "Movie not found!"},
        {"Response": "True", "Poster": "https://img.example/dune.jpg"},
    ]

    def fake_get(url, params, timeout):
        calls.append(params.copy())
        return FakeResponse(responses[len(calls) - 1])

    monkeypatch.setattr(api_main.requests, "get", fake_get)

    result = api_main._omdb_poster_lookup(
        "Dune (2021)", "Movie", "test-key"
    )
    api_main._omdb_poster_lookup.cache_clear()

    assert result == "https://img.example/dune.jpg"
    assert len(calls) == 2
    assert calls[0]["y"] == "2021"
    assert "y" not in calls[1]


def test_manifest_omdb_poster_retries_without_year(monkeypatch):
    calls = []

    class FakeResponse:
        def __init__(self, payload):
            self.payload = payload

        def raise_for_status(self):
            pass

        def json(self):
            return self.payload

    responses = [
        {"Response": "False", "Error": "Movie not found!"},
        {"Response": "True", "Poster": "https://img.example/dune.jpg"},
    ]

    def fake_get(url, params, timeout):
        calls.append(params.copy())
        return FakeResponse(responses[len(calls) - 1])

    monkeypatch.setattr(api_main.requests, "get", fake_get)

    result = build_omdb_poster(
        "Dune (2021)", "Movie", "test-key"
    )

    assert result == "https://img.example/dune.jpg"
    assert len(calls) == 2
    assert calls[0]["y"] == "2021"
    assert "y" not in calls[1]