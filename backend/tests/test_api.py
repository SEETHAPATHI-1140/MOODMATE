from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = "sqlite:///./test_moodmate.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-change-in-prod"
os.environ["SHOW_DEV_RESET_TOKEN"] = "true"

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def client():
    return TestClient(app)


def register_user(client: TestClient, name: str, email: str, password: str = "StrongPass123!"):
    resp = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_public_endpoints(client: TestClient):
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    help_resp = client.get("/api/emotions/help-resources")
    assert help_resp.status_code == 200
    assert len(help_resp.json()["resources"]) >= 3

    model_info = client.get("/api/emotions/model-info")
    assert model_info.status_code == 200
    assert "ready" in model_info.json()


def test_auth_register_login_forgot_reset_and_delete(client: TestClient):
    token, user = register_user(client, "Rahul", "rahul@example.edu")
    assert user["email"] == "rahul@example.edu"

    dup = client.post("/api/auth/register", json={"name": "Rahul 2", "email": "rahul@example.edu", "password": "Password123!"})
    assert dup.status_code == 409

    bad_login = client.post("/api/auth/login", json={"email": "rahul@example.edu", "password": "wrong"})
    assert bad_login.status_code == 401

    forgot = client.post("/api/auth/forgot-password", json={"email": "rahul@example.edu"})
    assert forgot.status_code == 200
    reset_token = forgot.json()["dev_reset_token"]

    reset = client.post("/api/auth/reset-password", json={"token": reset_token, "new_password": "NewStrongPassword99!"})
    assert reset.status_code == 200

    re_login = client.post("/api/auth/login", json={"email": "rahul@example.edu", "password": "NewStrongPassword99!"})
    assert re_login.status_code == 200

    # Complete student profile & verify auto-calculated age from DOB
    prof = client.put(
        "/api/auth/me",
        headers=auth_headers(token),
        json={
            "date_of_birth": "2006-05-15",
            "gender": "Male",
            "education_level": "College / Undergraduate (UG)",
            "institution": "RMK Engineering College",
            "department_or_grade": "B.Tech AI&DS — 1st Year",
            "primary_goal": "Manage exam & study stress",
            "profile_completed": True,
        },
    )
    assert prof.status_code == 200, prof.text
    prof_data = prof.json()
    assert prof_data["profile_completed"] is True
    assert prof_data["age"] >= 19
    assert prof_data["institution"] == "RMK Engineering College"

    # Export and delete
    exp = client.get("/api/auth/me/export", headers=auth_headers(token))
    assert exp.status_code == 200
    assert exp.json()["user"]["email"] == "rahul@example.edu"
    assert exp.json()["user"]["date_of_birth"] == "2006-05-15"

    delete = client.delete("/api/auth/me", headers=auth_headers(token))
    assert delete.status_code == 200

    me_after = client.get("/api/auth/me", headers=auth_headers(token))
    assert me_after.status_code == 401


def test_journal_crud_and_user_isolation(client: TestClient):
    token_a, _ = register_user(client, "Asha", "asha@example.edu")
    token_b, _ = register_user(client, "Bala", "bala@example.edu")

    create = client.post(
        "/api/journal",
        headers=auth_headers(token_a),
        json={"emotion": "Stress", "intensity": 4, "reason": "Maths exam", "reflection": "Splitting chapters helped."},
    )
    assert create.status_code == 201
    entry_id = create.json()["id"]

    # Bala cannot see, edit, or delete Asha's journal entry
    list_b = client.get("/api/journal", headers=auth_headers(token_b))
    assert list_b.status_code == 200
    assert list_b.json() == []

    edit_b = client.put(f"/api/journal/{entry_id}", headers=auth_headers(token_b), json={"reason": "Hacked"})
    assert edit_b.status_code == 404

    del_b = client.delete(f"/api/journal/{entry_id}", headers=auth_headers(token_b))
    assert del_b.status_code == 404

    # Asha can edit and delete
    edit_a = client.put(f"/api/journal/{entry_id}", headers=auth_headers(token_a), json={"emotion": "Relief"})
    assert edit_a.status_code == 200
    assert edit_a.json()["emotion"] == "Relief"

    del_a = client.delete(f"/api/journal/{entry_id}", headers=auth_headers(token_a))
    assert del_a.status_code == 200


