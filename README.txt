WORKOUT LOG V4
==============

This update keeps the same local data key (workout-log-v3) used by V3. It also
includes the existing migration path from the original V1 key (workout-log-v1).
If you are still using the original app, make a CSV export first, then upload this
update at the SAME GitHub Pages address. V4 will attempt to migrate V1 data.

NEW IN V4
- Replaces the YouTube How-to link with an in-app ⓘ Info button.
- Info appears only for exercises that have an illustration in the media manifest.
- Starts the separate exercise-media library with Dumbbell Curl and Reverse Dumbbell Fly.
- Moves the default exercise catalog into exercises.json, separate from app.js.
- Caches the catalog, media manifest, and illustrations for offline use.

HOW THE LIBRARY IS ORGANIZED
- exercises.json: editable default exercise names grouped by muscle group. The JSON
  is the source for default lists on app startup; existing custom exercises and
  muscle groups are preserved separately in local app data.
- exercise-media/manifest.json: maps exercise aliases to an image, muscles, and cues.
- exercise-media/*.png: the actual illustration files.

ADDING AN EXERCISE ILLUSTRATION
1. Put the image file inside exercise-media/ (or a subfolder).
2. Add a new entry to exercise-media/manifest.json with a unique key, name,
   aliases, group, image path, primaryMuscles, and steps.
3. Upload the updated files to the same GitHub Pages repository.
4. The Info button will appear for matching exercise names.

UPDATING THE APP
Upload/replace the contents of this ZIP in the ROOT of your existing
My-First-iPhone-App repository. Keep the same repository and GitHub Pages URL.
Do not delete the old repository or change its URL. Your workout data is stored
in browser storage, not in GitHub. It is not uploaded by this update.

IMPORTANT
- Make a full JSON backup from the app before replacing files.
- After upload, close and reopen the Home Screen app. If the old version remains,
  open the Pages URL in Safari once, refresh, then reopen the installed app.
- The two exercise illustrations are reference graphics, not medical or coaching
  certification. Use controlled, comfortable range of motion and prioritize
  safe technique.
- The web app still autosaves locally. It does NOT silently sync to iCloud.
