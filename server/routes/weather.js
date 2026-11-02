const express = require("express");
const axios = require("axios");
const { fetchGoogleWeather } = require("./googleWeather");

const router = express.Router();
const OPEN_WEATHER = "https://api.openweathermap.org/data/2.5";
const OPEN_WEATHER_GEOCODING = "https://api.openweathermap.org/geo/1.0/direct";

function validCoordinates(value) {
  return Number.isFinite(value?.latitude) && Number.isFinite(value?.longitude) &&
    value.latitude >= -90 && value.latitude <= 90 &&
    value.longitude >= -180 && value.longitude <= 180;
}

function openWeatherCoordinates(data) {
  return validCoordinates({ latitude: data?.coord?.lat, longitude: data?.coord?.lon })
    ? { latitude: data.coord.lat, longitude: data.coord.lon } : null;
}

async function resolveCoordinates(city, weatherData, apiKey) {
  const fromWeather = openWeatherCoordinates(weatherData);
  if (fromWeather) return { coordinates: fromWeather, source: "OpenWeather current response" };

  try {
    const { data } = await axios.get(OPEN_WEATHER_GEOCODING, {
      params: { q: city, limit: 1, appid: apiKey },
      timeout: 10000,
    });
    const first = Array.isArray(data) ? data[0] : null;
    const coordinates = validCoordinates({ latitude: first?.lat, longitude: first?.lon })
      ? { latitude: first.lat, longitude: first.lon } : null;
    if (coordinates) return { coordinates, source: "OpenWeather city geocoding" };
    return { coordinates: null, error: "OpenWeather response was missing coord.lat/coord.lon and city geocoding returned no lat/lon." };
  } catch {
    return { coordinates: null, error: "OpenWeather response was missing coord.lat/coord.lon and the city geocoding lookup failed." };
  }
}

router.get("/:city", async (req, res) => {
  const city = req.params.city.trim();
  const apiKey = process.env.API_KEY;

  if (!city) return res.status(400).json({ message: "Enter a city to search." });
  if (!apiKey) {
    return res.status(503).json({ message: "Set API_KEY in server/.env to load weather." });
  }

  try {
    const { data } = await axios.get(`${OPEN_WEATHER}/weather`, {
      params: { q: city, appid: apiKey, units: "metric" },
      timeout: 10000,
    });

    const resolution = await resolveCoordinates(city, data, apiKey);
    let coordinates = resolution.coordinates;
    let coordinateSource = resolution.source ?? null;
    let coordinateError = resolution.error ?? null;
    const sharedParams = coordinates ? {
      lat: coordinates.latitude,
      lon: coordinates.longitude,
      appid: apiKey,
    } : null;
    const [forecastResult, airResult, googleResult] = await Promise.allSettled([
      sharedParams ? axios.get(`${OPEN_WEATHER}/forecast`, {
        params: { ...sharedParams, units: "metric" }, timeout: 10000,
      }) : Promise.resolve(null),
      sharedParams ? axios.get(`${OPEN_WEATHER}/air_pollution`, {
        params: sharedParams, timeout: 10000,
      }) : Promise.resolve(null),
      coordinates ? fetchGoogleWeather(coordinates, process.env.GOOGLE_WEATHER_API_KEY) : Promise.resolve(null),
    ]);

    const openForecast = forecastResult.status === "fulfilled" && Array.isArray(forecastResult.value?.data?.list)
      ? forecastResult.value.data.list.map((item) => ({
          time: item.dt,
          temperature: item.main.temp,
          low: item.main.temp_min,
          high: item.main.temp_max,
          description: item.weather?.[0]?.description ?? "",
          code: item.weather?.[0]?.id ?? null,
          icon: item.weather?.[0]?.icon ?? "",
          precipitation: typeof item.pop === "number" ? item.pop : null,
        }))
      : null;
    const google = googleResult.status === "fulfilled" ? googleResult.value : null;
    if (!coordinates && validCoordinates(google?.coordinates)) {
      coordinates = google.coordinates;
      coordinateSource = "Google Weather response";
      coordinateError = null;
    }
    const googleCurrent = google?.current;
    const googleCurrentUsed = Boolean(googleCurrent && [
      [data.main?.temp, googleCurrent.temperature],
      [data.main?.feels_like, googleCurrent.feelsLike],
      [data.main?.humidity, googleCurrent.humidity],
      [data.main?.pressure, googleCurrent.pressure],
      [data.wind?.speed, googleCurrent.windSpeed],
      [data.wind?.deg, googleCurrent.windDirection],
      [data.visibility, googleCurrent.visibility],
      [data.weather?.[0]?.description, googleCurrent.description],
      [data.weather?.[0]?.id, googleCurrent.code],
    ].some(([primary, fallback]) => primary == null && fallback != null));
    const googleForecast = google?.forecast?.length ? google.forecast : null;
    const forecast = openForecast ?? googleForecast;
    const forecastSource = openForecast ? "OpenWeather" : googleForecast ? "Google Weather" : null;
    const uvIndex = googleCurrent?.uvIndex ?? null;
    const uvReason = uvIndex !== null ? null : google?.currentError ??
      (coordinates ? "Google Weather did not provide a current UV index for this location." : "Coordinates are unavailable for a UV lookup.");

    const aqi = airResult.status === "fulfilled" && airResult.value?.data
      ? airResult.value.data.list?.[0]?.main?.aqi ?? null
      : null;

    res.json({
      city: data.name,
      country: data.sys?.country ?? "",
      coordinates,
      coordinateSource,
      coordinateError,
      timezone: data.timezone ?? 0,
      observedAt: data.dt ?? googleCurrent?.observedAt,
      sunrise: data.sys?.sunrise ?? null,
      sunset: data.sys?.sunset ?? null,
      temperature: data.main.temp ?? googleCurrent?.temperature,
      feelsLike: data.main.feels_like ?? googleCurrent?.feelsLike,
      humidity: data.main.humidity ?? googleCurrent?.humidity,
      pressure: data.main.pressure ?? googleCurrent?.pressure,
      windSpeed: data.wind?.speed ?? googleCurrent?.windSpeed ?? null,
      windDirection: data.wind?.deg ?? googleCurrent?.windDirection ?? null,
      visibility: data.visibility ?? googleCurrent?.visibility ?? null,
      description: data.weather?.[0]?.description ?? googleCurrent?.description ?? "Conditions unavailable",
      code: data.weather?.[0]?.id ?? googleCurrent?.code ?? null,
      icon: data.weather?.[0]?.icon ?? googleCurrent?.icon ?? "",
      forecast,
      forecastSource,
      currentIncludesGoogle: googleCurrentUsed,
      googleForecastError: google?.forecastError ?? null,
      uvIndex,
      uvReason,
      airQuality: aqi,
    });
  } catch (error) {
    const status = error.response?.status;
    if (status === 404) {
      return res.status(404).json({ message: "City not found. Check the spelling and try again." });
    }
    if (status === 401) {
      return res.status(503).json({ message: "Weather service API key is invalid." });
    }
    if (status === 429) {
      return res.status(503).json({ message: "Weather service is busy. Please try again shortly." });
    }
    return res.status(502).json({ message: "Weather is temporarily unavailable. Please try again." });
  }
});

module.exports = router;