def test_learning_quiz_progress_and_gamification(client: TestClient):
    token, _ = register_user(client, "Meera", "meera@example.edu")
    headers = auth_headers(token)

    # Complete an emotion card and a comparison
    c1 = client.post("/api/learning/complete", headers=headers, json={"activity_type": "emotion_card", "item_id": "frustration"})
    assert c1.status_code == 200
    assert c1.json()["points_awarded"] == 15

    # Repeating same card does not double-count points
    c1_dup = client.post("/api/learning/complete", headers=headers, json={"activity_type": "emotion_card", "item_id": "frustration"})
    assert c1_dup.json()["already_completed"] is True
    assert c1_dup.json()["points_awarded"] == 0

    # Fetch beginner quiz (no answer keys leaked!)
    qs = client.get("/api/learning/scenarios?level=beginner", headers=headers)
    assert qs.status_code == 200
    scenarios = qs.json()["scenarios"]
    assert "valid_answers" not in scenarios[0]

    submit = client.post(
        "/api/learning/quizzes/submit",
        headers=headers,
        json={
            "level": "beginner",
            "answers": [
                {"scenario_id": "beg-1", "selected_options": ["Disappointment"]},
                {"scenario_id": "beg-2", "selected_options": ["Gratitude"]},
                {"scenario_id": "beg-3", "selected_options": ["Anxiety"]},
                {"scenario_id": "beg-4", "selected_options": ["Relief"]},
            ],
        },
    )
    assert submit.status_code == 200
    res = submit.json()
    assert res["score"] == 4
    assert res["percentage"] == 100.0
    badge_ids = {b["id"] for b in res["new_badges"]}
    assert "emotion_expert" in badge_ids

    dash = client.get("/api/progress/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["summary"]["quizzes_completed"] == 1
    assert dash.json()["summary"]["points"] >= 55


def test_prediction_endpoint_when_model_ready(client: TestClient):
    token, _ = register_user(client, "Dev", "dev@example.edu")
    headers = auth_headers(token)
    info = client.get("/api/emotions/model-info").json()
    resp = client.post(
        "/api/emotions/predict",
        headers=headers,
        json={"text": "I am very worried about tomorrow's exam and feel nervous."},
    )
    if info["ready"]:
        assert resp.status_code == 201
        pred = resp.json()
        assert 0.0 <= pred["confidence_score"] <= 1.0
        assert len(pred["alternatives"]) >= 1
        assert pred["reply"]["message"]
        assert len(pred["reply"]["action_steps"]) >= 1
        # Follow-up reply endpoint works
        fu = client.post(
            f"/api/emotions/{pred['id']}/followup",
            headers=headers,
            json={"kind": "compare"},
        )
        assert fu.status_code == 200
        assert fu.json()["message"]
        # Free-text chatbot reply endpoint works and persists history
        chat = client.post(
            f"/api/emotions/{pred['id']}/chat",
            headers=headers,
            json={"message": "I only have 2 hours left and I am scared I will blank out."},
        )
        assert chat.status_code == 201
        chat_data = chat.json()
        assert chat_data["user_message"]["role"] == "user"
        assert chat_data["assistant_message"]["role"] == "assistant"
        assert chat_data["assistant_message"]["content"]
        hist = client.get("/api/emotions/history", headers=headers).json()
        matched = next(h for h in hist if h["id"] == pred["id"])
        assert len(matched["chat_messages"]) >= 4
        # User can correct predicted emotion and reply updates
        corr = client.put(
            f"/api/emotions/{pred['id']}/correct",
            headers=headers,
            json={"corrected_emotion": "Anxiety"},
        )
        assert corr.status_code == 200
        assert corr.json()["corrected_emotion"] == "Anxiety"
        assert "Anxiety" in corr.json()["reply"]["title"]
        mgmt_rec = corr.json()["management_recommendation"]
        assert mgmt_rec is not None
        assert mgmt_rec["primary_activity"]["link"] == "/manage?activity=box-breathing"
        assert mgmt_rec["mood_booster"]
        # Positive emotions should not trigger a distress management banner
        corr_happy = client.put(
            f"/api/emotions/{pred['id']}/correct",
            headers=headers,
            json={"corrected_emotion": "Happiness"},
        )
        assert corr_happy.status_code == 200
        assert corr_happy.json()["management_recommendation"] is None
    else:
        assert resp.status_code == 503


def test_spaced_repetition_and_sample_journey(client: TestClient):
    token, _ = register_user(client, "Priya", "priya@example.edu")
    headers = auth_headers(token)

    # Deliberately miss beg-3 (fear-vs-anxiety) to verify it queues for review today
    submit = client.post(
        "/api/learning/quizzes/submit",
        headers=headers,
        json={
            "level": "beginner",
            "answers": [
                {"scenario_id": "beg-1", "selected_options": ["Disappointment"]},
                {"scenario_id": "beg-2", "selected_options": ["Gratitude"]},
                {"scenario_id": "beg-3", "selected_options": ["Relief"]},
                {"scenario_id": "beg-4", "selected_options": ["Relief"]},
            ],
        },
    )
    assert submit.status_code == 200
    assert submit.json()["score"] == 3

    due = client.get("/api/learning/reviews/due", headers=headers)
    assert due.status_code == 200
    due_slugs = {item["pair_slug"] for item in due.json()["due"]}
    assert "fear-vs-anxiety" in due_slugs

    done = client.post(
        "/api/learning/reviews/complete",
        headers=headers,
        json={"pair_slug": "fear-vs-anxiety", "confident": True},
    )
    assert done.status_code == 200
    assert done.json()["points_awarded"] == 10

    due_after = client.get("/api/learning/reviews/due", headers=headers)
    assert due_after.json()["due_count"] == 0

    # Sample journey loader adds 4 labelled entries and avoids duplicating on repeat call
    s1 = client.post("/api/progress/load-sample-journey", headers=headers)
    assert s1.status_code == 200
    assert s1.json()["added_entries"] == 4
    s2 = client.post("/api/progress/load-sample-journey", headers=headers)
    assert s2.json()["added_entries"] == 0


def test_audio_emotion_endpoint(client: TestClient):
    info = client.get("/api/audio/model-info")
    assert info.status_code == 200
    assert info.json()["ready"] is True

    token, _ = register_user(client, "Kiran", "kiran@example.edu")
    headers = auth_headers(token)

    # Reject non-WAV uploads cleanly
    bad = client.post(
        "/api/audio/predict",
        headers=headers,
        files={"file": ("bad.txt", b"not a wav file", "text/plain")},
    )
    assert bad.status_code == 400

    # Generate a valid 1-second synthetic 16 kHz PCM WAV (440 Hz tone)
    import io, math, struct, wave
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        samples = [int(16000 * math.sin(2 * math.pi * 220 * i / 16000)) for i in range(16000)]
        wf.writeframes(struct.pack("<" + "h" * len(samples), *samples))

    ok = client.post(
        "/api/audio/predict",
        headers=headers,
        files={"file": ("tone.wav", buf.getvalue(), "audio/wav")},
    )
    assert ok.status_code == 200, ok.text
    data = ok.json()
    assert 0.0 <= data["confidence_score"] <= 1.0
    assert len(data["alternatives"]) >= 3
    assert data["reply"]["message"]
