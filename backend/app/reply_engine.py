"""
Context-aware educational reply generator for MoodMate.

Responds warmly and thoughtfully to a student's message using:
1. The predicted (or user-corrected) emotion from the GoEmotions ML model.
2. Any notable secondary emotion hint from multi-label probabilities.
3. Everyday student-situation cues (exams, grades, studying, friends, family,
   presentations, workload/sleep, conflict, achievements).
4. Deterministic safety routing if self-harm / crisis cues appear.

Positioning rule: Strictly educational and supportive—never pretends to be a
doctor, therapist, or real-time monitored human counsellor.
"""

from __future__ import annotations

import re
from typing import Any

from app.content import COMPARISONS, find_emotion_for_label

TOPIC_RULES: list[tuple[str, re.Pattern[str], dict[str, Any]]] = [
    (
        "presentation",
        re.compile(r"\b(present\w*|speech|stage|viva|public speak\w*|assembly|speaking in class)\b", re.IGNORECASE),
        {
            "ack": "Speaking or presenting in front of others can bring up a lot of energy and pressure.",
            "tips": [
                "Write just 3 bullet keywords on a small card instead of memorizing word-for-word.",
                "Practise your opening sentence aloud twice—the first 30 seconds are usually the hardest.",
                "Take one slow exhale before you start speaking.",
            ],
            "reflection": "What is one small part of your presentation you already know well?",
            "link_to": "/manage",
            "link_label": "Try 4-4-4-4 Box Breathing",
        },
    ),
    (
        "exam",
        re.compile(r"\b(exam\w*|test\w*|quiz\w*|midterm\w*|final\w*|paper|revision|syllabus)\b", re.IGNORECASE),
        {
            "ack": "Exams can make everything feel urgent and heavy, especially when you care about doing well.",
            "tips": [
                "Split your revision into one manageable 20-minute topic instead of thinking about the whole syllabus.",
                "Take a quick 4-4-4-4 breathing pause so your mind can focus again.",
                "Pick ONE priority chapter to start with right now, then reassess.",
            ],
            "reflection": "Which single topic would give you the biggest relief to finish first?",
            "link_to": "/manage",
            "link_label": "Open Study-Break & Breathing Tools",
        },
    ),
    (
        "grades",
        re.compile(r"\b(mark\w*|grade\w*|score\w*|result\w*|fail\w*|low mark|passed|gpa|cgpa)\b", re.IGNORECASE),
        {
            "ack": "Getting a result—especially after putting in real effort—can stir up strong feelings.",
            "tips": [
                "Remember: a single score measures one test moment, not your whole ability or worth.",
                "Give yourself a little space to process the feeling before jumping into fixing mistakes.",
                "When ready, look at just 2–3 missed questions to turn this into a concrete plan.",
            ],
            "reflection": "What part of your preparation are you still proud of?",
            "link_to": "/learn",
            "link_label": "Compare Sadness vs. Disappointment",
        },
    ),
    (
        "achievement",
        re.compile(r"\b(won|win|winning|first place|selected|accepted|award|prize|achieved|proud|completed|finished|aced|got in)\b", re.IGNORECASE),
        {
            "ack": "Congratulations! Reaching something you cared about or worked toward is genuinely worth noticing.",
            "tips": [
                "Pause for a moment to actually enjoy the win before rushing to the next goal.",
                "Notice what effort or habit helped you get here so you can remember it later.",
                "Share the good news with a friend, family member, or save it in your journal.",
            ],
            "reflection": "What helped you most in reaching this moment?",
            "link_to": "/journal",
            "link_label": "Save This Win in My Journal",
        },
    ),
    (
        "stuck_study",
        re.compile(r"\b(understand|stuck|confus\w*|chapter|subject|homework|assignment|project|code|coding|error|debug|math\w*|physics)\b", re.IGNORECASE),
        {
            "ack": "Trying hard and still feeling stuck on a topic or task is exhausting—it makes total sense that your patience is wearing thin.",
            "tips": [
                "Step away from the desk for 5 minutes and drink water—fresh eyes spot patterns faster.",
                "Switch learning methods (a quick diagram, a worked example, or explaining it out loud).",
                "Ask a classmate or teacher just one specific question about the step where you get lost.",
            ],
            "reflection": "Which exact line or concept is blocking you right now?",
            "link_to": "/learn",
            "link_label": "Compare Anger vs. Frustration",
        },
    ),
    (
        "conflict",
        re.compile(r"\b(argu\w*|fight|fought|blam\w*|unfair|rude|credit|rumour|rumor|ignored|snapped|yell\w*|shout\w*|broke my)\b", re.IGNORECASE),
        {
            "ack": "Conflicts and moments that feel unfair can hit hard and keep replaying in your head.",
            "tips": [
                "Give yourself a short cooling-off pause before replying or texting back.",
                "Separate facts from assumptions: what actually happened vs. what story is my mind adding?",
                "If you address it, try 'I felt… when… because…' to keep the conversation constructive.",
            ],
            "reflection": "What outcome would feel fairest and healthiest to you right now?",
            "link_to": "/manage",
            "link_label": "Try 60-Second Name-It Pause",
        },
    ),
    (
        "friends_family",
        re.compile(r"\b(friend\w*|bestie|roommate\w*|hostel|parent\w*|mom|dad|mother|father|sibling|brother|sister|family|lonely|alone|left out|miss home)\b", re.IGNORECASE),
        {
            "ack": "Relationships with friends and family matter deeply, so moments involving them can feel especially close to home.",
            "tips": [
                "Notice whether you need space to sort your thoughts or a gentle conversation right now.",
                "If someone helped or made your day brighter, a quick thank-you strengthens that bond.",
                "If you feel hurt or lonely, reaching out to one trusted person often lightens the weight.",
            ],
            "reflection": "Who is one person you feel comfortable checking in with?",
            "link_to": "/journal",
            "link_label": "Reflect in My Journal",
        },
    ),
    (
        "tired_workload",
        re.compile(r"\b(tired|exhaust\w*|sleep\w*|burn\w* out|deadline\w*|overwhelm\w*|too much|stressed|stress|pressure|busy)\b", re.IGNORECASE),
        {
            "ack": "Carrying a lot of demands on low energy shrinks your emotional cushion—it's a signal to slow down, not a weakness.",
            "tips": [
                "Check the basics first: water, a snack, a stretch, or real sleep tonight.",
                "Trim today's list to just 1–2 essential tasks and let less urgent items wait.",
                "Try a screen-free 5-minute reset away from notifications.",
            ],
            "reflection": "What is one thing on your plate today that can be made smaller or moved to tomorrow?",
            "link_to": "/manage",
            "link_label": "Open Study-Break & Grounding",
        },
    ),
]


