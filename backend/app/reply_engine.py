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

from app.content import COMPARISONS, MANAGEMENT_ACTIVITIES, find_emotion_for_label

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


_GREETING_RE = re.compile(r"^\s*(hi+|hello+|hey+|hlo+|good\s*(morning|afternoon|evening)|yo)\b[!.?,\s]*$", re.IGNORECASE)
_THANKS_BETTER_RE = re.compile(
    r"\b(thank\w*|thx|ty|feel\w* better|feeling good|bit better|much better|calmer|relieved|relaxed|helped|helpful|got it|makes sense|i'?ll try|okay now|ok now|i am ok|i'?m ok|fine now)\b",
    re.IGNORECASE,
)
_WHY_RE = re.compile(r"\b(why|what causes|reason|how come|explain)\b", re.IGNORECASE)
_COMPARE_RE = re.compile(r"\b(compare|difference|similar|confus\w* between|\bvs\b|or is it|mean)\b", re.IGNORECASE)
_STEPS_RE = re.compile(
    r"\b(what should i do|how do i|how can i|what can i do|next step|steps?|tip|tips|advice|help me|plan|where do i start|how to focus|how to calm|how to stop)\b",
    re.IGNORECASE,
)
_REFLECT_RE = re.compile(r"\b(reflect\w*|journal|write|prompt|diary)\b", re.IGNORECASE)
_TIME_PRESSURE_RE = re.compile(
    r"\b(blank out|forget|forgotten|short time|no time|hours? left|hour left|minutes? left|tomorrow|tonight|too late|last minute|rush|panic|running out|can'?t focus|cannot focus)\b",
    re.IGNORECASE,
)
_OVERWHELMED_RE = re.compile(
    r"\b(worse|still scared|still worried|still stressed|still sad|can'?t do|cannot do|too hard|impossible|give up|hopeless|alone|nobody understands|cry|crying|exhausted)\b",
    re.IGNORECASE,
)


def _pick_variant(options: list[str], turn_index: int) -> str:
    if not options:
        return ""
    return options[turn_index % len(options)]


