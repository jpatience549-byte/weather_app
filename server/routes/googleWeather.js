const axios = require("axios");

const BASE_URL = "https://weather.googleapis.com/v1";

function finite(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function conditionCode(type) {
  if (!type || type === "TYPE_UNSPECIFIED") return null;
  if (type.includes("THUNDER") || type === "SNOWSTORM" || type === "HEAVY_SNOW_STORM") return 200;
  if (type.includes("SNOW") || type === "RAIN_AND_SNOW") return 600;
  if (type.includes("SHOWER") || type === "CHANCE_OF_SHOWERS") return 520;
  if (type.includes("RAIN") || type.includes("HAIL")) return 500;
  if (["FOG", "MIST", "HAZE", "DUST", "SMOKE"].some((word) => type.includes(word))) return 741;
  if (type === "CLEAR") return 800;
  if (type === "MOSTLY_CLEAR" || type === "PARTLY_CLOUDY") return 801;
  if (type === "MOSTLY_CLOUDY") return 803;
  if (type === "CLOUDY") return 804;
  return null;
}

function probability(precipitation) {
  const percent = finite(precipitation?.probability?.percent);
  return percent !== null && percent >= 0 && percent <= 100 ? percent / 100 : null;
}

function windMetresPerSecond(wind) {
  const speed = finite(wind?.speed?.value);
  if (speed === null) return null;
  if (wind.speed.unit === "KILOMETERS_PER_HOUR") return speed / 3.6;
  if (wind.speed.unit === "MILES_PER_HOUR") return speed * 0.44704;
  if (wind.speed.unit === "METERS_PER_SECOND") return speed;
  return null;
}

function visibilityMetres(visibility) {
  const distance = finite(visibility?.distance);
  if (distance === null) return null;
  if (visibility.unit === "KILOMETERS") return distance * 1000;
  if (visibility.unit === "MILES") return distance * 1609.344;
  return null;
}

function coordinatesFrom(data) {
  const candidates = [
    data?.coordinates,
    data?.location,
    data?.location?.coordinates,
  ];
  const match = candidates.find((candidate) =>
    Number.isFinite(candidate?.latitude) && Number.isFinite(candidate?.longitude));
  return match ? { latitude: match.latitude, longitude: match.longitude } : null;
}

function mapCurrent(data) {
  const observedAt = Date.parse(data?.currentTime) / 1000;
  return {
    observedAt: Number.isFinite(observedAt) ? observedAt : null,
    temperature: finite(data?.temperature?.degrees),
    feelsLike: finite(data?.feelsLikeTemperature?.degrees),
    humidity: finite(data?.relativeHumidity),
    pressure: finite(data?.airPressure?.meanSeaLevelMillibars),
    windSpeed: windMetresPerSecond(data?.wind),
    windDirection: finite(data?.wind?.direction?.degrees),
    visibility: visibilityMetres(data?.visibility),
    description: data?.weatherCondition?.description?.text || null,
    code: conditionCode(data?.weatherCondition?.type),
    icon: data?.isDaytime === false ? "01n" : "01d",
    uvIndex: finite(data?.uvIndex),
    precipitation: probability(data?.precipitation),
  };
}

function mapForecast(data) {
  if (!Array.isArray(data?.forecastHours)) return [];
  return data.forecastHours.map((hour) => {
    const time = Date.parse(hour?.interval?.startTime) / 1000;
    const temperature = finite(hour?.temperature?.degrees);
    if (!Number.isFinite(time) || temperature === null) return null;
    return {
      time,
      temperature,
      low: temperature,
      high: temperature,
      description: hour?.weatherCondition?.description?.text || "Conditions unavailable",
      code: conditionCode(hour?.weatherCondition?.type),
      icon: hour?.isDaytime === false ? "01n" : "01d",
      precipitation: probability(hour?.precipitation),
      uvIndex: finite(hour?.uvIndex),
    };
  }).filter(Boolean);
}

function failureMessage(error) {
  const status = error?.response?.status;
  if (status === 400) return "Google Weather rejected the location request.";
  if (status === 401 || status === 403) return "Google Weather access is denied. Check the server key, Weather API access, key restrictions, and billing.";
  if (status === 429) return "Google Weather is at its request limit. Try again later.";
  return "Google Weather is temporarily unavailable.";
}

async function fetchGoogleWeather(coordinates, apiKey) {
  if (!apiKey) {
    return { current: null, forecast: null, currentError: "Set GOOGLE_WEATHER_API_KEY in server/.env to show UV.", forecastError: "Google Weather is not configured." };
  }
  const options = {
    params: { "location.latitude": coordinates.latitude, "location.longitude": coordinates.longitude, unitsSystem: "METRIC" },
    headers: { "X-Goog-Api-Key": apiKey },
    timeout: 10000,
  };
  const [currentResult, forecastResult] = await Promise.allSettled([
    axios.get(`${BASE_URL}/currentConditions:lookup`, options),
    axios.get(`${BASE_URL}/forecast/hours:lookup`, { ...options, params: { ...options.params, hours: 24, pageSize: 24 } }),
  ]);
  return {
    coordinates: coordinatesFrom(currentResult.status === "fulfilled" ? currentResult.value.data : null),
    current: currentResult.status === "fulfilled" ? mapCurrent(currentResult.value.data) : null,
    forecast: forecastResult.status === "fulfilled" ? mapForecast(forecastResult.value.data) : null,
    currentError: currentResult.status === "rejected" ? failureMessage(currentResult.reason) : null,
    forecastError: forecastResult.status === "rejected" ? failureMessage(forecastResult.reason) : null,
  };
}

module.exports = { fetchGoogleWeather, mapCurrent, mapForecast };
