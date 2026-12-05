from fastapi.testclient import TestClient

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
