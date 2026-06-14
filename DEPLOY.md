# Deploying Print3D Studio (free, 24/7 shareable link)

The app is already a single production service: Express serves both the API and
the built React UI on one port. Render's free tier is the easiest host.

## Step 1 — Put the code on GitHub

The repo is already committed locally. Create an empty repo on GitHub (no README),
then push:

```bash
cd C:\Users\emrem\Desktop\print3d-studio
git branch -M main
git remote add origin https://github.com/<your-username>/print3d-studio.git
git push -u origin main
```

> No GitHub account? Make one free at https://github.com/signup, then create a new
> repo at https://github.com/new named `print3d-studio` and run the commands above.

## Step 2 — Deploy on Render

1. Sign up / log in at https://render.com (free, GitHub login works).
2. Click **New +** → **Blueprint**.
3. Connect your GitHub and pick the `print3d-studio` repo.
4. Render reads `render.yaml` automatically and shows one web service. Click
   **Apply**.
5. First build takes ~3–5 min. When it finishes you get a public URL like
   `https://print3d-studio.onrender.com` — **that's your shareable link.**

The admin dashboard is at `<your-url>/admin`.

## What "free tier" means here

- **Cold starts:** the free instance sleeps after ~15 min idle; the first request
  after that takes ~30–50 s to wake. Fine for sharing/demos.
- **Ephemeral storage:** the SQLite database and uploaded model files reset on
  every deploy/restart. The DB automatically re-seeds (FDM/SLA/SLS + materials +
  pricing) on boot, so the app always works — but customer orders submitted on the
  live site won't survive a redeploy.

### Keeping data permanently (optional, paid)

Upgrade the instance to a paid plan, attach a **Disk** mounted at `/var/data`, and
add these environment variables in Render:

```
DATA_DIR=/var/data/db
UPLOADS_DIR=/var/data/uploads
```

The code already reads those vars, so no code changes are needed.

## Alternative hosts

The same `npm install && npm run build` + `npm start` works anywhere Node runs
(Railway, Fly.io, a VPS, etc.). Just make sure the host:
- uses Node 20 (`.node-version` / `engines` pin this),
- installs dev dependencies during build (`npm install --include=dev`),
- sets the `PORT` env var (Render does this automatically).

## Run locally

```bash
npm install          # installs all workspaces
npm run dev          # client on :5173, API on :3001 (hot reload)

# or test the production build:
npm run build
npm start            # single server on :3001 serving the built UI
```
