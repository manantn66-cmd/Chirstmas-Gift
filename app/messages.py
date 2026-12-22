from __future__ import annotations

import sqlite3
from typing import Dict, List

QUESTIONS: List[Dict] = [
    {
        "key": "bond",
        "title": "A Secret Letter",
        "interaction": "tear_letter",
        "prompt": "What is your bond with them?",
        "options": [
            "Best Friend",
            "Soulmate / Partner",
            "Sibling / Family",
            "Close Colleague",
            "Childhood Friend",
            "Other",
        ],
    },
    {
        "key": "admire",
        "title": "A Wrapped Gift Box",
        "interaction": "tap_box",
        "prompt": "What do you admire most about them?",
        "options": [
            "Their contagious laugh",
            "Always having my back",
            "Their kindness & warmth",
            "Their crazy sense of humor",
            "How deeply they care",
            "Other",
        ],
    },
    {
        "key": "memory",
        "title": "Festive Balloons",
        "interaction": "pop_balloon",
        "prompt": "What is your favourite memory together?",
        "options": [
            "Late-night talks",
            "A fun trip or adventure",
            "Laughing till we cried",
            "Celebrating a big milestone",
            "Quiet everyday moments",
            "Other",
        ],
    },
    {
        "key": "vibe",
        "title": "A Frosted Card",
        "interaction": "scratch_card",
        "prompt": "Which vibe describes them best?",
        "options": [
            "Pure sunshine",
            "Chaotic in the best way",
            "Calm & comforting",
            "Bold & fearless",
            "Sweet & thoughtful",
            "Other",
        ],
    },
    {
        "key": "wish",
        "title": "A Ribbon Scroll",
        "interaction": "pull_ribbon",
        "prompt": "What do you wish for them this coming year?",
        "options": [
            "Endless joy & peace",
            "Big dreams coming true",
            "Adventures & travel",
            "Love & good health",
            "More memories with me",
            "Other",
        ],
    },
    {
        "key": "spirit",
        "title": "A Magic Snow Globe",
        "interaction": "snow_globe",
        "prompt": "Which Christmas spirit do they bring to your life?",
        "options": [
            "Warmth like hot cocoa",
            "Sparkle like fairy lights",
            "Joy like morning snow",
            "Magic like a midnight wish",
            "Comfort like home",
            "Other",
        ],
    },
]

