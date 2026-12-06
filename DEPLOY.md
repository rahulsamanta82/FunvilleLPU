# Funville Hosting Guide (Vercel frontend + Render backend)

## Folder structure (hosting-ready)

```
/ (repo root)  -> deploy THIS to Vercel (static frontend)
  index.html            # login/landing page
  main.html             # home
  profile.html          # profile
  assets/               # css/js/images/games
  assetss/              # login page assets (used by index.html)
  assets/js/config.js   # <-- SET YOUR RENDER BACKEND URL HERE
  vercel.json           # Vercel config
  .vercelignore         # keeps backend/secrets out of Vercel

server/        -> deploy THIS to Render (Node/Express API)
  index.js
  package.json
  modal/
  .env.example          # list of required env vars (copy values into Render)
render.yaml             # optional Render Blueprint
```

## 1) Deploy backend on Render

**Option A — manual (simple):**
1. Push this repo to GitHub.
2. Render Dashboard -> **New +** -> **Web Service** -> connect the repo.
3. Settings:
   - **Name:** `funville-api` (or any)
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free (or paid)
4. Add Environment Variables (see "Render credentials/env" below).
5. Deploy. Copy your service URL, e.g. `https://funville-api.onrender.com`.
6. Verify: open `https://funville-api.onrender.com/health` -> should return `{"status":"ok",...}`.

**Option B — Blueprint:** Render -> New + -> Blueprint -> select repo (uses `render.yaml`). Then fill the `sync: false` env vars in the dashboard.

## 2) Deploy frontend on Vercel

1. In the repo, edit `assets/js/config.js` and set your Render URL:
   ```js
   window.FUNVILLE_API_BASE = "https://funville-api.onrender.com";
   ```
   Commit and push.
2. Vercel Dashboard -> **Add New** -> **Project** -> import the same GitHub repo.
3. Settings:
   - **Framework Preset:** Other
   - **Root Directory:** `./` (repo root)  **(this is the Vercel folder)**
   - **Build Command:** *(leave empty / none)* 
   - **Output Directory:** *(leave empty)* 
4. Deploy. Your site will be at `https://<project>.vercel.app`.

## 3) Connect them (CORS)

After Vercel gives you the frontend URL, go back to Render -> your service -> Environment:
- set `CORS_ORIGIN` = `https://<your-project>.vercel.app`
  (if you use a custom domain, add it comma-separated: `https://funville.vercel.app,https://www.yourdomain.com`)
- Redeploy the Render service.

Also add your Vercel domain to Firebase Console -> Authentication -> Settings -> Authorized domains (needed for Google sign-in).

## Credentials / Environment variables

### Render (backend) — REQUIRED
| Variable | What it is | Where to get it |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string | MongoDB Atlas -> Database -> Connect -> Drivers -> copy URI; replace `<password>`; DB name `funville` |
| `JWT_SECRET` | Long random secret for signing login tokens | generate yourself (e.g. `openssl rand -hex 32`) or let Render generate |
| `CORS_ORIGIN` | Your Vercel frontend URL | your Vercel domain, e.g. `https://funville.vercel.app` |
| `NODE_ENV` | `production` | literal value |

### Render (backend) — OPTIONAL but needed for Google sign-in & Firestore sync
| Variable | What it is | Where to get it |
|---|---|---|
| `FIREBASE_PROJECT_ID` | Firebase project id | Firebase Console -> Project settings -> General |
| `FIREBASE_CLIENT_EMAIL` | service account email | Firebase Console -> Project settings -> Service accounts -> Generate new private key (JSON) -> `client_email` |
| `FIREBASE_PRIVATE_KEY` | service account private key | same JSON -> `private_key` (keep the `\n` newlines; paste as `"-----BEGIN...END-----\n"`) |
| `FIREBASE_API_KEY` | web API key | Firebase Console -> Project settings -> General -> Your apps (Web) -> config `apiKey` |
| `FIREBASE_AUTH_DOMAIN` | e.g. `xxx.firebaseapp.com` | web app config |
| `FIREBASE_STORAGE_BUCKET` | e.g. `xxx.appspot.com` | web app config |
| `FIREBASE_MESSAGING_SENDER_ID` | sender id | web app config |
| `FIREBASE_APP_ID` | web app id | web app config |
| `FIREBASE_MEASUREMENT_ID` | (optional) analytics | web app config |

### Vercel (frontend)
No secrets/credentials needed. The only config is `assets/js/config.js` -> `window.FUNVILLE_API_BASE` = your Render URL.
(Do NOT put Firebase private keys or MongoDB URI in the frontend/Vercel.)

## Local run (unchanged)
- Frontend: `python3 serve.py` -> http://localhost:5501
- Backend: `cd server && cp .env.example .env` (fill values) -> `npm install && npm start` -> http://localhost:3000

## Security notes
- `server/.env` is gitignored and is NOT committed (verified). Never commit real secrets.
- Real credentials belong only in Render dashboard env vars (and your local `server/.env`).
- If any secret was ever shared/pushed before, ROTATE it (MongoDB user password, Firebase service-account key, JWT_SECRET).
- Frontend contains no secrets; Firebase web apiKey is public by design but is now served by backend `/config/firebase` (and also configured via backend env).
