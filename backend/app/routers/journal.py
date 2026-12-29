from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.content import detect_crisis_signal
from app.database import get_db
from app.gamification import award_points_and_update_streak
from app.models import JournalEntry, User
from app.schemas import JournalCreateRequest, JournalResponse, JournalUpdateRequest

router = APIRouter(prefix="/api/journal", tags=["Personal Emotion Journal"])


def _serialize(entry: JournalEntry) -> JournalResponse:
    flagged = detect_crisis_signal(f"{entry.reason} {entry.reflection}")
    return JournalResponse(
        id=entry.id,
        emotion=entry.emotion,
        intensity=entry.intensity,
        reason=entry.reason,
        reflection=entry.reflection,
        entry_date=entry.entry_date,
        created_at=entry.created_at,
        updated_at=entry.updated_at,
        crisis_flagged=flagged,
    )


@router.get("", response_model=list[JournalResponse])
def list_entries(
    emotion: str | None = Query(default=None),
    search: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JournalResponse]:
    stmt = select(JournalEntry).where(JournalEntry.user_id == current_user.id)
    if emotion:
        stmt = stmt.where(JournalEntry.emotion == emotion)
    rows = db.scalars(stmt.order_by(desc(JournalEntry.entry_date), desc(JournalEntry.created_at))).all()
    if search:
        needle = search.lower().strip()
        rows = [
            r for r in rows
            if needle in r.reason.lower() or needle in r.reflection.lower() or needle in r.emotion.lower()
        ]
    return [_serialize(r) for r in rows]


@router.post("", response_model=JournalResponse, status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: JournalCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JournalResponse:
    entry = JournalEntry(
        user_id=current_user.id,
        emotion=payload.emotion.strip(),
        intensity=payload.intensity,
        reason=payload.reason.strip(),
        reflection=payload.reflection.strip(),
        entry_date=payload.entry_date or date.today().isoformat(),
    )
    db.add(entry)
    award_points_and_update_streak(db, current_user, 10)
    db.commit()
    db.refresh(entry)
    return _serialize(entry)


@router.put("/{entry_id}", response_model=JournalResponse)
def update_entry(
    entry_id: int,
    payload: JournalUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JournalResponse:
    entry = db.get(JournalEntry, entry_id)
    if entry is None or entry.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")
    if payload.emotion is not None:
        entry.emotion = payload.emotion.strip()
    if payload.intensity is not None:
        entry.intensity = payload.intensity
    if payload.reason is not None:
        entry.reason = payload.reason.strip()
    if payload.reflection is not None:
        entry.reflection = payload.reflection.strip()
    if payload.entry_date is not None:
        entry.entry_date = payload.entry_date
    db.commit()
    db.refresh(entry)
    return _serialize(entry)


@router.delete("/{entry_id}")
def delete_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    entry = db.get(JournalEntry, entry_id)
    if entry is None or entry.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")
    db.delete(entry)
    db.commit()
    return {"message": "Journal entry deleted."}
