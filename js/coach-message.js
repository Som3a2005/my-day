export const COACH_MESSAGE = `Please send my week as ONE block of JSON for my app. I copy it and paste it, so send only the JSON, complete, with nothing cut.

Rules:
- "format" is always 1. "week_start" is the first day, like "2027-01-01".
- A normal week has 7 days in a row. To change one day only, send the same block with only that day in "days". You can leave out what does not change: a day with only "training" keeps its food, a day with only "meals" keeps its training.
- Times are 24-hour, always 5 characters: "09:00", "16:30".
- "kind" is one of: run, walk, bike, swim, strength, sport, mobility, rest. The app uses it to count km and load.
- A rest day is one session with "kind": "rest", "minutes": 0 and "time": "".
- For runs, add "km" as a number.
- During Ramadan you can write a moment in place of a time: "before_iftar", "after_iftar", "iftar", "after_taraweeh", "suhoor". The app finds the clock time.
- If you do not know the time, use "". I set my own usual times.
- "minutes" and "prep_minutes" are numbers, without quotes.
- "if_tired" is important: it is what I see when I tap "I am tired today".
- "checklist": small extra things, 3 at most. They never break my chain. Text, or {"text": "...", "how": ["step 1"]}.
- Anything about health, weight or medicine goes ONLY in "private_note". Never in a title, a meal name or the checklist.
- On Friday, keep training away from Jumu'ah.
- Simple English, short sentences. If something is empty, use "" or [].

Example of the shape (not my plan):
{
  "format": 1,
  "week_start": "2027-01-01",
  "note": "one line from the coach",
  "days": [
    {
      "date": "2027-01-01",
      "training": [
        {
          "time": "16:00", "title": "Example easy run-walk", "kind": "run", "minutes": 30,
          "why": "one or two simple sentences",
          "warm_up": ["step 1"], "do": ["step 1", "step 2"],
          "effort": "easy, I can talk in full sentences",
          "if_tired": "the shorter version", "stop_if": "when to stop"
        }
      ],
      "meals": [
        {"time": "09:00", "name": "Example breakfast", "ingredients": ["item 1"], "how": ["step 1"], "prep_minutes": 10, "pack_for_work": false}
      ],
      "meal_prep": {"do_today": false, "steps": [], "makes": ""},
      "checklist": ["one thing"],
      "private_note": ""
    }
  ]
}`;