def _find_comparison_hint(emotion_name: str) -> str | None:
    low = emotion_name.lower()
    for pair in COMPARISONS:
        if pair["left"].lower() == low or pair["right"].lower() == low:
            return f"{pair['title']}: {pair['key_difference']}"
    return None


def _emotion_opening(emotion_name: str, is_corrected: bool) -> str:
    prefix = f"Thanks for clarifying that **{emotion_name}** fits you best. " if is_corrected else f"It sounds like you might be feeling **{emotion_name}** right now. "
    low = emotion_name.lower()
    if low in {"happiness", "excitement", "gratitude", "relief"}:
        return prefix + "That sounds like a really meaningful moment to pause and appreciate."
    if low in {"anxiety", "fear", "stress"}:
        return prefix + "Those alert feelings are your mind's way of saying something feels important or uncertain."
    if low in {"sadness", "disappointment"}:
        return prefix + "Heavy moments like this are completely human—you don't have to push the feeling away instantly."
    if low in {"anger", "frustration"}:
        return prefix + "Strong energy like this often shows up when something feels blocked, unfair, or exhausting."
    if low in {"embarrassment", "remorse"}:
        return prefix + "Social moments can replay loudly in our heads, even when we are just trying our best."
    return prefix + "Taking a moment to notice and name where you're at is a strong self-awareness habit."


