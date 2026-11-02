import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const app = require("../server/server.js");
const apiServer = app.listen(0, "127.0.0.1");
await new Promise((resolve) => apiServer.once("listening", resolve));
process.env.VITE_DEV_API_TARGET = `http://127.0.0.1:${apiServer.address().port}`;
let vite;

try {
  vite = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" });
  await vite.listen();
  const base = `http://127.0.0.1:${vite.httpServer.address().port}`;
  const clientResponse = await fetch(base);
  console.log(`Vite client: HTTP ${clientResponse.status}`);

  const weatherResponse = await fetch(`${base}/weather/Lagos`);
  const weather = await weatherResponse.json();
  console.log(`Vite → weather route: HTTP ${weatherResponse.status}; ` +
    (weatherResponse.ok
      ? `forecast=${weather.forecastSource || "unavailable"}; UV=${weather.uvIndex == null ? "unavailable" : "present"}`
      : weather.message));
  if (weatherResponse.ok) console.log(`Searched location: ${weather.city}, ${weather.country}; coordinates=${weather.coordinates?.latitude},${weather.coordinates?.longitude}`);

  const coordinates = weather.coordinates || { latitude: 6.5244, longitude: 3.3792 };
  const nearby = (point) => fetch(`${base}/places/nearby`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: "cafe", location: { ...point, source: "city" } }),
  });
  const placesResponse = await nearby(coordinates);
  const places = await placesResponse.json();
  console.log(`Vite → places route (searched city): HTTP ${placesResponse.status}; ` +
    (placesResponse.ok ? `places=${places.places?.length ?? 0}; directions=${places.places?.length ? Boolean(places.places[0].directionsUrl) : "n/a"}` : places.message));
  if (placesResponse.ok && places.places?.length === 0) {
    const secondResponse = await nearby({ latitude: 6.5244, longitude: 3.3792 });
    const second = await secondResponse.json();
    console.log(`Vite → places route (Lagos test point): HTTP ${secondResponse.status}; ` +
      (secondResponse.ok ? `places=${second.places?.length ?? 0}; directions=${second.places?.length ? Boolean(second.places[0].directionsUrl) : "n/a"}` : second.message));
  }
} finally {
  await vite?.close();
  await new Promise((resolve) => apiServer.close(resolve));
}
