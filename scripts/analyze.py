import collections
import datetime as dt
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "messages.json"
OUT = ROOT / "public" / "data"
OUT.mkdir(parents=True, exist_ok=True)
START, END = dt.date(2026, 1, 1), dt.date(2026, 12, 26)
MOSCOW = dt.timezone(dt.timedelta(hours=3), name="MSK")
DISPLAY_NAMES = {"user964264865": "Андрюша", "user5070673051": "Васечка"}

def moscow_time(message):
    return dt.datetime.fromtimestamp(int(message["date_unixtime"]), tz=MOSCOW)

def text_of(value):
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return "".join(x if isinstance(x, str) else x.get("text", "") for x in value)
    return ""

def save(name, value):
    (OUT / (name + ".json")).write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

with SOURCE.open(encoding="utf-8") as f:
    export = json.load(f)
messages = export["messages"]
selected = [m for m in messages if START <= moscow_time(m).date() <= END]
regular = [m for m in selected if m.get("type") == "message"]
names = {}
for m in regular:
    if m.get("from_id"):
        names[m["from_id"]] = DISPLAY_NAMES.get(m["from_id"], m.get("from", m["from_id"]))
days = collections.defaultdict(collections.Counter)
hours = [0] * 24
weekdays = [0] * 7
months = [0] * 12
weeks = collections.Counter()
media = collections.Counter()
words = collections.Counter()
emoji = collections.Counter()
chars = total_words = text_messages = reactions = voice_seconds = 0
patterns = {
    "love": re.compile(r"\b(?:люблю\s+(?:тебя|тя|теб)|(?:тебя|тя|теб)\s+люблю|лю)\b", re.I),
    "morning": re.compile(r"добр\w*\s+утр\w*", re.I),
    "night": re.compile(r"спокойн\w*\s+ноч\w*", re.I),
    "sweet_dreams": re.compile(r"сладк\w*\s+сн(?:ов|а)", re.I),
    "miss": re.compile(r"скуча[юемл]|соскучил", re.I),
}
phrases = collections.Counter()
stop = set("это как что так вот мне тебя тебе меня они она его уже ещё еще там тут очень просто если когда где кто да нет ну же бы ли из на и а я в с у о по к за не мы вы ты он то от для но про все всё был была было есть мой моя мое моё".split())
for m in regular:
    date = moscow_time(m)
    key = date.date().isoformat()
    days[key][m.get("from_id", "unknown")] += 1
    hours[date.hour] += 1
    weekdays[date.weekday()] += 1
    months[date.month - 1] += 1
    iso = date.isocalendar()
    weeks[f"{iso.year}-W{iso.week:02}"] += 1
    if "photo" in m:
        media["photo"] += 1
    if m.get("media_type"):
        media[m["media_type"]] += 1
    if m.get("media_type") == "voice_message":
        voice_seconds += m.get("duration_seconds", 0)
    reactions += sum(r.get("count", 0) for r in m.get("reactions", []))
    text = text_of(m.get("text", ""))
    if text:
        text_messages += 1
        chars += len(text)
        tokens = re.findall(r"[а-яёa-z]+", text.lower())
        total_words += len(tokens)
        words.update(w for w in tokens if len(w) > 2 and w not in stop)
        emoji.update(c for c in text if ord(c) >= 0x1F300 and ord(c) <= 0x1FAFF)
        for label, pattern in patterns.items():
            phrases[label] += bool(pattern.search(text))

calendar = []
day = START
streak = longest = 0
while day <= END:
    key = day.isoformat()
    counts = dict(days[key])
    total = sum(counts.values())
    streak = streak + 1 if total else 0
    longest = max(longest, streak)
    calendar.append({"date": key, "total": total, "people": counts})
    day += dt.timedelta(days=1)
active = [d for d in calendar if d["total"]]
overview = {"total": len(regular), "sourceRecords": len(messages), "selectedRecords": len(selected), "service": len(selected)-len(regular), "participants": names, "first": min(moscow_time(m) for m in regular).isoformat(), "last": max(moscow_time(m) for m in regular).isoformat(), "periodEnd": END.isoformat(), "activeDays": len(active), "longestStreak": longest, "textMessages": text_messages, "words": total_words, "characters": chars, "perPerson": dict(collections.Counter(m.get("from_id", "unknown") for m in regular)), "mostActiveDay": max(active, key=lambda x:x["total"]) if active else None, "mostActiveWeek": list(weeks.most_common(1)[0]) if weeks else None, "media": dict(media), "voiceSeconds": voice_seconds, "reactions": reactions, "phrases": dict(phrases)}
save("overview", overview)
save("calendar", calendar)
save("statistics", {"hours": hours, "weekdays": weekdays, "months": months})
save("vocabulary", {"words": words.most_common(30), "emoji": emoji.most_common(20)})
# Human approval is required before any private message is published.
for name in ("memories", "quotes", "quiz", "media", "monthly-stories", "records"):
    path = OUT / (name + ".json")
    if not path.exists():
        save(name, [])
coverage = []
for yearweek in sorted(set(weeks)):
    coverage.append({"week": yearweek, "messageCount": weeks[yearweek], "semanticStatus": "not_reviewed"})
save("coverage", coverage)
print(f"Processed {len(messages)} source records; {len(regular)} messages in period; {len(coverage)} weeks awaiting semantic review.")
