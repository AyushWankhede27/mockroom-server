# MockRoom API

Express + MongoDB backend for the MockRoom interview platform.

## Endpoints
- POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
- GET /api/sessions, GET /api/sessions/:id, POST /api/sessions (scores the interview)
- POST /api/questions/generate (resume-based questions; question bank without Gemini)
- POST /api/tts (Murf speech; 503 if not configured)
- GET /api/health

## Run locally
1. `cp .env.example .env` and fill in MONGODB_URI and JWT_SECRET.
2. `npm install`
3. `npm run dev`

GEMINI_API_KEY and MURF_API_KEY / MURF_VOICE_ID are optional. Without Gemini, answers are scored by rules (scoredBy: heuristic). Without Murf, the browser voice is used.

## Deploy
- Database: MongoDB Atlas. Allow the host's IP address in Network Access.
- Server: Render or Railway. Build command `npm install`, start command `npm start`. Set every variable from .env.example, with CLIENT_ORIGIN set to the frontend URL.
- Frontend: set VITE_API_URL to the server URL, then build on Vercel or Netlify.