def generate_chat_reply(
    *,
    user_message: str,
    original_text: str,
    emotion: str,
    alternatives: list[dict[str, Any]] | None = None,
    turn_index: int = 0,
    detected_emotion: str | None = None,
    detected_confidence: float | None = None,
    crisis_flagged: bool = False,
) -> dict[str, Any]:
    """Generates a natural, context-aware chatbot reply for a follow-up turn."""
    clean_msg = user_message.strip()

    if crisis_flagged:
        safety = generate_reply(text=clean_msg, emotion=emotion, crisis_flagged=True)
        return {
            "message": safety["message"],
            "bullets": safety["action_steps"],
            "crisis_flagged": True,
        }

    info = find_emotion_for_label(emotion)
    contrast = _find_comparison_hint(emotion)
    base_tips = info["healthy_responses"] if info else [
        "Take one slow breath and give yourself a moment before deciding your next step."
    ]

    # Match topic against the user's new reply first, then fall back to original check-in
    reply_topic_data: dict[str, Any] | None = None
    for _, pattern, data in TOPIC_RULES:
        if pattern.search(clean_msg):
            reply_topic_data = data
            break

    original_topic_data: dict[str, Any] | None = None
    for _, pattern, data in TOPIC_RULES:
        if pattern.search(original_text):
            original_topic_data = data
            break

    # Build subtle acknowledgment if the ML model spotted a distinct emotion shift in this reply
    shift_note = ""
    if (
        detected_emotion
        and detected_confidence is not None
        and detected_confidence >= 0.48
        and detected_emotion.lower() != "neutral"
        and detected_emotion.lower() != emotion.lower()
    ):
        shift_note = (
            f"I also notice a hint of {detected_emotion} ({round(detected_confidence * 100)}%) in what you just wrote. "
        )

    # 1. Greeting
    if _GREETING_RE.match(clean_msg):
        msg = _pick_variant(
            [
                f"Hey! I'm here with you. Earlier you mentioned feeling {emotion}—how is that feeling sitting with you right now?",
                f"Hi there! Thanks for checking back in. What part of what you shared feels heaviest or most important right now?",
            ],
            turn_index,
        )
        return {"message": msg, "bullets": [], "crisis_flagged": False}

    # 2. Relief / Gratitude / Feeling better
    if _THANKS_BETTER_RE.search(clean_msg):
        msg = _pick_variant(
            [
                f"{shift_note}I'm really glad to hear that! Even a small shift away from intense {emotion} counts as real progress.",
                f"{shift_note}You're welcome! Taking a few minutes to talk through {emotion} is a great emotional awareness habit.",
            ],
            turn_index,
        )
        bullets = [
            "If you want to remember what helped today, tap 'Save to Journal' above.",
            "Feel free to share anything else on your mind whenever you're ready.",
        ]
        return {"message": msg, "bullets": bullets, "crisis_flagged": False}

    # 3. Asking for comparison
    if _COMPARE_RE.search(clean_msg):
        body = contrast or (
            info["similar_notes"]
            if info
            else f"Compare what triggered {emotion} with what a calmer or more specific word might capture."
        )
        return {
            "message": f"{shift_note}{body} Looking at what you shared, which label feels closer to your moment right now?",
            "bullets": [
                "You can also switch the word in 'Does a different word fit better?' below to update your main summary.",
            ],
            "crisis_flagged": False,
        }

    # 4. Asking why
    if _WHY_RE.search(clean_msg):
        causes = info["causes"] if info else ["An everyday challenge or meaningful change."]
        recog = info["how_to_recognize"] if info else ["Changes in energy, focus, or thoughts."]
        return {
            "message": (
                f"{shift_note}{emotion} often shows up because your mind cares about the outcome. "
                f"Common triggers include {', '.join(c.lower() for c in causes[:3])}. "
                f"It often shows up as {', '.join(r.lower() for r in recog[:2])}. Does any of that sound close to what you're feeling?"
            ),
            "bullets": info["examples"][:2] if info else [],
            "crisis_flagged": False,
        }

    # 5. Asking for reflection / journal prompt
    if _REFLECT_RE.search(clean_msg):
        return {
            "message": (
                f"{shift_note}Here's a quick sentence starter you can finish here or in your journal: "
                f"\"Right now I might be feeling {emotion} because... and the one small thing I need most is...\""
            ),
            "bullets": [],
            "crisis_flagged": False,
        }

    # 6. Time pressure / fear of blanking out / urgent overwhelm
    if _TIME_PRESSURE_RE.search(clean_msg):
        msg = _pick_variant(
            [
                f"{shift_note}When the clock feels tight, your brain tries to protect you by sounding an alarm—which ironically makes focusing harder. Let's shrink the moment down so it feels doable:",
                f"{shift_note}That urgency is completely understandable. You don't have to solve everything at once—try just the next 20 minutes:",
            ],
            turn_index,
        )
        bullets = [
            "Do 2 rounds of slow breathing first: inhale 4s, hold 4s, exhale 6s.",
            "Write down only the single most important topic or task—ignore the rest for 20 minutes.",
            "Test yourself quickly on 3 key points instead of re-reading everything passively.",
        ]
        return {
            "message": f"{msg} Which single tiny piece will you start with right now?",
            "bullets": bullets,
            "crisis_flagged": False,
        }

    # 7. Feeling stuck / still overwhelmed / discouraged
    if _OVERWHELMED_RE.search(clean_msg):
        msg = _pick_variant(
            [
                f"{shift_note}I hear you—it really does feel tough when {emotion} doesn't fade right away. You don't have to force yourself to feel instantly positive.",
                f"{shift_note}That sounds genuinely heavy to carry right now. Let's take the pressure down by one notch:",
            ],
            turn_index,
        )
        active_tips = (reply_topic_data["tips"] if reply_topic_data else base_tips)[:2]
        bullets = active_tips + [
            "If this feeling keeps feeling too heavy to handle alone, reaching out to a trusted friend, parent, or counsellor really helps.",
        ]
        return {
            "message": f"{msg} What is one small thing that would give you even 5% more breathing room right now?",
            "bullets": bullets,
            "crisis_flagged": False,
        }

    # 8. Asking explicitly for steps / advice / plan
    if _STEPS_RE.search(clean_msg):
        topic = reply_topic_data or original_topic_data
        tips = (topic["tips"] if topic else base_tips)[:3]
        msg = _pick_variant(
            [
                f"{shift_note}Here's a simple, low-pressure plan you can try right now for {emotion}:",
                f"{shift_note}Let's keep it concrete and manageable. Pick just ONE of these to try first:",
            ],
            turn_index,
        )
        return {
            "message": f"{msg} Which one feels easiest to try in the next 10 minutes?",
            "bullets": tips,
            "crisis_flagged": False,
        }

    # 9. Topic-specific follow-up reply (user added new context about exam/friends/marks/etc.)
    if reply_topic_data:
        return {
            "message": f"{shift_note}Thanks for telling me more. {reply_topic_data['ack']} {reply_topic_data['reflection']}",
            "bullets": reply_topic_data["tips"][:2],
            "crisis_flagged": False,
        }

    # 10. General empathetic conversational reply tied back to the user's message & emotion
    snippet = clean_msg if len(clean_msg) <= 90 else f"{clean_msg[:87]}..."
    lead = _pick_variant(
        [
            f"{shift_note}I hear you—\"{snippet}\" adds helpful context to what you're going through with {emotion}.",
            f"{shift_note}Thanks for sharing that detail. It makes sense that \"{snippet}\" is staying on your mind right now.",
            f"{shift_note}Putting that into words takes real self-awareness, especially when you're navigating {emotion}.",
        ],
        turn_index,
    )
    tail = _pick_variant(
        [
            "Would it help more right now to break down one practical next step, or just unpack why it feels this way?",
            "If a close friend told you that exact same thing, what kind advice would you give them first?",
            "What part of that feels inside your control today, even if it's something very small?",
        ],
        turn_index,
    )
    return {
        "message": f"{lead} {tail}",
        "bullets": base_tips[:1] if turn_index % 2 == 0 else [],
        "crisis_flagged": False,
    }


