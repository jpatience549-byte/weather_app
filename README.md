# Skywise Weather App

You could explain it like this:

> This is a weather dashboard built with React and Vite on the frontend, and Express on the backend.
>
> React breaks the interface into reusable components. For example, `NearbyCard.jsx` displays nearby places based on the current weather and location.
>
> When the user searches for a city, React sends a request to the Express backend. The backend retrieves weather data from OpenWeather and Google Weather, combines and normalizes it, then sends it back as JSON.
>
> The NearbyCard receives that weather data through props. It uses the city’s latitude and longitude to request nearby cafes, parks, shops, or other places from the backend. The Google Places API key remains on the server for security.
>
> React state manages changing information such as the selected place category, loading state, errors, and device location. `useEffect` runs side effects like fetching nearby places when the city or category changes.
>
> The sidebar uses React state to switch between separate pages such as Overview, Forecast, Maps, Saved Locations, and Settings. User preferences like theme, units, and saved cities are stored in the browser’s `localStorage`.
>
> The overall flow is:
>
> ```text
> User searches for a city
> → React calls Express
> → Express calls weather APIs
> → React displays the weather
> → NearbyCard uses coordinates
> → Express calls Google Places
> → Nearby places appear in the UI
> ```
>
> Vite provides the fast development server and production build, while Express handles secure backend communication with external APIs.

Skywise is a weather dashboard with a React/Vite frontend and an Express backend. It displays current conditions, hourly and daily forecasts, weather insights, outfit recommendations, and nearby places that fit the weather.

## Technology

- React 19 and JSX
- Vite
- Express 5
- OpenWeather API for primary weather data
- Google Weather API for optional UV and forecast fallback data
- Google Places API (New) for nearby places
- Browser `localStorage` for preferences and saved cities

## Project structure

```text
client/   React and Vite frontend
server/   Express API and external service integrations
```

The browser calls the Express API. Private API keys stay in the server and are never exposed through Vite.

## Setup

### Backend

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Set these values in `server/.env`:

```env
API_KEY=your_openweather_key
GOOGLE_MAPS_API_KEY=your_google_places_key
GOOGLE_WEATHER_API_KEY=your_google_weather_key
PORT=5000
```

Start the backend:

```powershell
npm run dev
```

### Frontend

```powershell
cd client
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

The Vite development server proxies `/weather` and `/places` to `http://localhost:5000`. Set `VITE_DEV_API_TARGET` if the backend uses another address. `VITE_DEFAULT_CITY` changes the initial city, and `VITE_API_BASE_URL` can be used when the API is hosted separately.

## Features

- Separate Overview, Forecast, Maps, Saved locations, and Settings views
- Celsius/Fahrenheit temperature units
- km/h, mph, and m/s wind units
- Light/dark theme and reduced motion preference
- Saved cities stored locally in the browser
- Device-location support for nearby places
- Hot weather suggestions for ice cream shops
- Cold or rainy weather suggestions for cafes
- Coordinate validation and city geocoding fallback before Places searches

## API endpoints

```text
GET  /weather/:city
POST /places/nearby
```

The weather response includes normalized coordinates:

```json
{
  "coordinates": {
    "latitude": 6.5833,
    "longitude": 3.75
  },
  "coordinateSource": "OpenWeather current response"
}
```

If coordinates cannot be resolved, the response includes `coordinateError` and nearby searches are not attempted.

## Testing and validation

Run backend tests:

```powershell
cd server
npm test
```

Run frontend tests and lint:

```powershell
cd client
npm test
npm run lint
npm run build
```

The live verification scripts may contact external providers and can incur API usage:

```powershell
cd server
npm run verify:google

cd ..\client
npm run verify:connection
```

Do not commit `.env` files or private API keys.
