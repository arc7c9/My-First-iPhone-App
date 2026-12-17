WORKOUT LOG V5
==============

V5 redesigns the main screen around the live workout log:
- No workout naming.
- Workout log is the first screen.
- Top-right menu opens History, Exercises & Groups, and Backup & Restore.
- Add exercises directly from the workout screen.
- Added exercises remain as autosaved cards until Finish Workout is pressed.
- Exercise chips above the log let you jump back to any exercise card.
- Add sets and return to another exercise without finalizing either one.
- Exercise illustration Info buttons and the separate media library remain.

DATA
V5 keeps the existing localStorage key (workout-log-v3) and the original V1
migration path. It keeps workout history and unfinished drafts when updating
the same GitHub Pages site. Before replacing files, create a full JSON backup
from the Backup menu if possible.

INSTALL
Upload/replace the files in the ROOT of the existing GitHub repository on the
same main branch. Keep the same GitHub Pages URL. No new branch is needed.
