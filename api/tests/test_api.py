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
                        "title": "The Time to Die",
                        "release_date": "2020-01-01",
                        "poster_path": "/wrong-poster.jpg",
                        "popularity": 100,
                    },
                    {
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
    assert response.json() == {"poster_url": None, "configured": False}


def test_poster_endpoint_uses_server_token(monkeypatch) -> None:
    monkeypatch.setenv("TMDB_BEARER_TOKEN", "test-token")
    monkeypatch.setattr(
        api_main,
        "_tmdb_poster_lookup",
        lambda title, content_type, token: "https://image.tmdb.org/t/p/w500/dune.jpg",
    )

    response = client.get(
        "/api/poster",
        params={"title": "Dune (2021)", "content_type": "Movie"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "poster_url": "https://image.tmdb.org/t/p/w500/dune.jpg",
        "configured": True,
    }
