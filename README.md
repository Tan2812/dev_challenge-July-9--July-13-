# PassionPath

**Turn your passion into progress.**

> Every passion begins with a dream. Every dream deserves a path.

PassionPath is an AI-powered companion that helps students, self-learners, and hobbyists transform their passions into achievable journeys — through personalized roadmaps, weekly reflections, and streak tracking.

Built for [DEV's Weekend Challenge: Passion Edition](https://dev.to/challenges/weekend-2026-07-09).

---

## What it does

Most habit trackers only ask *what* you want to do. PassionPath starts by asking *why* it matters to you, then uses that to generate a roadmap that actually feels personal instead of generic.

1. **Discover** — name your passion and pick a category
2. **Plan** — describe your dream and the emotional "why" behind it; AI generates a custom roadmap of milestones
3. **Grow** — check off milestones, track streaks, and log weekly reflections
4. **Celebrate** — get AI-written reflections and an AI-narrated voice recap of your journey so far

## Tech stack

**Frontend**
- React + Vite
- No backend database — settings and the active journey persist in `localStorage`

**Backend**
- Express
- Hugging Face Inference API for roadmap generation and reflections, with automatic fallback across multiple models if one is rate-limited or unavailable

**Voice narration**
- ElevenLabs (if a key is provided in Settings) for premium narration
- Falls back automatically to the browser's built-in Web Speech API if no key is set — the feature always works either way

**Deployment**
- Frontend on [Vercel](https://vercel.com)
- Backend on [Render](https://render.com)

## Live demo

- App: https://dev-challenge-july-9-july-13.vercel.app
- API: https://passionpath-api.onrender.com

## Running it locally

### Backend
```bash
cd backend
npm install
```
Create a `.env` file in `backend/` (see `backend/.env.example`):
```
HF_TOKEN=your_hugging_face_token_here
FRONTEND_URL=http://localhost:5173
```
Then start it:
```bash
node server.js
```
Runs on `http://localhost:5000`.

### Frontend
From the repo root:
```bash
npm install
```
Create a `.env` file at the repo root (see `.env.example`):
```
VITE_API_URL=http://localhost:5000
```
Then start it:
```bash
npm run dev
```
Runs on `http://localhost:5173`.

## Project structure
```
.
├── backend/
│   ├── server.js          # Express API, proxies to Hugging Face
│   └── .env.example
├── src/
│   ├── components/
│   │   ├── LandingPage.jsx
│   │   ├── Onboarding.jsx
│   │   ├── Dashboard.jsx
│   │   ├── SettingsModal.jsx
│   │   └── VoiceStoryPlayer.jsx
│   ├── utils/
│   │   └── ai.js           # frontend API calls to the backend
│   └── App.jsx
├── .env.example
└── vite.config.js
```

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `HF_TOKEN` | backend | Hugging Face access token for AI generation |
| `FRONTEND_URL` | backend | Locks CORS to your deployed frontend's origin |
| `VITE_API_URL` | frontend | Points the frontend at the backend's URL |

## License

This project was built for a weekend hackathon submission. Feel free to explore the code for learning purposes.
