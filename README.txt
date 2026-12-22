WORKOUT LOG PREVIEW V1.0
========================
V1.0 returns the workout logger to the original V2 layout and control style.
- Muscle group and exercise selectors are in the compact workout form.
- Small plus buttons add exercises and sets.
- Today's Session stays directly below the logger.
- Previous performance is shown and used to prefill reps; new exercises start at 10 reps with blank weight.
- Exercise selection autosaves an unfinished draft so you can switch away and return.
- Saving an exercise logs it and automatically starts the short or long rest timer.
- Short/long timer defaults are configurable from the menu.
- Timer alerts are visual only; no sound or vibration, so audiobook playback is not interrupted.
- Menu includes timer settings, exercise/muscle-group management, history, and backup/restore.
- Exercise illustration library retained.

DATA:
Uses the original workout-log-v1 key and attempts to migrate V3 data if V1 data is absent.
Make a JSON backup before replacing files. Upload all package contents to the existing
GitHub Pages repository root on main, preserving the same URL.

Navigation fix: all menu destinations now switch complete pages. Workout Log is the default page and is available from the menu. Existing localStorage keys are unchanged.
\n\nPHASE 2 / PREVIEW v4.20\nThis package adds a Routine Library and a Monday-Sunday weekly schedule. It is a separate Phase 2 build; retain the v4.19 ZIP as the Phase 1 rollback package. Routine and schedule data are stored in the existing local app data and included in full JSON backups.\n