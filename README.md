# BUILDPLAN

Plan Smart. Train Strong. Level Up.

Created by ARIF.

## Start locally

The app uses plain HTML, CSS and JavaScript. No frontend build step or package installation is required.

With Node.js installed, open a terminal in this folder and run

    node serve.js

Visit http://localhost:8080. Set the PORT environment variable to use another port. Opening the HTML files directly can display the interface, but browser storage behavior for file URLs varies and installation and offline caching require a hosted origin.

## Publish

Upload the app files to a static host and serve them over HTTPS. Keep the files together in the same directory. Open index.html as the entry point. The six pages have separate URLs. The service worker caches the app for later offline use after the first successful visit.

When releasing changes to the cached app shell, update the cache name in service-worker.js so existing installations receive the new shell. Browser installation is available where supported. On iPhone and iPad, use Safari's Share menu and Add to Home Screen.

## Local data

Plans, habits, routines, profile details and points are stored in the browser's local storage on the current device. Clearing site data removes them. Different browsers and origins have separate workspaces. The app does not currently provide cloud backup, accounts or synchronization.

## Planning and imports

Nothing is added to the calendar automatically. Use Calendar to add workouts and select exercises from the library or enter custom names. Use Daily Habits to edit the suggested checklist. Each new day starts with unchecked habits and previous records remain available.

Import from Calendar or Routine. TXT and readable PDF text lines become titles. Scanned PDFs and some encoded PDFs require conversion to text first. CSV supports title, date, exercise, sets, reps, duration, notes, start and end columns. JSON accepts an array or an object containing a workouts or tasks array. Review and select entries before importing. Imports append to existing plans.

Example JSON

    [
      {
        "title": "My workout",
        "date": "2026-12-22",
        "exercises": [{"name": "Push-ups", "sets": 3, "reps": 12}],
        "notes": "My notes"
      }
    ]

## Alerts and installation

The timer stores its end time so it can resume accurately across pages. Browser autoplay rules can prevent sound after navigation. Notifications require permission and browser support. Reminders are checked while the app is open; background delivery is not guaranteed.

The manifest, standalone display mode and icons are ready for browser installation. Native Android, Windows and iOS packages are not included or published. Native packaging requires a separate platform build and distribution process.

## Account services

Account creation, login, password recovery, social sign-in and cloud synchronization require a separately configured backend. The interface explains their unavailable status and offers offline use. No credentials are collected by this local version.

## Files

- index.html, calendar.html, timer.html, habits.html, routine.html, profile.html — page entry points
- style.css — responsive design system
- studio-background.svg — original atmospheric studio backdrop
- script.js — local workspace and page interactions
- library.js — searchable exercise library
- manifest.json, service-worker.js, icon files — installable web app
- serve.js — optional local preview server
