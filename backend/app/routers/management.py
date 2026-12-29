from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.content import MANAGEMENT_ACTIVITIES
from app.database import get_db
from app.models import LearningActivity, User

router = APIRouter(prefix="/api/management", tags=["Emotion Management"])


@router.get("/activities")
def list_management_activities(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    completed_ids = set(
        db.scalars(
            select(LearningActivity.item_id).where(
                LearningActivity.user_id == current_user.id,
                LearningActivity.activity_type == "management",
            )
        ).all()
    )
    items = [{**a, "completed": a["id"] in completed_ids} for a in MANAGEMENT_ACTIVITIES]
    return {
        "disclaimer": "These are general educational well-being practices—not medical advice or clinical treatment.",
        "activities": items,
        "completed_count": len(completed_ids),
        "total_count": len(MANAGEMENT_ACTIVITIES),
    }
