from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import (
    create_access_token,
    generate_reset_token,
    get_current_user,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.config import settings
from app.database import get_db
from app.models import (
    Achievement,
    EmotionPrediction,
    JournalEntry,
    LearningActivity,
    PasswordResetToken,
    QuizResult,
    User,
)
from app.schemas import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )
    token = create_access_token(user.id)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> dict:
    """Issues a short-lived single-use reset token (never exposes account existence)."""
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    response: dict = {
        "message": "If an account exists for that email, a password reset link/token has been generated."
    }
    if user is not None:
        raw, digest = generate_reset_token()
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=digest,
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
            )
        )
        db.commit()
        if settings.SHOW_DEV_RESET_TOKEN:
            # Local dev helper since no SMTP server is configured; disable in production.
            response["dev_reset_token"] = raw
            response["dev_note"] = "Shown for local development only (no email service configured)."
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> dict:
    digest = hash_reset_token(payload.token.strip())
    record = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == digest))
    now = datetime.now(timezone.utc)
    if record is None or record.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or already-used reset token.")
    expires = record.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token has expired.")

    user = db.get(User, record.user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")
    user.password_hash = hash_password(payload.new_password)
    record.used_at = now
    db.commit()
    return {"message": "Password updated successfully. You can now log in."}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


def _calculate_age_from_dob(dob_str: str) -> int:
    try:
        dob = date.fromisoformat(dob_str)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid date of birth format (expected YYYY-MM-DD).") from exc
    today = date.today()
    if dob > today:
        raise HTTPException(status_code=400, detail="Date of birth cannot be in the future.")
    computed = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    if computed < 10 or computed > 99:
        raise HTTPException(status_code=400, detail="Please enter a valid date of birth (ages 10–99).")
    return computed


@router.put("/me", response_model=UserResponse)
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.preferred_theme is not None:
        current_user.preferred_theme = payload.preferred_theme
    if payload.date_of_birth is not None:
        dob_clean = payload.date_of_birth.strip()
        current_user.date_of_birth = dob_clean
        current_user.age = _calculate_age_from_dob(dob_clean)
    elif payload.age is not None:
        current_user.age = payload.age
    if payload.gender is not None:
        current_user.gender = payload.gender.strip() or None
    if payload.education_level is not None:
        current_user.education_level = payload.education_level.strip() or None
    if payload.institution is not None:
        current_user.institution = payload.institution.strip() or None
    if payload.department_or_grade is not None:
        current_user.department_or_grade = payload.department_or_grade.strip() or None
    if payload.primary_goal is not None:
        current_user.primary_goal = payload.primary_goal.strip() or None
    if payload.profile_completed is not None:
        current_user.profile_completed = 1 if payload.profile_completed else 0
    elif any(
        val is not None
        for val in (payload.date_of_birth, payload.age, payload.education_level, payload.institution)
    ):
        current_user.profile_completed = 1
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.get("/me/export")
def export_my_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Exports all personal data owned by the authenticated student as JSON."""
    predictions = db.scalars(
        select(EmotionPrediction).where(EmotionPrediction.user_id == current_user.id)
    ).all()
    journals = db.scalars(
        select(JournalEntry).where(JournalEntry.user_id == current_user.id)
    ).all()
    activities = db.scalars(
        select(LearningActivity).where(LearningActivity.user_id == current_user.id)
    ).all()
    quizzes = db.scalars(
        select(QuizResult).where(QuizResult.user_id == current_user.id)
    ).all()
    badges = db.scalars(
        select(Achievement).where(Achievement.user_id == current_user.id)
    ).all()

    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": UserResponse.model_validate(current_user).model_dump(mode="json"),
        "emotion_predictions": [
            {
                "id": p.id,
                "input_text": p.input_text,
                "predicted_emotion": p.predicted_emotion,
                "raw_goemotion": p.raw_goemotion,
                "confidence_score": p.confidence_score,
                "corrected_emotion": p.corrected_emotion,
                "created_at": p.created_at.isoformat(),
            }
            for p in predictions
        ],
        "journal_entries": [
            {
                "id": j.id,
                "emotion": j.emotion,
                "intensity": j.intensity,
                "reason": j.reason,
                "reflection": j.reflection,
                "entry_date": j.entry_date,
                "created_at": j.created_at.isoformat(),
            }
            for j in journals
        ],
        "learning_activities": [
            {
                "activity_type": a.activity_type,
                "item_id": a.item_id,
                "status": a.status,
                "completed_at": a.completed_at.isoformat(),
            }
            for a in activities
        ],
        "quiz_results": [
            {
                "level": q.level,
                "score": q.score,
                "total_questions": q.total_questions,
                "percentage": q.percentage,
                "completed_at": q.completed_at.isoformat(),
            }
            for q in quizzes
        ],
        "achievements": [
            {"badge_id": b.badge_id, "badge_name": b.badge_name, "achieved_at": b.achieved_at.isoformat()}
            for b in badges
        ],
    }


@router.delete("/me")
def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    db.delete(current_user)
    db.commit()
    return {"message": "Your account and all associated data have been permanently deleted."}
