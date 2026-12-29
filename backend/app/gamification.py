from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Achievement, EmotionPrediction, JournalEntry, LearningActivity, QuizResult, User

BADGE_CATALOG = [
    {
        "id": "first_step",
        "name": "Self-Awareness Beginner",
        "description": "Completed your first MoodMate check-in, lesson, or journal entry.",
        "icon": "sparkles",
        "criteria": "1+ activity",
    },
    {
        "id": "emotion_explorer",
        "name": "Emotion Explorer",
        "description": "Explored 4 or more emotion cards in the Learning Center.",
        "icon": "compass",
        "criteria": "4+ emotion cards",
    },
    {
        "id": "contrast_thinker",
        "name": "Nuance Seeker",
        "description": "Completed 2 or more similar-emotion comparisons.",
        "icon": "scale",
        "criteria": "2+ comparisons",
    },
    {
        "id": "quiz_starter",
        "name": "Scenario Solver",
        "description": "Completed your first scenario-based emotion quiz.",
        "icon": "brain",
        "criteria": "1+ quiz",
    },
    {
        "id": "emotion_expert",
        "name": "Emotion Expert",
        "description": "Scored 80% or higher on a scenario quiz.",
        "icon": "award",
        "criteria": "80%+ quiz score",
    },
    {
        "id": "reflective_writer",
        "name": "Reflective Writer",
        "description": "Saved 3 or more personal journal entries.",
        "icon": "book-open",
        "criteria": "3+ journal entries",
    },
    {
        "id": "calm_builder",
        "name": "Calm Habit Builder",
        "description": "Tried 3 or more well-being activities in the Management Center.",
        "icon": "wind",
        "criteria": "3+ coping activities",
    },
    {
        "id": "streak_3",
        "name": "Steady Learner",
        "description": "Learned on 3 consecutive days.",
        "icon": "flame",
        "criteria": "3-day streak",
    },
    {
        "id": "learning_champion",
        "name": "Learning Champion",
        "description": "Reached 250+ learning points.",
        "icon": "trophy",
        "criteria": "250+ points",
    },
]

LEVEL_THRESHOLDS = [
    (1, 0, "Curious Beginner"),
    (2, 60, "Emotion Explorer"),
    (3, 140, "Pattern Spotter"),
    (4, 250, "Self-Awareness Guide"),
    (5, 400, "Emotional Literacy Champion"),
]


def compute_level(points: int) -> tuple[int, str, int | None]:
    current_level = 1
    current_title = LEVEL_THRESHOLDS[0][2]
    next_threshold: int | None = LEVEL_THRESHOLDS[1][1]
    for idx, (lvl, threshold, title) in enumerate(LEVEL_THRESHOLDS):
        if points >= threshold:
            current_level = lvl
            current_title = title
            next_threshold = LEVEL_THRESHOLDS[idx + 1][1] if idx + 1 < len(LEVEL_THRESHOLDS) else None
    return current_level, current_title, next_threshold


def award_points_and_update_streak(db: Session, user: User, points_to_add: int) -> list[dict]:
    """Updates points, level, gentle daily streak, and awards any newly unlocked badges."""
    today = date.today()
    today_iso = today.isoformat()
    yesterday_iso = (today - timedelta(days=1)).isoformat()

    if user.last_activity_date != today_iso:
        if user.last_activity_date == yesterday_iso:
            user.current_streak += 1
        else:
            user.current_streak = 1
        user.longest_streak = max(user.longest_streak, user.current_streak)
        user.last_activity_date = today_iso

    user.points += max(0, points_to_add)
    new_level, _, _ = compute_level(user.points)
    user.level = new_level
    db.flush()

    return evaluate_badges(db, user)


def evaluate_badges(db: Session, user: User) -> list[dict]:
    existing_ids = set(
        db.scalars(select(Achievement.badge_id).where(Achievement.user_id == user.id)).all()
    )

    emotion_cards = db.scalar(
        select(func.count(LearningActivity.id)).where(
            LearningActivity.user_id == user.id,
            LearningActivity.activity_type == "emotion_card",
        )
    ) or 0
    comparisons = db.scalar(
        select(func.count(LearningActivity.id)).where(
            LearningActivity.user_id == user.id,
            LearningActivity.activity_type == "comparison",
        )
    ) or 0
    management_done = db.scalar(
        select(func.count(LearningActivity.id)).where(
            LearningActivity.user_id == user.id,
            LearningActivity.activity_type == "management",
        )
    ) or 0
    predictions = db.scalar(
        select(func.count(EmotionPrediction.id)).where(EmotionPrediction.user_id == user.id)
    ) or 0
    journals = db.scalar(
        select(func.count(JournalEntry.id)).where(JournalEntry.user_id == user.id)
    ) or 0
    quizzes = db.scalar(
        select(func.count(QuizResult.id)).where(QuizResult.user_id == user.id)
    ) or 0
    best_quiz = db.scalar(
        select(func.max(QuizResult.percentage)).where(QuizResult.user_id == user.id)
    ) or 0.0

    total_actions = emotion_cards + comparisons + management_done + predictions + journals + quizzes
    unlocked_now: list[dict] = []

    conditions = {
        "first_step": total_actions >= 1,
        "emotion_explorer": emotion_cards >= 4,
        "contrast_thinker": comparisons >= 2,
        "quiz_starter": quizzes >= 1,
        "emotion_expert": best_quiz >= 80.0,
        "reflective_writer": journals >= 3,
        "calm_builder": management_done >= 3,
        "streak_3": user.longest_streak >= 3,
        "learning_champion": user.points >= 250,
    }

    for badge in BADGE_CATALOG:
        bid = badge["id"]
        if conditions.get(bid) and bid not in existing_ids:
            db.add(Achievement(user_id=user.id, badge_id=bid, badge_name=badge["name"]))
            unlocked_now.append({"id": bid, "name": badge["name"], "description": badge["description"]})

    if unlocked_now:
        db.flush()
    return unlocked_now
