from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & User ---
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    preferred_theme: Literal["light", "dark"] | None = None
    date_of_birth: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    age: int | None = Field(default=None, ge=10, le=99)
    gender: str | None = Field(default=None, max_length=32)
    education_level: str | None = Field(default=None, max_length=48)
    institution: str | None = Field(default=None, max_length=120)
    department_or_grade: str | None = Field(default=None, max_length=80)
    primary_goal: str | None = Field(default=None, max_length=160)
    profile_completed: bool | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    points: int
    level: int
    current_streak: int
    longest_streak: int
    preferred_theme: str
    date_of_birth: str | None = None
    age: int | None = None
    gender: str | None = None
    education_level: str | None = None
    institution: str | None = None
    department_or_grade: str | None = None
    primary_goal: str | None = None
    profile_completed: bool = False
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Emotion Prediction ---
class EmotionPredictRequest(BaseModel):
    text: str = Field(min_length=3, max_length=1000)


class EmotionCorrectionRequest(BaseModel):
    corrected_emotion: str = Field(min_length=2, max_length=64)


class PredictionCandidate(BaseModel):
    emotion: str
    raw_goemotion: str
    confidence: float
    above_threshold: bool


class EmotionReply(BaseModel):
    tone: str
    title: str
    message: str
    emotion_note: str
    similar_contrast: str | None = None
    action_steps: list[str]
    reflection_prompt: str
    recommended_link: str | None = None
    recommended_label: str | None = None


class EmotionFollowupRequest(BaseModel):
    kind: Literal["why", "compare", "steps", "reflect"]


class ChatMessageItem(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    bullets: list[str] = Field(default_factory=list)
    detected_emotion: str | None = None
    detected_confidence: float | None = None
    crisis_flagged: bool = False
    created_at: datetime


class EmotionChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


class EmotionChatResponse(BaseModel):
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


class RecommendedActivity(BaseModel):
    id: str
    title: str
    category: str
    duration: str
    reason: str
    link: str


class ManagementRecommendation(BaseModel):
    headline: str
    message: str
    mood_booster: str
    severity: Literal["gentle", "priority"] = "gentle"
    primary_activity: RecommendedActivity
    alternatives: list[RecommendedActivity] = Field(default_factory=list)


class EmotionPredictionResponse(BaseModel):
    id: int
    input_text: str
    predicted_emotion: str
    raw_goemotion: str
    confidence_score: float
    alternatives: list[PredictionCandidate]
    corrected_emotion: str | None = None
    crisis_flagged: bool
    notice: str
    related_emotion_id: str | None = None
    suggested_responses: list[str]
    reply: EmotionReply
    management_recommendation: ManagementRecommendation | None = None
    chat_messages: list[ChatMessageItem] = Field(default_factory=list)
    created_at: datetime


# --- Learning & Quizzes ---
class CompleteActivityRequest(BaseModel):
    activity_type: Literal["emotion_card", "comparison", "management"]
    item_id: str = Field(min_length=1, max_length=64)
    score: float | None = Field(default=None, ge=0, le=100)


class QuizAnswerItem(BaseModel):
    scenario_id: str
    selected_options: list[str] = Field(min_length=1, max_length=4)


class QuizSubmitRequest(BaseModel):
    level: Literal["beginner", "intermediate", "advanced", "pre_check", "post_check"]
    answers: list[QuizAnswerItem] = Field(min_length=1, max_length=20)


# --- Journal ---
class JournalCreateRequest(BaseModel):
    emotion: str = Field(min_length=2, max_length=64)
    intensity: int = Field(default=3, ge=1, le=5)
    reason: str = Field(min_length=1, max_length=160)
    reflection: str = Field(default="", max_length=2000)
    entry_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")


class JournalUpdateRequest(BaseModel):
    emotion: str | None = Field(default=None, min_length=2, max_length=64)
    intensity: int | None = Field(default=None, ge=1, le=5)
    reason: str | None = Field(default=None, min_length=1, max_length=160)
    reflection: str | None = Field(default=None, max_length=2000)
    entry_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")


class JournalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    emotion: str
    intensity: int
    reason: str
    reflection: str
    entry_date: str
    created_at: datetime
    updated_at: datetime
    crisis_flagged: bool = False