# Curated message database seeded into SQLite on startup.
# Placeholders: {recipient}, {sender}, {answer}
CURATED_TEMPLATES: List[tuple[str, str, str]] = [
    # --- Bond ---
    ("bond", "Best Friend",
     "Dear {recipient}, having you as a best friend is honestly one of the greatest gifts life has ever wrapped for {sender}. Through every wild plan, quiet evening, and unexpected twist, you've been the kind of rare friend who turns ordinary days into stories worth keeping forever. Merry Christmas to the friend who feels like home."),
    ("bond", "Soulmate / Partner",
     "My dearest {recipient}, this Christmas feels extra bright simply because {sender} gets to walk through life beside you. Being your partner means every season glows a little warmer, every laugh echoes a little longer, and every dream feels closer. Thank you for being my favourite person in every room."),
    ("bond", "Sibling / Family",
     "Hey {recipient}, no matter how many Christmases roll by, {sender} is endlessly grateful to call you family. You've seen every side of me, stayed through the loud moments and the quiet ones, and kept our bond stronger than anything else. Wishing you the coziest holiday filled with everything you love."),
    ("bond", "Close Colleague",
     "Dear {recipient}, {sender} wanted to send a special Christmas note to thank you for making workdays genuinely brighter. Having a colleague who brings real camaraderie, support, and laughter turns busy weeks into something worth smiling about. Here's to another awesome year ahead!"),
    ("bond", "Childhood Friend",
     "Dear {recipient}, from the old days right up to this Christmas, {sender} still treasures the fact that we've grown up side by side. It's rare to find a friendship that keeps its spark across the years, and you've never lost the magic that made us click from the start."),
    ("bond", "__custom__",
     "Dear {recipient}, when {sender} thinks about what you mean to them, one phrase shines brightest: \"{answer}\". That bond is truly one of a kind, and this Christmas is the perfect moment to celebrate how lucky we are to share it."),

    # --- Admire ---
    ("admire", "Their contagious laugh",
     "One of the things {sender} loves most about you, {recipient}, is your contagious laugh. The second you start laughing, the whole room lights up and worries fade away. Please never stop sharing that sound—it's pure holiday magic all year round."),
    ("admire", "Always having my back",
     "{recipient}, {sender} deeply admires the way you always have their back without hesitation. Whether life feels celebratory or chaotic, knowing you're standing in my corner brings a peace that money can't buy. You are loyalty and heart rolled into one."),
    ("admire", "Their kindness & warmth",
     "In a world that rushes by, {recipient}, your kindness and warmth stop people in their tracks. {sender} notices the small thoughtful things you do—even when you think no one sees them—and admires the gentle light you carry everywhere you go."),
    ("admire", "Their crazy sense of humor",
     "{recipient}, nobody—and {sender} truly means nobody—matches your wonderfully crazy sense of humor. You can rescue any stressful day with one perfectly timed joke. May your Christmas be packed with nonstop giggles and zero boring moments."),
    ("admire", "How deeply they care",
     "{sender} admires how deeply and genuinely you care, {recipient}. You listen with your whole heart, remember the little details, and make the people around you feel genuinely valued. That kind of empathy is a rare gift."),
    ("admire", "__custom__",
     "Of all your wonderful qualities, {recipient}, {sender} admires this most: \"{answer}\". It's something that sets you apart in the best way and makes you unforgettable to everyone around you."),

    # --- Memory ---
    ("memory", "Late-night talks",
     "If {sender} could bottle up one memory with you, {recipient}, it would be those late-night talks where hours disappeared like minutes. Honest thoughts, silly tangents, and quiet understanding—those conversations are treasures kept close all year."),
    ("memory", "A fun trip or adventure",
     "{sender} still smiles thinking back to our fun trip and adventure together, {recipient}. Every detour, playlist, snapshot, and inside joke from that journey proved that the best destination is always wherever good company goes."),
    ("memory", "Laughing till we cried",
     "Nothing beats those moments with you, {recipient}, when we laughed until we literally cried. {sender} replays those hilarious scenes whenever a pick-me-up is needed—thank you for creating memories that still hurt our cheeks just thinking about them!"),
    ("memory", "Celebrating a big milestone",
     "Celebrating a big milestone alongside you, {recipient}, meant the world to {sender}. Watching hard work turn into pure happiness—and cheering side by side—reminded me how sweet victories are when shared with the right person."),
    ("memory", "Quiet everyday moments",
     "It doesn't take a grand occasion for {sender} to feel grateful for you, {recipient}. Those quiet everyday moments—random check-ins, shared smiles, simple hangouts—are the real heartbeat of our memories and the ones cherished most."),
    ("memory", "__custom__",
     "When {sender} opens the memory scrapbook with you, {recipient}, this one glows right at the front: \"{answer}\". Thank you for filling the calendar with moments worth keeping forever."),

    # --- Vibe ---
    ("vibe", "Pure sunshine",
     "Your energy is honestly pure sunshine, {recipient}. Even on cold December nights, {sender} feels the warmth you bring into every conversation. Keep shining effortlessly—you make everyone's forecast brighter."),
    ("vibe", "Chaotic in the best way",
     "{recipient}, you are gloriously chaotic in the very best way! {sender} never knows what brilliant idea, unexpected story, or spontaneous plot twist you'll bring next—and life would be way too predictable without you."),
    ("vibe", "Calm & comforting",
     "There is something wonderfully calm and comforting about your vibe, {recipient}. Being around you feels like wrapping up in a soft blanket beside twinkling lights, and {sender} values that steady peace more than words can say."),
    ("vibe", "Bold & fearless",
     "{recipient}, your bold and fearless spirit inspires {sender} every single time. You chase what matters, stay true to yourself, and face new chapters with courage. Here's to another year of owning every room you step into."),
    ("vibe", "Sweet & thoughtful",
     "You have such a sweet and thoughtful soul, {recipient}. {sender} loves how effortlessly you notice what people need and sprinkle kindness into the details. You truly make the world feel softer and brighter."),
    ("vibe", "__custom__",
     "If {sender} had to capture your whole vibe in a single phrase, {recipient}, it would be: \"{answer}\". Unmistakably you, impossible to imitate, and endlessly appreciated."),

    # --- Wish ---
    ("wish", "Endless joy & peace",
     "As the new year unwraps itself, {sender}'s biggest wish for you, {recipient}, is endless joy and deep peace. May your mornings feel light, your evenings feel restful, and your heart always find quiet reasons to smile."),
    ("wish", "Big dreams coming true",
     "This coming year, {sender} is wishing that every big dream you've worked for finally comes true, {recipient}. May doors fly open, confidence stay high, and your biggest goals turn into proud celebrations."),
    ("wish", "Adventures & travel",
     "Here's to stamped passports, scenic roads, and unforgettable surprises! {sender} wishes you a year bursting with adventures and travel, {recipient}—new places to explore, new food to taste, and stories you'll tell for decades."),
    ("wish", "Love & good health",
     "Above everything else, {sender} wishes you abundant love and glowing good health, {recipient}. May you always be surrounded by people who adore you and have the energy to enjoy every beautiful moment ahead."),
    ("wish", "More memories with me",
     "{sender}'s selfish-but-sweet wish for next year, {recipient}? Even more memories with you! More spontaneous laughs, more cozy catch-ups, more photos for the gallery, and plenty more adventures side by side."),
    ("wish", "__custom__",
     "Looking toward the year ahead, {sender} tucked a very special wish beneath your tree, {recipient}: \"{answer}\". May every single part of it come true for you!"),

    # --- Spirit ---
    ("spirit", "Warmth like hot cocoa",
     "In {sender}'s life, you bring a Christmas spirit that feels just like warmth from a mug of hot cocoa, {recipient}—sweet, soothing, and instantly making even the chilliest days feel cozy and safe."),
    ("spirit", "Sparkle like fairy lights",
     "You bring sparkle like fairy lights, {recipient}! Just like glowing bulbs across a dark December sky, you turn ordinary corners of {sender}'s life into something magical, bright, and impossible not to smile at."),
    ("spirit", "Joy like morning snow",
     "Being around you brings joy like fresh morning snow, {recipient}—exciting, crisp, full of wonder, and making {sender} want to pause everything just to soak in the happiness of the moment."),
    ("spirit", "Magic like a midnight wish",
     "You carry a magic like a midnight wish on Christmas Eve, {recipient}. Talking with you makes {sender} believe that good things are always right around the corner and that the best chapters are still ahead."),
    ("spirit", "Comfort like home",
     "Of all the holiday feelings, you bring the rarest one: comfort like home, {recipient}. No matter how busy or distant life gets, {sender} always knows there's warmth, trust, and a welcoming heart with you."),
    ("spirit", "__custom__",
     "To {sender}, the Christmas spirit you bring to life feels like this: \"{answer}\". Thank you for making this season—and every season—feel genuinely special, {recipient}."),
]


