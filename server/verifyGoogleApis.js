require("dotenv").config({ quiet: true });
const axios = require("axios");

const location = { latitude: 6.5244, longitude: 3.3792 };
const params = {
  "location.latitude": location.latitude,
  "location.longitude": location.longitude,
  unitsSystem: "METRIC",
};

async function check(label, key, request, summarize) {
  if (!key) {
    console.log(`${label}: missing server key`);
    return;
  }
  try {
    const { data } = await request(key);
    console.log(`${label}: OK; ${summarize(data)}`);
  } catch (error) {
    const status = error.response?.status;
    console.log(`${label}: ${status ? `HTTP ${status}` : "network unavailable"}`);
  }
}

async function main() {
  const weatherKey = process.env.GOOGLE_WEATHER_API_KEY;
  const placesKey = process.env.GOOGLE_MAPS_API_KEY;
  await check("Google Weather current", weatherKey,
    (key) => axios.get("https://weather.googleapis.com/v1/currentConditions:lookup", {
      params, headers: { "X-Goog-Api-Key": key }, timeout: 10000,
    }),
    (data) => `UV ${typeof data?.uvIndex === "number" ? "present" : "absent"}`);
  await check("Google Weather hourly forecast", weatherKey,
    (key) => axios.get("https://weather.googleapis.com/v1/forecast/hours:lookup", {
      params: { ...params, hours: 24, pageSize: 24 },
      headers: { "X-Goog-Api-Key": key }, timeout: 10000,
    }),
    (data) => `${Array.isArray(data?.forecastHours) ? data.forecastHours.length : 0} hours returned`);
  await check("Places API (New) nearby", placesKey,
    (key) => axios.post("https://places.googleapis.com/v1/places:searchNearby", {
      includedTypes: ["cafe"], maxResultCount: 1,
      locationRestriction: { circle: { center: location, radius: 8000 } },
    }, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName" },
      timeout: 10000,
    }),
    (data) => `${Array.isArray(data?.places) ? data.places.length : 0} places returned`);
}

main();
