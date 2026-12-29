// MoodMate — Phase 1 Clickable Prototype Content
// ALL CONTENT BELOW IS DRAFT PLACEHOLDER TEXT FOR USABILITY TESTING ONLY.
// Requires formal review and sign-off by a qualified counsellor before any student release.
// Zero raw GoEmotions Reddit text is used anywhere in this file.

window.MOODMATE_DATA = {
  meta: {
    version: "0.1.0-prototype",
    reviewStatus: "DRAFT — Pending counsellor approval",
    helplineVerificationNote:
      "Unverified placeholder numbers. Verify Tele-MANAS and Childline from official government sources before release."
  },

  families: [
    {
      id: "high-energy-unpleasant",
      label: "Tense & Heated",
      description: "Strong feelings that rev your body up — like a racing heart or tight shoulders.",
      shape: "triangle",
      colorVar: "--fam-coral"
    },
    {
      id: "low-energy-heavy",
      label: "Heavy & Low",
      description: "Feelings that drain your energy or make you want to pull back.",
      shape: "droplet",
      colorVar: "--fam-indigo"
    },
    {
      id: "social-reflective",
      label: "Social & Reflective",
      description: "Feelings about how things land with other people, or what grabs your attention.",
      shape: "diamond",
      colorVar: "--fam-amber"
    },
    {
      id: "pleasant-steady",
      label: "Light & Steady",
      description: "Feelings that lift you up, settle your body, or connect you to what went well.",
      shape: "circle",
      colorVar: "--fam-teal"
    }
  ],

  // Core 10 from the 5 confusable pairs + Provisional extra 6 (Decision D3 pending confirmation)
  emotions: [
    {
      id: "anger",
      name: "Anger",
      family: "high-energy-unpleasant",
      isCore: true,
      iconKey: "bolt",
      definition: "A strong push-back feeling when something seems unfair, disrespectful, or crosses an important line.",
      bodySignals: ["Hot face or clenched jaw", "Tight fists or tense shoulders", "Urge to argue or walk out"],
      triggers: ["Being blamed for something you didn't do", "A friend breaking a promise in front of others", "Repeated unfair rules"],
      example: "Your teammate takes credit for the slide deck you stayed up late finishing.",
      lookAlikes: ["annoyance", "disgust"],
      contrastNote: "Stronger and more tied to fairness or boundaries than everyday annoyance."
    },
    {
      id: "annoyance",
      name: "Annoyance",
      family: "high-energy-unpleasant",
      isCore: true,
      iconKey: "spark",
      definition: "A milder, prickly irritation at a small interruption, delay, or repeated habit.",
      bodySignals: ["Eye-roll or heavy sigh", "Mild restlessness", "Wanting to get away from the noise"],
      triggers: ["Someone clicking a pen during a test", "Slow Wi-Fi right when uploading homework", "Getting interrupted mid-sentence"],
      example: "The person behind you keeps tapping your chair during revision.",
      lookAlikes: ["anger", "disappointment"],
      contrastNote: "Usually fades once the interruption stops — unlike anger, which feels deeper and more charged."
    },
    {
      id: "nervousness",
      name: "Nervousness",
      family: "high-energy-unpleasant",
      isCore: true,
      iconKey: "wave",
      definition: "Restless worry about something coming up where you care about the outcome. (Draft note: overlaps with everyday 'anxiety' — wording pending counsellor sign-off.)",
      bodySignals: ["Butterflies in the stomach", "Fidgeting hands or bouncing knee", "Fast 'what if...' thoughts"],
      triggers: ["Waiting to be called up for a presentation", "Opening exam results", "Entering a new tuition batch"],
      example: "Your hands feel shaky five minutes before your viva begins.",
      lookAlikes: ["fear", "embarrassment"],
      contrastNote: "Points toward an uncertain *upcoming* event, not an immediate physical threat."
    },
    {
      id: "fear",
      name: "Fear",
      family: "high-energy-unpleasant",
      isCore: true,
      iconKey: "shield",
      definition: "An alarm feeling telling you something feels unsafe or dangerous right now.",
      bodySignals: ["Pounding heart and shallow breath", "Freezing up or wanting to leave immediately", "Wide-awake focus on the threat"],
      triggers: ["Walking home alone down a very dark lane", "A sudden loud crash or shouting fight", "A bike nearly skidding near you"],
      example: "A stray dog suddenly charges toward you as you step off the bus.",
      lookAlikes: ["nervousness", "surprise"],
      contrastNote: "About immediate safety or danger, whereas nervousness is usually anticipatory worry."
    },
    {
      id: "sadness",
      name: "Sadness",
      family: "low-energy-heavy",
      isCore: true,
      iconKey: "rain",
      definition: "A heavy, aching feeling after a loss, disconnection, or something meaningful ending.",
      bodySignals: ["Heavy chest or lump in the throat", "Low energy, wanting quiet", "Slowed thoughts or tears"],
      triggers: ["A close friend transferring to another school", "Missing someone far away", "Feeling left out of a group you care about"],
      example: "The last day of school feels quiet once everyone packs up their bags.",
      lookAlikes: ["disappointment", "remorse"],
      contrastNote: "Stays longer and relates to loss or disconnection; disappointment is tied specifically to an unmet hope."
    },
    {
      id: "disappointment",
      name: "Disappointment",
      family: "low-energy-heavy",
      isCore: true,
      iconKey: "arrow-down",
      definition: "A let-down feeling when something you hoped for or worked toward falls short.",
      bodySignals: ["Sinking stomach", "Slumped shoulders", "Sighing and thinking 'I thought it would go differently'"],
      triggers: ["Scoring below your goal after studying hard", "A school trip getting cancelled", "A friend bailing on plans last minute"],
      example: "You practised all month for the inter-school quiz, and rain cancels it on Friday morning.",
      lookAlikes: ["sadness", "annoyance"],
      contrastNote: "Built around a specific expectation not matching reality."
    },
    {
      id: "disgust",
      name: "Disgust",
      family: "low-energy-heavy",
      isCore: false,
      iconKey: "x-circle",
      definition: "A strong urge to pull away from something that feels gross, unpleasant, or morally wrong.",
      bodySignals: ["Scrunched nose or tight throat", "Turning your face or body away", "Feeling put off"],
      triggers: ["Spoiled food or an unhygienic washroom", "Witnessing mean bullying or cheating", "Cruel gossip about a classmate"],
      example: "You hear two classmates mocking a younger student just to get laughs.",
      lookAlikes: ["anger", "annoyance"],
      contrastNote: "Provisional extra emotion (D3) — centres on revulsion/pushing away rather than fighting back."
    },
    {
      id: "embarrassment",
      name: "Embarrassment",
      family: "social-reflective",
      isCore: true,
      iconKey: "blush",
      definition: "Hot self-consciousness when others notice an awkward mistake or you feel exposed.",
      bodySignals: ["Blushing or warm ears", "Wanting to hide or laugh it off", "Replaying the moment in your head"],
      triggers: ["Tripping in the school corridor", "Forgetting your line on stage", "Accidentally sending a message to the wrong group"],
      example: "You wave back enthusiastically at someone who was actually waving behind you.",
      lookAlikes: ["remorse", "nervousness"],
      contrastNote: "About being *seen* in an awkward moment — you didn't necessarily hurt anyone."
    },
    {
      id: "remorse",
      name: "Remorse",
      family: "social-reflective",
      isCore: true,
      iconKey: "heart-crack",
      definition: "Deep regret after doing something that hurt someone or went against your own values.",
      bodySignals: ["Heavy knot in the stomach", "Restless urge to apologize or fix it", "Quietly thinking 'I wish I hadn't done that'"],
      triggers: ["Snapping harshly at a sibling or parent", "Sharing a secret a friend trusted you with", "Ignoring someone who needed help"],
      example: "You realize your sarcastic joke actually made your friend go silent all lunch break.",
      lookAlikes: ["embarrassment", "sadness"],
      contrastNote: "Focuses on the *harm or impact on someone else* — not just looking awkward."
    },
    {
      id: "admiration",
      name: "Admiration",
      family: "social-reflective",
      isCore: false,
      iconKey: "star",
      definition: "Warm respect when you notice real skill, kindness, or courage in someone else.",
      bodySignals: ["Uplifted chest", "Focused attention", "Wanting to say 'well done' or learn from them"],
      triggers: ["A classmate calmly defending a new student", "An older sibling balancing work and study", "A great stage performance"],
      example: "You watch a quiet teammate step up and solve a tough debate point smoothly.",
      lookAlikes: ["gratitude", "pride"],
      contrastNote: "Provisional extra emotion (D3) — directed toward someone else's qualities."
    },
    {
      id: "curiosity",
      name: "Curiosity",
      family: "social-reflective",
      isCore: false,
      iconKey: "compass",
      definition: "An open, eager pull to explore something new, puzzling, or surprising.",
      bodySignals: ["Leaning forward", "Bright, alert focus", "Questions popping into your mind"],
      triggers: ["A science demo you can't explain yet", "Hearing someone's different point of view", "Discovering a new hobby or topic"],
      example: "You want to find out how your classmate built a solar fan from scrap parts.",
      lookAlikes: ["amusement", "nervousness"],
      contrastNote: "Provisional extra emotion (D3) — energizes exploration rather than warning you off."
    },
    {
      id: "joy",
      name: "Joy",
      family: "pleasant-steady",
      isCore: true,
      iconKey: "sun",
      definition: "Bright, full-hearted happiness when something genuinely good happens right now.",
      bodySignals: ["Easy smile or laughter", "Light, energized chest", "Wanting to share the moment"],
      triggers: ["Laughing with close friends during lunch", "Nailing a song or goal you love", "Good family news"],
      example: "Your whole group bursts out laughing when the school skit actually steals the show.",
      lookAlikes: ["relief", "amusement"],
      contrastNote: "Comes from something *good arriving*, not just something stressful ending."
    },
    {
      id: "relief",
      name: "Relief",
      family: "pleasant-steady",
      isCore: true,
      iconKey: "feather",
      definition: "The exhale you feel when worry, pressure, or danger finally passes.",
      bodySignals: ["Long exhale and dropping shoulders", "Stomach unclenching", "Feeling light enough to sit back"],
      triggers: ["Walking out of your last board exam", "Finding out a missed message wasn't bad news", "Locating a lost bus pass"],
      example: "The teacher checks again and finds the assignment you thought had gone missing.",
      lookAlikes: ["joy", "gratitude"],
      contrastNote: "Specifically follows *tension or fear lifting* — often quieter than joy."
    },
    {
      id: "gratitude",
      name: "Gratitude",
      family: "pleasant-steady",
      isCore: false,
      iconKey: "leaf",
      definition: "Warm appreciation for help, care, or something good you didn't have to earn alone.",
      bodySignals: ["Soft smile", "Warmth in the chest", "Urge to say thank you"],
      triggers: ["A friend sharing notes when you were unwell", "A parent packing food before a late class", "A teacher giving patient feedback"],
      example: "Your friend waits after school so you don't have to walk to the bus stop alone.",
      lookAlikes: ["admiration", "relief"],
      contrastNote: "Provisional extra emotion (D3) — centres on appreciating a gift or kindness received."
    },
    {
      id: "pride",
      name: "Pride",
      family: "pleasant-steady",
      isCore: false,
      iconKey: "award",
      definition: "Steady satisfaction in effort, growth, or a step you worked hard to achieve.",
      bodySignals: ["Standing a little taller", "Quiet, warm confidence", "Feeling 'I stuck with it'"],
      triggers: ["Improving a tough subject score", "Speaking up kindly even when shy", "Finishing a project on time"],
      example: "You finally solve the maths problem type that baffled you two weeks ago.",
      lookAlikes: ["joy", "admiration"],
      contrastNote: "Provisional extra emotion (D3) — tied to your own effort or values."
    },
    {
      id: "amusement",
      name: "Amusement",
      family: "pleasant-steady",
      isCore: false,
      iconKey: "smile",
      definition: "Light, playful enjoyment at something funny, clever, or unexpectedly silly.",
      bodySignals: ["Chuckle or grin", "Relaxed face", "Lightness around the eyes"],
      triggers: ["A harmless typo in the class chat", "A dog wandering into assembly", "A friend's deadpan joke"],
      example: "Your lab partner drops a plastic spoon and salutes it like a dramatic movie hero.",
      lookAlikes: ["joy", "curiosity"],
      contrastNote: "Provisional extra emotion (D3) — sparked by humour or playfulness rather than deeper fulfilment."
    }
  ],

  lessons: [
    {
      id: "pair-anger-annoyance",
      pairSlug: "anger-annoyance",
      title: "Anger vs Annoyance",
      emotions: ["anger", "annoyance"],
      estMinutes: 3,
      summary: "Why some moments spark a quick sting while others feel deep and unfair.",
      steps: [
        {
          heading: "The quick test",
          body: "Ask yourself: 'Is this a small interruption, or did something important feel unfair?'",
          bullets: [
            "Annoyance = prickly, smaller, usually fades when the distraction stops.",
            "Anger = stronger heat, tied to respect, fairness, or someone crossing a line."
          ]
        },
        {
          heading: "Spot the difference in real life",
          compareLeft: {
            label: "Annoyance",
            text: "A classmate borrows your eraser without asking and forgets to hand it back for ten minutes."
          },
          compareRight: {
            label: "Anger",
            text: "A classmate tells the teacher you didn't help at all on a project you mostly built."
          }
        },
        {
          heading: "Both can show up together",
          body: "Little annoyances can pile up on a tired day and tip into anger. Naming annoyance early gives you more choices before things boil over."
        }
      ]
    },
    {
      id: "pair-nervousness-fear",
      pairSlug: "nervousness-fear",
      title: "Nervousness vs Fear",
      emotions: ["nervousness", "fear"],
      estMinutes: 4,
      summary: "Sorting everyday 'what-if' worry (often called anxiety) from immediate danger.",
      steps: [
        {
          heading: "Time is the big clue",
          body: "Both make your heart beat faster — so your body signals can feel almost identical.",
          bullets: [
            "Nervousness = focused on something *coming up* where you care about how it goes (e.g., an exam or speech).",
            "Fear = focused on *right now* when your brain senses immediate safety risk."
          ]
        },
        {
          heading: "Spot the difference in real life",
          compareLeft: {
            label: "Nervousness",
            text: "Pacing before entering the hall for your practical exam, imagining tough questions."
          },
          compareRight: {
            label: "Fear",
            text: "Smelling smoke in a crowded stairwell or almost getting hit by a speeding scooter."
          }
        },
        {
          heading: "A note on the word 'anxiety'",
          body: "Students often use 'anxiety' for strong, sticky nervousness or worry. (Draft note: exact anxiety definition will be finalized with our counsellor.)"
        }
      ]
    },
    {
      id: "pair-sadness-disappointment",
      pairSlug: "sadness-disappointment",
      title: "Sadness vs Disappointment",
      emotions: ["sadness", "disappointment"],
      estMinutes: 3,
      summary: "Unmet hopes vs deeper feelings of loss or disconnection.",
      steps: [
        {
          heading: "Hope vs Loss",
          body: "Disappointment says 'I expected something better.' Sadness says 'I lost something or someone that mattered.'"
        },
        {
          heading: "Spot the difference",
          compareLeft: {
            label: "Disappointment",
            text: "Rain washes out the match you trained all week to play."
          },
          compareRight: {
            label: "Sadness",
            text: "Your closest friend moves to a different city and the classroom feels empty."
          }
        }
      ]
    },
    {
      id: "pair-embarrassment-remorse",
      pairSlug: "embarrassment-remorse",
      title: "Embarrassment vs Remorse",
      emotions: ["embarrassment", "remorse"],
      estMinutes: 3,
      summary: "Feeling exposed in front of others vs regretting harm to someone else.",
      steps: [
        {
          heading: "Who is hurt?",
          body: "Embarrassment is mostly about *how you look*. Remorse is about *how your action affected someone else*."
        },
        {
          heading: "Spot the difference",
          compareLeft: {
            label: "Embarrassment",
            text: "Your voice cracks loudly while reading an announcement on stage."
          },
          compareRight: {
            label: "Remorse",
            text: "You blurt out a harsh comment about a friend's marks and see their face fall."
          }
        }
      ]
    },
    {
      id: "pair-joy-relief",
      pairSlug: "joy-relief",
      title: "Joy vs Relief",
      emotions: ["joy", "relief"],
      estMinutes: 3,
      summary: "Good things arriving vs heavy tension finally lifting.",
      steps: [
        {
          heading: "Energy shift",
          body: "Joy lifts you *up* because something wonderful happened. Relief lets you *drop your shoulders* because a worry ended."
        },
        {
          heading: "Spot the difference",
          compareLeft: {
            label: "Joy",
            text: "Your friends surprise you with a handmade card on your birthday."
          },
          compareRight: {
            label: "Relief",
            text: "You discover the assignment file did upload right before the deadline."
          }
        }
      ]
    }
  ],

  // Freshly authored Indian school-life practice scenarios (multi-select, multiple valid answers)
  scenarios: [
    {
      id: "sc-01",
      pairSlug: "anger-annoyance",
      prompt: "During group work, your partner scrolls on their phone for 20 minutes while you finish the chart alone. Then the teacher says, 'Great job to both of you!' What fits best?",
      options: ["anger", "annoyance", "disappointment", "embarrassment"],
      validIds: ["anger", "annoyance", "disappointment"],
      bestPairs: ["anger", "annoyance"],
      explanations: {
        anger: "Valid — taking equal credit for unequal work feels genuinely unfair.",
        annoyance: "Also valid — being ignored while working is irritating in the moment.",
        disappointment: "Reasonable too — you may have hoped your partner would step up.",
        embarrassment: "Less likely — you didn't do anything awkward or exposed."
      }
    },
    {
      id: "sc-02",
      pairSlug: "nervousness-fear",
      prompt: "Your turn for the English elocution is in two names. Your palms feel damp and your mind keeps looping, 'What if I blank out?' What emotion is closest?",
      options: ["nervousness", "fear", "embarrassment", "relief"],
      validIds: ["nervousness"],
      bestPairs: ["nervousness", "fear"],
      explanations: {
        nervousness: "Closest fit — this is classic anticipatory worry about a performance you care about.",
        fear: "Look-alike! Your heart races like fear, but there's no immediate physical danger — it's worry about what *might* happen.",
        embarrassment: "You haven't slipped up publicly yet; you're worrying beforehand.",
        relief: "Relief would come *after* you finish and step off the stage."
      }
    },
    {
      id: "sc-03",
      pairSlug: "embarrassment-remorse",
      prompt: "Trying to get a laugh in the WhatsApp class group, you forward an awkward screenshot of a classmate. Later they message you privately: 'That really hurt.' What fits now?",
      options: ["remorse", "embarrassment", "sadness", "amusement"],
      validIds: ["remorse", "embarrassment"],
      bestPairs: ["embarrassment", "remorse"],
      explanations: {
        remorse: "Core match — your action hurt another person, and remorse urges you to own it and repair trust.",
        embarrassment: "Also possible — being called out can feel hot and uncomfortable alongside regret.",
        sadness: "Could appear softly afterward, though remorse is more specific about responsibility.",
        amusement: "Not a match once you realize the joke came at someone's expense."
      }
    },
    {
      id: "sc-04",
      pairSlug: "joy-relief",
      prompt: "You thought you had left your hall ticket at home right before the exam gate closed. You unzip the side pocket — it's right there! What do you feel first?",
      options: ["relief", "joy", "gratitude", "nervousness"],
      validIds: ["relief", "gratitude"],
      bestPairs: ["joy", "relief"],
      explanations: {
        relief: "Strongest match — a sudden wave of tension just vanished, letting you exhale.",
        joy: "Look-alike! Nothing brand-new or celebratory happened — a crisis was avoided, which makes it relief rather than joy.",
        gratitude: "Could follow right after ('thank goodness!').",
        nervousness: "May linger faintly for the exam itself, though the ticket panic has passed."
      }
    },
    {
      id: "sc-05",
      pairSlug: "sadness-disappointment",
      prompt: "You revised physics every evening for two weeks aiming for 90%, and the sheet comes back at 74%. What fits best?",
      options: ["disappointment", "sadness", "anger", "pride"],
      validIds: ["disappointment", "sadness"],
      bestPairs: ["sadness", "disappointment"],
      explanations: {
        disappointment: "Closest match — your effort met an outcome lower than what you hoped for.",
        sadness: "Also valid if the score feels like a heavier blow or weighs on your confidence.",
        anger: "Possible if you feel the marking was unfair, though less clear from this prompt.",
        pride: "Hard to feel right away, though sticking with two weeks of study still counts."
      }
    }
  ],

  toolbox: [
    {
      id: "tool-breathing",
      category: "Breathing",
      title: "Box Breathing (4–4–4–4)",
      duration: "2 min",
      type: "breathing",
      description: "Slow, steady breaths to help take the edge off a racing heart or tight shoulders.",
      steps: [
        "Breathe in slowly through your nose for 4 seconds.",
        "Hold gently for 4 seconds (no straining).",
        "Breathe out softly for 4 seconds.",
        "Pause comfortably for 4 seconds, then repeat 3–4 rounds."
      ]
    },
    {
      id: "tool-grounding",
      category: "Grounding",
      title: "5–4–3–2–1 Room Check",
      duration: "3 min",
      type: "steps",
      description: "Brings your attention out of 'what-if' loops and back into the room around you.",
      steps: [
        "Notice 5 things you can see (e.g., ceiling fan, notebook corner, window light).",
        "Notice 4 things you can touch (desk edge, sleeve fabric, floor under feet).",
        "Notice 3 sounds you can hear near or far.",
        "Notice 2 scents (or pick two calm scents you know well).",
        "Notice 1 steady thing in your body (your feet resting flat)."
      ]
    },
    {
      id: "tool-reframing",
      category: "Reframing",
      title: "Pause & Check the Facts",
      duration: "3 min",
      type: "steps",
      description: "Gentle questions to test a loud worry thought without pretending everything is fine.",
      steps: [
        "Name what happened in one plain sentence (no labels, just facts).",
        "Spot the exact emotion — for example, 'nervousness' vs 'anger'.",
        "Ask: 'Is there another possible explanation besides the worst one?'",
        "Pick one tiny, doable next step for the next 10 minutes."
      ]
    },
    {
      id: "tool-talking",
      category: "Talking to someone",
      title: "Simple Conversation Starters",
      duration: "Anytime",
      type: "steps",
      description: "Words you can borrow when starting a tough chat feels awkward.",
      steps: [
        "To a friend: 'Hey, I'm not sure how to say this yet — can I just vent for two minutes?'",
        "To a parent: 'I'm feeling a bit overwhelmed about school today. Can we talk after dinner?'",
        "To a teacher/counsellor: 'I wanted to check in about something that's been distracting me lately.'"
      ]
    }
  ],

  helpContacts: [
    {
      id: "school-counsellor",
      scope: "school",
      title: "School Counsellor (Sample)",
      subtitle: "Room 204, Main Block · Mon–Fri, 10:00 AM–2:00 PM",
      actionLabel: "Ask to book a quiet slot",
      note: "Replace with verified school contact hours before any pilot."
    },
    {
      id: "tele-manas",
      scope: "national",
      title: "Tele-MANAS",
      phone: "14416",
      subtitle: "National mental health helpline (verify 24×7/languages before release)",
      verified: false
    },
    {
      id: "childline",
      scope: "national",
      title: "Childline India",
      phone: "1098",
      subtitle: "Helpline for children and teenagers (verify active routing before release)",
      verified: false
    }
  ],

  // Safe deterministic DEMO keywords only — real list must be drafted and approved by a qualified counsellor.
  // Contains zero graphic self-harm methods.
  crisisDemoKeywords: [
    "hurt myself",
    "end my life",
    "want to die",
    "not safe at home",
    "unsafe right now",
    "harm myself",
    "give up on living"
  ]
};
