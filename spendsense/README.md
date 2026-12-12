# SpendSense AI — Frontend (Person A)

React + Vite, JavaScript. Talks to the backend only through `src/services/api.js`.

## Run

```bash
cd client
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev               # http://localhost:5173
```

## Environment variables (names only; public values)

- `VITE_API_BASE_URL` — backend base URL **including** `/api`, e.g. `http://localhost:5000/api`
- `VITE_USE_MOCK` — `true` = in-memory mock data; `false` = real backend
- `VITE_ENABLE_INCOME` — `false` hides income UI if income is declared out of scope

No secrets belong here. `GEMINI_API_KEY` lives only in `server/.env`.

## Switching from mock to real backend

Set `VITE_USE_MOCK=false`, make sure the backend allows `CLIENT_ORIGIN=http://localhost:5173`, restart `npm run dev`.