_ACTIVITY_BY_ID = {a["id"]: a for a in MANAGEMENT_ACTIVITIES}

# Maps challenging emotions that can weigh on student well-being to preferred
# Emotion Management Center tools + mood-lifting ideas.
_DISTRESS_RECOMMENDATION_MAP: dict[str, dict[str, Any]] = {
    "anxiety": {
        "headline": "Feeling anxious? Let's help calm your mind right now",
        "message": (
            "Worry and tension can drain your focus and well-being if they build up. "
            "Try your preferred calming reset in the Emotion Management Center to feel steadier and lighter."
        ),
        "mood_booster": "After 2 minutes of breathing, play one calming song or drink cold water to reset your mood.",
        "primary": ("box-breathing", "Slows a racing heartbeat and gently lowers anxious tension in 2 minutes."),
        "secondary": [("grounding-54321", "Brings 'what if' thoughts back to the calm present moment.")],
    },
    "fear": {
        "headline": "Feeling scared or on edge? Start with a quick grounding reset",
        "message": (
            "Alert feelings take a lot of energy. First make sure you feel physically safe, "
            "then use the Emotion Management Center to help your body stand down and feel secure."
        ),
        "mood_booster": "Move near good lighting, a trusted friend, or a favorite comforting routine once you feel safe.",
        "primary": ("grounding-54321", "Quickly anchors your attention using your five senses."),
        "secondary": [("box-breathing", "Steadies your breathing so your mind feels clearer and calmer.")],
    },
    "stress": {
        "headline": "Carrying heavy stress? Take a quick reset before pushing harder",
        "message": (
            "Ongoing stress can affect your sleep, mood, and concentration. "
            "Use the Emotion Management Center to break the load down into something lighter and manageable."
        ),
        "mood_booster": "Tick off just one tiny task, then reward yourself with a 5-minute stretch, snack, or fresh air.",
        "primary": ("micro-task-plan", "Turns an overwhelming list into calm 15–20 minute steps."),
        "secondary": [("box-breathing", "Releases physical tension so you can think clearly again.")],
    },
    "sadness": {
        "headline": "Feeling low? Here's a gentle way to lift your mood",
        "message": (
            "Heavy days can weigh on your well-being. You don't have to rush past sadness—try a gentle, "
            "comforting reset in the Emotion Management Center to bring a little warmth back into your day."
        ),
        "mood_booster": "Message a friend you like, step into sunlight for 5 minutes, or listen to a song that comforts you.",
        "primary": ("gratitude-pause", "Gently balances heavy thoughts by noticing three small good things."),
        "secondary": [("active-study-break", "Fresh air and movement naturally help lift low energy.")],
    },
    "disappointment": {
        "headline": "Feeling let down? Be kind to yourself and reset",
        "message": (
            "Unmet expectations can sting and lower your motivation. "
            "Try the preferred reframe activity in the Emotion Management Center to feel encouraged again."
        ),
        "mood_booster": "Treat yourself to a small break doing something you genuinely enjoy—one setback never defines you.",
        "primary": ("positive-reflection", "Helps shift harsh self-criticism into fair, encouraging thoughts."),
        "secondary": [("gratitude-pause", "Reminds you of efforts and bright spots that still count today.")],
    },
    "anger": {
        "headline": "Strong emotions running high? Cool down safely first",
        "message": (
            "Intense anger can drain your energy and escalate moments quickly. "
            "A short pause in the Emotion Management Center helps you release the heat and regain calm control."
        ),
        "mood_booster": "Splash cool water on your face, take a brisk 5-minute walk, or put on upbeat music once cooled down.",
        "primary": ("mindful-pause", "Creates calm breathing room before reacting or replying."),
        "secondary": [("box-breathing", "Helps slow your pulse and ease physical tension fast.")],
    },
    "frustration": {
        "headline": "Feeling stuck and drained? Refresh your energy first",
        "message": (
            "Long stretches of frustration can wear down your patience and mood. "
            "Step into the Emotion Management Center for a quick recharge so you can come back feeling lighter."
        ),
        "mood_booster": "Take a brief laugh or stretch break away from the screen—fresh eyes bring faster clarity.",
        "primary": ("active-study-break", "Resets tired eyes, posture, and mental energy in 5 minutes."),
        "secondary": [("micro-task-plan", "Splits the blocking task into one small, win-able piece.")],
    },
    "embarrassment": {
        "headline": "Replaying an awkward moment? Ease the pressure on yourself",
        "message": (
            "Self-conscious feelings can feel louder than they need to be. "
            "Use the Emotion Management Center to reframe the moment kindly and move on feeling lighter."
        ),
        "mood_booster": "Think of a funny memory everyone forgot about—a gentle smile breaks the spotlight effect.",
        "primary": ("positive-reflection", "Replaces harsh replay thoughts with kind, realistic perspective."),
        "secondary": [("mindful-pause", "Helps name the blush moment and let it pass calmly.")],
    },
    "remorse": {
        "headline": "Feeling heavy regret? Turn care into a calm next step",
        "message": (
            "Carrying guilt without direction can weigh on your well-being. "
            "Try the Emotion Management Center to process it kindly and pick one healthy step forward."
        ),
        "mood_booster": "Once you decide one honest step (like a kind apology), allow yourself space to breathe and smile again.",
        "primary": ("positive-reflection", "Encourages accountability with kindness instead of self-blame."),
        "secondary": [("gratitude-pause", "Supports emotional balance as you move forward thoughtfully.")],
    },
}


