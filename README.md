# BUILDPLAN

A React and Vite workout and habit planner.

## Publish on GitHub Pages

1. Upload the contents of this folder to the repository root, including the `.github/workflows/deploy.yml` file and the `src` and `public` folders.
2. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Open **Actions**, select **Deploy BUILDPLAN to GitHub Pages**, and run the workflow if it has not already started. Pushes to `main` or `master` also start it.
4. After the deployment finishes, open the website link shown in the deployment or Pages settings.

The workflow builds the app and publishes the generated `dist` folder. Opening the source `index.html` directly or selecting a branch containing the source files in Pages will not run the app.

## Run locally

Install Node.js 22.12 or newer, then run `npm install` followed by `npm run dev`.

For a production build, run `npm run build`. Use `npm run preview` to preview the built site.

GitHub Pages serves static files. Features that require a separate server need a server hosting service.