def get_question_map() -> Dict[str, Dict]:
    return {q["key"]: q for q in QUESTIONS}


def seed_templates(conn: sqlite3.Connection) -> None:
    conn.executemany(
        """
        INSERT OR IGNORE INTO message_templates (question_key, option_value, template_text)
        VALUES (?, ?, ?)
        """,
        CURATED_TEMPLATES,
    )
    conn.commit()


def generate_personalized_message(
    conn: sqlite3.Connection,
    question_key: str,
    selected_option: str,
    custom_text: str | None,
    recipient_name: str,
    sender_name: str,
) -> tuple[str, str]:
    """Return (final_answer_text, rendered_message) from SQLite templates."""
    cleaned_custom = (custom_text or "").strip()
    is_other = selected_option.strip().lower() == "other"
    answer_text = cleaned_custom if (is_other and cleaned_custom) else selected_option.strip()

    row = None
    if not is_other:
        row = conn.execute(
            """
            SELECT template_text FROM message_templates
            WHERE question_key = ? AND option_value = ?
            """,
            (question_key, answer_text),
        ).fetchone()

    if row is None:
        row = conn.execute(
            """
            SELECT template_text FROM message_templates
            WHERE question_key = ? AND option_value = '__custom__'
            """,
            (question_key,),
        ).fetchone()

    if row is not None:
        template = row[0]
    else:
        template = (
            "Dear {recipient}, {sender} wanted to share this special thought with you: "
            "\"{answer}\". Wishing you a truly magical Christmas!"
        )

    rendered = template.format(
        recipient=recipient_name,
        sender=sender_name,
        answer=answer_text or "you mean so much",
    )
    return answer_text or "A special note", rendered
