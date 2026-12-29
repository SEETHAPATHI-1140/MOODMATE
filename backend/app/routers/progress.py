from __future__ import annotations

from collections import Counter, defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.content import COMPARISONS, EMOTIONS_CATALOG, MANAGEMENT_ACTIVITIES
from app.database import get_db
from app.gamification import BADGE_CATALOG, award_points_and_update_streak, compute_level, evaluate_badges
from app.models import Achievement, EmotionPrediction, JournalEntry, LearningActivity, QuizResult, ReviewItem, User

router = APIRouter(prefix="/api/progress", tags=["Progress & Gamification"])


@router.get("/dashboard")
def get_dashboard_progress(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    evaluate_badges(db, current_user)
    db.commit()

    activities = db.scalars(
        select(LearningActivity).where(LearningActivity.user_id == current_user.id)
    ).all()
    quizzes = db.scalars(
        select(QuizResult)
        .where(QuizResult.user_id == current_user.id)
        .order_by(QuizResult.completed_at)
    ).all()
    journals = db.scalars(
        select(JournalEntry)
        .where(JournalEntry.user_id == current_user.id)
        .order_by(desc(JournalEntry.entry_date))
    ).all()
    predictions = db.scalars(
        select(EmotionPrediction)
        .where(EmotionPrediction.user_id == current_user.id)
        .order_by(desc(EmotionPrediction.created_at))
    ).all()
    achievements = db.scalars(
        select(Achievement).where(Achievement.user_id == current_user.id)
    ).all()
    today_iso = date.today().isoformat()
    due_reviews = db.scalars(
        select(ReviewItem).where(
            ReviewItem.user_id == current_user.id,
            ReviewItem.next_review_date <= today_iso,
        )
    ).all()
    comparison_map = {c["id"]: c for c in COMPARISONS}

    emotion_cards_done = sum(1 for a in activities if a.activity_type == "emotion_card")
    comparisons_done = sum(1 for a in activities if a.activity_type == "comparison")
    management_done = sum(1 for a in activities if a.activity_type == "management")

    # Combine recorded journal emotions + user-corrected/predicted emotions for trend charts
    emotion_counter: Counter[str] = Counter()
    weekly_counts: dict[str, int] = defaultdict(int)
    monthly_counts: dict[str, int] = defaultdict(int)

    today = date.today()
    last_7_days = [(today - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
    last_30_days_set = {(today - timedelta(days=i)).isoformat() for i in range(30)}

    for j in journals:
        emotion_counter[j.emotion] += 1
        if j.entry_date in last_7_days:
            weekly_counts[j.entry_date] += 1
        if j.entry_date in last_30_days_set:
            week_bucket = f"W{4 - min(3, (today - date.fromisoformat(j.entry_date)).days // 7)}"
            monthly_counts[week_bucket] += 1

    for p in predictions:
        label = p.corrected_emotion or p.predicted_emotion
        emotion_counter[label] += 1
        p_date = p.created_at.date().isoformat()
        if p_date in last_7_days:
            weekly_counts[p_date] += 1
        if p_date in last_30_days_set:
            week_bucket = f"W{4 - min(3, (today - p.created_at.date()).days // 7)}"
            monthly_counts[week_bucket] += 1

    weekly_trend = [
        {
            "date": d,
            "label": date.fromisoformat(d).strftime("%a"),
            "entries": weekly_counts.get(d, 0),
        }
        for d in last_7_days
    ]

    monthly_trend = [
        {"period": f"Week {i}", "activities": monthly_counts.get(f"W{i}", 0)}
        for i in range(1, 5)
    ]

    top_emotions = [
        {"emotion": name, "count": count}
        for name, count in emotion_counter.most_common(7)
    ]

    quiz_trend = [
        {
            "id": q.id,
            "level": q.level,
            "label": f"{q.level.replace('_', ' ').title()} ({q.completed_at.strftime('%b %d')})",
            "score": q.score,
            "total": q.total_questions,
            "percentage": q.percentage,
        }
        for q in quizzes[-10:]
    ]

    pre_check = next((q for q in quizzes if q.level == "pre_check"), None)
    post_check = next((q for q in reversed(quizzes) if q.level == "post_check"), None)

    avg_quiz = round(sum(q.percentage for q in quizzes) / len(quizzes), 1) if quizzes else 0.0
    level_num, level_title, next_threshold = compute_level(current_user.points)

    unlocked_map = {a.badge_id: a.achieved_at.isoformat() for a in achievements}
    badges = [
        {
            **b,
            "unlocked": b["id"] in unlocked_map,
            "achieved_at": unlocked_map.get(b["id"]),
        }
        for b in BADGE_CATALOG
    ]

    return {
        "disclaimer": "Emotion patterns reflect what you chose to log or check—they are for self-reflection only, never a medical diagnosis.",
        "summary": {
            "points": current_user.points,
            "level": level_num,
            "level_title": level_title,
            "next_level_points": next_threshold,
            "current_streak": current_user.current_streak,
            "longest_streak": current_user.longest_streak,
            "total_learning_activities": len(activities) + len(quizzes),
            "emotion_cards_completed": emotion_cards_done,
            "emotion_cards_total": len(EMOTIONS_CATALOG),
            "comparisons_completed": comparisons_done,
            "comparisons_total": len(COMPARISONS),
            "management_completed": management_done,
            "management_total": len(MANAGEMENT_ACTIVITIES),
            "predictions_count": len(predictions),
            "journal_count": len(journals),
            "quizzes_completed": len(quizzes),
            "avg_quiz_score": avg_quiz,
            "due_reviews_count": len(due_reviews),
            "unlocked_badges_count": len(unlocked_map),
            "total_badges_count": len(BADGE_CATALOG),
        },
        "due_reviews": [
            {
                "pair_slug": r.pair_slug,
                "title": comparison_map[r.pair_slug]["title"],
                "left": comparison_map[r.pair_slug]["left"],
                "right": comparison_map[r.pair_slug]["right"],
                "box_level": r.box_level,
                "miss_count": r.miss_count,
            }
            for r in due_reviews
            if r.pair_slug in comparison_map
        ],
        "skill_comparison": {
            "pre_check": {"score": pre_check.score, "total": pre_check.total_questions, "percentage": pre_check.percentage}
            if pre_check
            else None,
            "post_check": {"score": post_check.score, "total": post_check.total_questions, "percentage": post_check.percentage}
            if post_check
            else None,
        },
        "top_emotions": top_emotions,
        "weekly_trend": weekly_trend,
        "monthly_trend": monthly_trend,
        "quiz_trend": quiz_trend,
        "badges": badges,
        "recent_journal": [
            {
                "id": j.id,
                "emotion": j.emotion,
                "reason": j.reason,
                "entry_date": j.entry_date,
            }
            for j in journals[:4]
        ],
        "recent_predictions": [
            {
                "id": p.id,
                "emotion": p.corrected_emotion or p.predicted_emotion,
                "confidence": p.confidence_score,
                "created_at": p.created_at.isoformat(),
            }
            for p in predictions[:4]
        ],
    }


@router.post("/load-sample-journey")
def load_sample_journey(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """
    Optional opt-in helper for faculty/project demos (inspired by Rahul's example in the
    MoodMate Project Explanation PDF). Never runs automatically on new accounts.
    """
    today = date.today()
    existing_reasons = set(
        db.scalars(select(JournalEntry.reason).where(JournalEntry.user_id == current_user.id)).all()
    )
    samples = [
        ("Stress", 4, "[Sample] Tomorrow's examination pressure", "Split the syllabus into 3 small 20-minute chunks and tried box breathing.", 3),
        ("Happiness", 4, "[Sample] Spending time with friends", "Laughing over lunch helped lower exam tension.", 2),
        ("Disappointment", 3, "[Sample] Lower marks than expected", "Reviewed the difference between disappointment and sadness; listed 2 topics to revisit.", 1),
        ("Relief", 4, "[Sample] Completed preparation", "Finished my final revision checklist and got proper sleep.", 0),
    ]
    added = 0
    for emotion, intensity, reason, reflection, days_ago in samples:
        if reason not in existing_reasons:
            db.add(
                JournalEntry(
                    user_id=current_user.id,
                    emotion=emotion,
                    intensity=intensity,
                    reason=reason,
                    reflection=reflection,
                    entry_date=(today - timedelta(days=days_ago)).isoformat(),
                )
            )
            added += 1

    # Seed one due spaced-repetition item if none exist so the feature is immediately demoable
    existing_rev = db.scalar(select(ReviewItem).where(ReviewItem.user_id == current_user.id))
    if existing_rev is None:
        db.add(
            ReviewItem(
                user_id=current_user.id,
                pair_slug="fear-vs-anxiety",
                box_level=1,
                next_review_date=today.isoformat(),
                correct_count=0,
                miss_count=1,
            )
        )

    new_badges = award_points_and_update_streak(db, current_user, 20 if added > 0 else 0)
    db.commit()
    return {
        "added_entries": added,
        "message": f"Added {added} sample journal entries and a due review pair for demo preview.",
        "new_badges": new_badges,
    }