def generate_reply(
    *,
    text: str,
    emotion: str,
    alternatives: list[dict[str, Any]] | None = None,
    crisis_flagged: bool = False,
    is_corrected: bool = False,
) -> dict[str, Any]:
    """Builds a structured, empathetic educational reply tailored to the user's message."""
    if crisis_flagged:
        return {
            "tone": "supportive_safety",
            "title": "I hear that things feel really heavy right now",
            "message": (
                "Thank you for putting how you feel into words. I'm an educational app, so I can't monitor "
                "messages or give emergency care—and you deserve real, caring human support right now. "
                "Please reach out to a trusted adult, parent, friend, college counsellor, or call a helpline "
                "like Tele-MANAS (14416) or Childline (1098) in India. If you are in immediate danger, call 112."
            ),
            "emotion_note": "You do not have to carry painful moments alone.",
            "similar_contrast": None,
            "action_steps": [
                "Message or call one trusted person and say: 'I'm having a really tough time—can we talk?'",
                "Move somewhere safe and comfortable with someone nearby if you can.",
                "Tap the Help button at the top for support numbers anytime.",
            ],
            "reflection_prompt": "Who is one safe person you could contact today?",
            "recommended_link": None,
            "recommended_label": "Open Help & Helplines",
        }

    emotion_info = find_emotion_for_label(emotion)
    emotion_def = emotion_info["definition"] if emotion_info else ""
    base_tips = emotion_info["healthy_responses"] if emotion_info else [
        "Take one slow breath and give yourself a moment before deciding your next step."
    ]

    matched_topic = None
    topic_data: dict[str, Any] | None = None
    for topic_name, pattern, data in TOPIC_RULES:
        if pattern.search(text):
            matched_topic = topic_name
            topic_data = data
            break

    # Secondary emotion blend hint (if a distinct runner-up has meaningful probability)
    blend_note = None
    if alternatives and not is_corrected:
        for alt in alternatives:
            alt_name = str(alt.get("emotion", ""))
            alt_conf = float(alt.get("confidence", 0.0))
            if alt_name and alt_name.lower() != emotion.lower() and alt_name.lower() != "neutral" and alt_conf >= 0.35:
                blend_note = (
                    f"Sometimes feelings mix together—your text also had a slight signal of {alt_name} "
                    f"({round(alt_conf * 100)}%). It's completely okay to feel more than one emotion at once."
                )
                break

    opening = _emotion_opening(emotion, is_corrected)
    situation_ack = topic_data["ack"] if topic_data else (
        "Thank you for sharing what's on your mind—putting feelings into words is already a meaningful first step."
    )
    action_steps = (topic_data["tips"] if topic_data else base_tips)[:3]
    reflection_prompt = (
        topic_data["reflection"]
        if topic_data
        else "If this feeling could tell you one thing you need right now (rest, clarity, encouragement, or a break), what would it be?"
    )
    contrast_hint = _find_comparison_hint(emotion)

    # Plain-text clean conversational summary (no markdown asterisks for clean rendering)
    clean_opening = opening.replace("**", "")
    message_parts = [clean_opening, situation_ack]
    if blend_note:
        message_parts.append(blend_note)

    rec_link = topic_data["link_to"] if topic_data else "/learn"
    rec_label = topic_data["link_label"] if topic_data else "Explore Emotion Learning Center"

    return {
        "tone": matched_topic or (emotion_info["family"] if emotion_info else "calm"),
        "title": f"MoodMate's Reply ({emotion})",
        "message": " ".join(message_parts),
        "emotion_note": emotion_def,
        "similar_contrast": contrast_hint,
        "action_steps": action_steps,
        "reflection_prompt": reflection_prompt,
        "recommended_link": rec_link,
        "recommended_label": rec_label,
    }


def generate_followup_reply(
    *,
    kind: str,
    text: str,
    emotion: str,
    alternatives: list[dict[str, Any]] | None = None,
    crisis_flagged: bool = False,
) -> dict[str, Any]:
    """Handles quick follow-up prompts inside the AI Emotion Detection view."""
    if crisis_flagged:
        return generate_reply(text=text, emotion=emotion, crisis_flagged=True)

    info = find_emotion_for_label(emotion)
    contrast = _find_comparison_hint(emotion)

    if kind == "why":
        causes = info["causes"] if info else ["An everyday challenge or meaningful change."]
        recog = info["how_to_recognize"] if info else ["Changes in energy, focus, or thoughts."]
        return {
            "prompt_label": "Why might I feel this?",
            "message": (
                f"{emotion} often shows up when something connects to what matters to you. "
                f"Common triggers include: {', '.join(c.lower() for c in causes[:3])}. "
                f"People often notice signals like: {', '.join(r.lower() for r in recog[:2])}."
            ),
            "bullets": info["examples"][:2] if info else [],
        }

    if kind == "compare":
        return {
            "prompt_label": "Compare with a similar emotion",
            "message": contrast or (info["similar_notes"] if info else f"Notice what triggered {emotion} and how intense it feels compared to calmer moments."),
            "bullets": [
                "Naming the closer word helps you pick a better response (for example, pausing for anger vs. taking a break for frustration).",
            ],
        }

    if kind == "steps":
        tips = info["healthy_responses"] if info else ["Take a short pause.", "Choose one tiny manageable next step."]
        return {
            "prompt_label": "What small step can I try?",
            "message": f"Here is a gentle, low-pressure way to respond to {emotion} right now:",
            "bullets": tips[:3],
        }

    # Default reflection fallback
    return {
        "prompt_label": "Help me reflect",
        "message": (
            f"Try writing one honest sentence in your journal: "
            f"'Right now I might be feeling {emotion} because… and one kind thing I can do next is…'"
        ),
        "bullets": [],
    }
