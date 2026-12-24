# Workout schedule update

The daily task changes at midnight in Bangladesh. Weekly tasks change on Monday at midnight in Bangladesh. Each week retains its assigned difficulty and task selection. Changes to the difficulty selector apply to the following week.

Completed daily and weekly tasks are recorded once per date or week. The existing points and rank system uses these records. Signed-in, verified accounts sync challenge records and achievements to Firestore. Local records remain available while offline and sync after connectivity returns.

## Deploy

Upload the project files, including the .github folder, to the repository root. GitHub Pages builds the app using the existing workflow.

Publish the included firestore.rules to the Firestore database identified by firestoreDatabaseId in firebase-applet-config.json. GitHub Pages deployment does not publish Firestore rules. With the Firebase CLI configured for the same project, run

    firebase deploy --only firestore:rules --project inspired-voice-mc43l

The scheduling logic is plain JavaScript. The existing React interface and styling are retained.
