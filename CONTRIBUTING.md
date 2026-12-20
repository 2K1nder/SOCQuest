# Add a mission

Copy scenarios/01-login.json to a new numbered UTF-8 JSON file. Pick a permanent unique lowercase id using letters, digits and hyphens. Files sort by name. Keep existing IDs and event ordering stable because reports and drafts refer to them.

- Use fictional hosts, example domains and documentation IP ranges. Include no live payloads, credentials or personal data.
- Set name, host, brief, difficulty (Easy, Medium or Hard) and xp (1–5000).
- Write at least three events as arrays of time, source and compact detail. Give each a unique time. Mix relevant evidence and distractors.
- Optional flows contain a zero-based event index, peer, protocol, sent and received bytes. Match the event and host.
- Set evidence to the minimal supporting set of zero-based event indexes. The UI numbers records from one.
- Supply question, exact answer, ATT&CK technique and label. Include at least three actions, the zero-based correct action, an explanation, and an interview question/answer pair.
- Run npm test and docker compose restart app. Check docker compose logs app for validation errors. Play through the scenario in a disposable instance before submitting a pull request.

In your PR describe the learning goal, reasoning for each required event, the official ATT&CK reference and test results. Only include original or appropriately licensed materials.
