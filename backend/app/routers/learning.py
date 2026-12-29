from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.content import COMPARISONS, EMOTIONS_CATALOG, SCENARIOS
from app.database import get_db
from app.gamification import award_points_and_update_streak
from app.models import LearningActivity, QuizResult, ReviewItem, User
from app.schemas import CompleteActivityRequest, QuizSubmitRequest

router = APIRouter(prefix="/api/learning", tags=["Learning & Quizzes"])

COMPARISON_BY_ID = {c["id"]: c for c in COMPARISONS}
LEITNER_DAYS = {1: 0, 2: 3, 3: 7, 4: 14}

# Maps each quiz scenario to the confusable-pair lesson it reinforces.
SCENARIO_PAIR_MAP = {
    "beg-1": "sadness-vs-disappointment",
    "beg-2": "happiness-vs-excitement",
    "beg-3": "fear-vs-anxiety",
    "beg-4": "happiness-vs-excitement",
    "int-1": "anger-vs-frustration",
    "int-2": "anger-vs-frustration",
    "int-3": "embarrassment-vs-remorse",
    "int-4": "embarrassment-vs-remorse",
    "adv-1": "fear-vs-anxiety",
    "adv-2": "sadness-vs-disappointment",
    "adv-3": "stress-vs-anxiety",
    "adv-4": "fear-vs-anxiety",
    "pre-1": "anger-vs-frustration",
    "pre-2": "embarrassment-vs-remorse",
    "pre-3": "happiness-vs-excitement",
    "post-1": "anger-vs-frustration",
    "post-2": "embarrassment-vs-remorse",
    "post-3": "happiness-vs-excitement",
}


class ReviewCompleteRequest(BaseModel):
    pair_slug: str
    confident: bool = True


def _update_review_item(db: Session, user_id: int, pair_slug: str, correct: bool) -> None:
    if pair_slug not in COMPARISON_BY_ID:
        return
    item = db.scalar(
        select(ReviewItem).where(ReviewItem.user_id == user_id, ReviewItem.pair_slug == pair_slug)
    )
    today = date.today()
    now = datetime.now(timezone.utc)
    if item is None:
        box = 2 if correct else 1
        days = LEITNER_DAYS[box] if correct else 0
        db.add(
            ReviewItem(
                user_id=user_id,
                pair_slug=pair_slug,
                box_level=box,
                next_review_date=(today + timedelta(days=days)).isoformat(),
                correct_count=1 if correct else 0,
                miss_count=0 if correct else 1,
                last_reviewed_at=now,
            )
        )
        db.flush()
    else:
        if correct:
            item.box_level = min(4, item.box_level + 1)
            item.correct_count += 1
            item.next_review_date = (today + timedelta(days=LEITNER_DAYS[item.box_level])).isoformat()
        else:
            item.box_level = 1
            item.miss_count += 1
            item.next_review_date = today.isoformat()
        item.last_reviewed_at = now


@router.get("/emotions")
def list_emotions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    completed_ids = set(
        db.scalars(
            select(LearningActivity.item_id).where(
                LearningActivity.user_id == current_user.id,
                LearningActivity.activity_type == "emotion_card",
            )
        ).all()
    )
    items = [{**e, "completed": e["id"] in completed_ids} for e in EMOTIONS_CATALOG]
    return {"emotions": items, "completed_count": len(completed_ids), "total_count": len(EMOTIONS_CATALOG)}