def build_management_recommendation(
    emotion: str,
    *,
    crisis_flagged: bool = False,
) -> dict[str, Any] | None:
    """Returns a tailored Emotion Management Center suggestion for challenging emotions."""
    low = emotion.lower().strip()
    config = _DISTRESS_RECOMMENDATION_MAP.get(low)

    if config is None:
        if not crisis_flagged:
            return None
        config = {
            "headline": "You deserve calm care and real human support",
            "message": (
                "If things feel heavy or overwhelming right now, please reach out to a trusted person or helpline "
                "using the Help button above. You can also try a gentle breathing reset in the Emotion Management Center."
            ),
            "mood_booster": "Sit somewhere safe with a trusted friend, parent, or counsellor nearby.",
            "primary": ("box-breathing", "A steady 2-minute rhythm to help settle your breathing while reaching out."),
            "secondary": [("grounding-54321", "Gently anchors you in your immediate safe surroundings.")],
        }

    def _to_item(act_id: str, reason: str) -> dict[str, str] | None:
        act = _ACTIVITY_BY_ID.get(act_id)
        if not act:
            return None
        return {
            "id": act["id"],
            "title": act["title"],
            "category": act["category"],
            "duration": act["duration"],
            "reason": reason,
            "link": f"/manage?activity={act['id']}",
        }

    primary_id, primary_reason = config["primary"]
    primary_item = _to_item(primary_id, primary_reason)
    if not primary_item:
        return None

    alternatives = []
    for sec_id, sec_reason in config.get("secondary", []):
        sec_item = _to_item(sec_id, sec_reason)
        if sec_item:
            alternatives.append(sec_item)

    return {
        "headline": config["headline"],
        "message": config["message"],
        "mood_booster": config["mood_booster"],
        "severity": "priority" if crisis_flagged else "gentle",
        "primary_activity": primary_item,
        "alternatives": alternatives,
    }
