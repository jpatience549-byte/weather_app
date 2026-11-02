# Skywise

A responsive weather dashboard built with React, Vite, and the existing Express weather server.

## Run locally

1. In `server`, run `npm install`. If `.env` does not exist, copy `.env.example` to `.env`, then set `API_KEY` for OpenWeather, `GOOGLE_MAPS_API_KEY` for Places API (New), and `GOOGLE_WEATHER_API_KEY` for Google Weather API.
2. Run `npm start` in `server`. The API listens on port 5000 by default.
3. In `client`, run `npm install` and `npm run dev`.
4. Open the URL printed by Vite. The client fetches real weather for Lagos initially; search for another city to replace every section.

The development server proxies `/weather` and `/places` to port 5000. Set `VITE_DEV_API_TARGET` before starting Vite if the API uses a different local port. In production, serve the client and API on the same origin or set `VITE_API_BASE_URL` to the API origin. Set `VITE_DEFAULT_CITY` to change the initial city. Keep all API keys on the server only; never use a `VITE_` prefix for a private key.

OpenWeather remains the dashboard's primary weather source. For each successful city search, the server calls Google Weather's current-conditions and 24-hour hourly-forecast endpoints with the OpenWeather coordinates. The Insights card shows Google's current UV index when supplied, including a reading of zero. If Google access fails or the field is absent, it shows the specific reason. If OpenWeather's forecast fails, the dashboard uses Google's hourly forecast when available; the forecast labels change to reflect hourly samples. If both forecasts fail, affected sections show unavailable states while current conditions remain usable. Air quality continues to come from OpenWeather.

The “What to wear” card uses the supplied outfit images. It selects cold, moderate, or warm looks from the current feels-like temperature and snow conditions, then adds rain and wind advice from the live readings. Cold and warm looks include a style switch.

The hero includes a short weather-based tip and quick readings. The nearby section suggests place categories from current conditions and the next four available forecast samples: rain at 50% or above favors indoor places, feels-like temperature at 30°C or above (or sunny at 27°C or above) favors cool stops, and mild dry conditions favor parks. Samples are 3 hours apart with OpenWeather or 1 hour apart with the Google Weather fallback. It loads real Places API (New) Nearby Search results around the searched city's OpenWeather coordinates. The user can choose a category or explicitly request device location; if denied, the city remains the search area. Distances are straight-line estimates from the selected search center, not travel distances. Each result links to Google Maps directions. The shop image is illustrative.

The server uses `POST /places/nearby` with a supported `category` and `location` containing numeric `latitude`, `longitude`, and `source` (`city` or `device`). The response contains only place details needed by the UI and never includes the key. Google Cloud must have **Places API (New)** and **Weather API** enabled, billing linked, and each server key permitted to call its corresponding API. A project configured only for the legacy Places API will need Places API (New) enabled before this endpoint works. Run `npm test` in `server` for mocked endpoint checks; they make no billable Google requests. The server also returns clear permission and request-limit errors without exposing key values.

For a live credential check, run `npm run verify:google` in `server`. To check the Vite proxy and both server routes together, run `npm run verify:connection` in `client`. These scripts make live provider requests and can incur usage charges; they print only statuses and counts.

For public deployment, review Google's Places API attribution and public Terms of Use / Privacy Policy requirements. The results card includes Google Maps text attribution; no Places result data is persisted by this app.