@router.get("/comparisons")
def list_comparisons(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    completed_ids = set(
        db.scalars(
            select(LearningActivity.item_id).where(
                LearningActivity.user_id == current_user.id,
                LearningActivity.activity_type == "comparison",
            )
        ).all()
    )
    items = [{**c, "completed": c["id"] in completed_ids} for c in COMPARISONS]
    return {"comparisons": items, "completed_count": len(completed_ids), "total_count": len(COMPARISONS)}


@router.post("/complete")
def complete_activity(
    payload: CompleteActivityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    existing = db.scalar(
        select(LearningActivity).where(
            LearningActivity.user_id == current_user.id,
            LearningActivity.activity_type == payload.activity_type,
            LearningActivity.item_id == payload.item_id,
        )
    )
    if existing is not None:
        return {
            "already_completed": True,
            "points_awarded": 0,
            "total_points": current_user.points,
            "new_badges": [],
        }

    db.add(
        LearningActivity(
            user_id=current_user.id,
            activity_type=payload.activity_type,
            item_id=payload.item_id,
            score=payload.score,
        )
    )
    pts = {"emotion_card": 15, "comparison": 20, "management": 15}.get(payload.activity_type, 10)
    new_badges = award_points_and_update_streak(db, current_user, pts)
    db.commit()
    db.refresh(current_user)
    return {
        "already_completed": False,
        "points_awarded": pts,
        "total_points": current_user.points,
        "new_badges": new_badges,
    }


@router.get("/scenarios")
def get_scenarios(
    level: str = Query(default="beginner"),
    _current_user: User = Depends(get_current_user),
) -> dict:
    valid_levels = {"beginner", "intermediate", "advanced", "pre_check", "post_check"}
    if level not in valid_levels:
        raise HTTPException(status_code=400, detail=f"Invalid level. Choose one of: {sorted(valid_levels)}")
    # Omit answer keys when fetching questions so students reflect honestly before submitting!
    items = [
        {
            "id": s["id"],
            "level": s["level"],
            "prompt": s["prompt"],
            "question": s["question"],
            "options": s["options"],
            "multi_select": len(s["valid_answers"]) > 1,
        }
        for s in SCENARIOS
        if s["level"] == level
    ]
    return {"level": level, "scenarios": items}


@router.post("/quizzes/submit")
def submit_quiz(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    scenario_map = {s["id"]: s for s in SCENARIOS if s["level"] == payload.level}
    if not scenario_map:
        raise HTTPException(status_code=400, detail="No scenarios found for this level.")

    feedback = []
    score = 0
    total = len(scenario_map)

    answer_by_id = {a.scenario_id: a.selected_options for a in payload.answers}
    for sid, scenario in scenario_map.items():
        selected = answer_by_id.get(sid, [])
        selected_set = {x.strip() for x in selected}
        valid_set = set(scenario["valid_answers"])

        # Fair multi-answer check: full credit if at least one valid answer chosen and no distractors,
        # or exact match for single-answer questions.
        is_exact = selected_set == valid_set
        is_plausible = bool(selected_set & valid_set) and len(selected_set - valid_set) == 0
        correct = is_exact or is_plausible
        if correct:
            score += 1

        pair_slug = SCENARIO_PAIR_MAP.get(sid)
        if pair_slug:
            _update_review_item(db, current_user.id, pair_slug, correct)

        feedback.append(
            {
                "scenario_id": sid,
                "prompt": scenario["prompt"],
                "selected_options": sorted(selected_set),
                "valid_answers": scenario["valid_answers"],
                "correct": correct,
                "exact_match": is_exact,
                "explanation": scenario["explanation"],
                "multi_emotion_note": scenario["multi_emotion_note"],
                "tip": scenario["tip"],
            }
        )

    percentage = round((score / max(total, 1)) * 100.0, 1)
    quiz_row = QuizResult(
        user_id=current_user.id,
        level=payload.level,
        score=score,
        total_questions=total,
        percentage=percentage,
        answers_json=json.dumps(feedback),
    )
    db.add(quiz_row)

    points_awarded = 20 + (score * 5)
    new_badges = award_points_and_update_streak(db, current_user, points_awarded)
    db.commit()
    db.refresh(quiz_row)
    db.refresh(current_user)

    return {
        "id": quiz_row.id,
        "level": payload.level,
        "score": score,
        "total_questions": total,
        "percentage": percentage,
        "points_awarded": points_awarded,
        "total_points": current_user.points,
        "new_badges": new_badges,
        "feedback": feedback,
    }


@router.get("/reviews/due")
def get_due_reviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Returns confusable-pair lessons scheduled for spaced-repetition review today."""
    today_iso = date.today().isoformat()
    rows = db.scalars(
        select(ReviewItem)
        .where(ReviewItem.user_id == current_user.id)
        .order_by(ReviewItem.next_review_date)
    ).all()

    due = []
    upcoming = []
    for r in rows:
        pair = COMPARISON_BY_ID.get(r.pair_slug)
        if not pair:
            continue
        payload = {
            "pair_slug": r.pair_slug,
            "title": pair["title"],
            "left": pair["left"],
            "right": pair["right"],
            "key_difference": pair["key_difference"],
            "box_level": r.box_level,
            "next_review_date": r.next_review_date,
            "correct_count": r.correct_count,
            "miss_count": r.miss_count,
        }
        if r.next_review_date <= today_iso:
            due.append(payload)
        else:
            upcoming.append(payload)

    return {"today": today_iso, "due_count": len(due), "due": due, "upcoming": upcoming}


@router.post("/reviews/complete")
def complete_review(
    payload: ReviewCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if payload.pair_slug not in COMPARISON_BY_ID:
        raise HTTPException(status_code=404, detail="Comparison pair not found.")
    _update_review_item(db, current_user.id, payload.pair_slug, payload.confident)
    pts = 10 if payload.confident else 5
    new_badges = award_points_and_update_streak(db, current_user, pts)
    db.commit()
    db.refresh(current_user)
    return {
        "pair_slug": payload.pair_slug,
        "points_awarded": pts,
        "total_points": current_user.points,
        "new_badges": new_badges,
    }


@router.get("/quizzes/history")
def quiz_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = db.scalars(
        select(QuizResult)
        .where(QuizResult.user_id == current_user.id)
        .order_by(desc(QuizResult.completed_at))
        .limit(30)
    ).all()
    return [
        {
            "id": r.id,
            "level": r.level,
            "score": r.score,
            "total_questions": r.total_questions,
            "percentage": r.percentage,
            "completed_at": r.completed_at.isoformat(),
        }
        for r in rows
    ]
