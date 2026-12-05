# Khowar Humzuban — Frontend

React frontend for Khowar Humzuban, a Khowar chatbot, translator, voice-input tool, and cultural heritage archive.

## Stack

- React
- Vite
- JavaScript
- CSS

## Run locally

From this directory:

```bash
npm install
```

Create a `.env` file in this directory:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

The backend must be running separately. See the [main project README](../README.md) for backend setup, environment variables, FFmpeg requirements, and API details.

## Available scripts

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Configuration

For a deployed frontend, set `VITE_API_URL` to the reachable backend URL in the frontend hosting environment. The backend must also allow the frontend origin through its `FRONTEND_ORIGINS` setting.

Do not place private API keys in frontend environment variables. Variables prefixed with `VITE_` are included in the client bundle and are publicly visible.

---

Part of [Khowar Humzuban](https://github.com/qureshilatif577-rgb/Khowar-Humzuban).
