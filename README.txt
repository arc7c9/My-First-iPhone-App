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
\n\nPHASE 2 / PREVIEW v4.27\nThis package adds a Routine Library and a Monday-Sunday weekly schedule. It is a separate Phase 2 build; retain the v4.19 ZIP as the Phase 1 rollback package. Routine and schedule data are stored in the existing local app data and included in full JSON backups.\n

v4.27 NAME SYNC
- When a workout is started from a saved routine (including the weekly calendar),
  editing the Workout Name and finishing the workout renames the linked saved routine.
- The updated routine name is then shown in the Routine Library and weekly calendar.
- Completed exercise history entries continue to save the workout name used at finish.
- Manually built workouts save their chosen name in History. To put one on the
  weekly calendar, save it as a routine from the completion screen and assign it
  to a calendar day.


v4.28 DATED WORKOUT CALENDAR
- Added a month-view workout calendar.
- Completed workouts are grouped by workout ID and shown on the date logged.
- Each calendar entry displays the workout name and exercises completed.
- Includes previous/next month navigation and a Today shortcut.
- Preserved the existing recurring weekly routine scheduler below the month view.
- Calendar is rendered from existing workout history; no storage-key change.


v4.29 CALENDAR POLISH
- Calendar date cells now have visible borders and individually outlined date numbers.
- Month grid headings and date offsets follow the Week Starts On preference.
- New installs and reset/default settings start on Sunday.
- Existing saved Sunday/Monday preference is respected.
- Changing the preference refreshes the calendar immediately.


v4.30 ABANDON WORKOUT
- Added an Abandon Workout action to the active workout queue.
- Requires confirmation and warns that unfinished workout entries and unsaved sets will be discarded.
- Cancels active rest timers and returns to the workout start screen.
- Existing completed History entries are preserved.


v4.31 WORKOUT ACTIONS AND NAVIGATION
- Finish Workout buttons (queue and timer dock) use the lime positive-action style.
- Abandon Workout is a clearly outlined red destructive action.
- Automatic exercise changes briefly animate the exercise panel/title to signal the transition.
- The current incomplete set is scrolled into view after set rows render, including after automatic navigation.
- Honors reduced-motion preferences.


v4.32 — Exercise library and saved-routine builder
- Connected the packaged exercises.json library to the exercise picker: 120 built-in exercises across 9 categories.
- Built-in categories now appear even for existing installations with an older saved group list.
- Preserved the existing local-storage key and existing custom exercises, favorites, hidden exercises, routines, and workout history.
- Saved-routine building no longer appears inside the dated "Log a Workout" card; it uses a standalone planning surface.
- Updated the service-worker cache version to v4.32.


v4.33 — Saved routine builder feedback
- The routine builder now displays the exercises already added to the routine, in their saved order.
- Exercises already in the routine are greyed out and disabled in the picker to prevent duplicates.
- Newly checked exercises remain listed separately as the pending selection until added.
- Workout builder behavior remains unchanged.
- Updated the service-worker cache version to v4.33.


v4.34 — Truly standalone saved-routine builder
- The saved-routine builder is now moved outside the Log a Workout card in the page DOM.
- The entire dated Log a Workout card is hidden while creating or editing a saved routine.
- Cancel and Save Routine restore the builder to its original position and reveal the workout card.
- This is a structural fix, not only a visual CSS override.
- Updated service-worker cache version to v4.34.


v4.35 — Saved routine builder/edit flow
- Routine editing preloads the existing routine name and ordered exercise list.
- Exercises already in the routine are displayed in the summary and greyed out/disabled in the picker.
- New routine names are entered at the top before exercise selection; edits can rename the routine in the same field.
- Save Routine uses the name field and no longer prompts after selection.
- The builder is detached as a standalone view; sibling workout and recent-activity sections are hidden during routine building.
- Cancel and Save restore the builder's original position.
- Updated service-worker cache version to v4.35.


v4.36 — Saved routine editing controls
- Existing routine items can be moved up/down or removed directly from the routine summary.
- Removing an item re-enables it in the picker so it can be added back individually or grouped into a superset/circuit.
- Selected picker checkboxes remain enabled after selection, allowing users to deselect them.
- The routine action dock remains visible when a routine already contains exercises, so Save Routine does not disappear after adding a group.
- Save Routine count includes existing items plus any pending selected exercises.
- Updated service-worker cache version to v4.36.


v4.37 — Abandon workout confirmation formatting
- Corrected the abandon-workout confirmation to use actual line breaks between the question and warning text, rather than displaying literal backslash-n characters.
- Updated service-worker cache version to v4.37.


v4.38 — Routine start reset and routine library display
- Starting a routine always clears stale completion, exercise, and rest-timer UI state before loading the selected routine.
- Routine library previews now render exercise groups explicitly, showing which exercises belong to each superset or circuit.
- Start buttons have fixed minimum dimensions to prevent size changes.
- Routine contents are displayed directly within each routine card near its controls, rather than as a long ungrouped inline list.
- Updated service-worker cache version to v4.38.
