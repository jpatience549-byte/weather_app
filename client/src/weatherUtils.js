export const temperature = (celsius, unit) => {
  if (typeof celsius !== "number") return "—";
  return `${Math.round(unit === "F" ? celsius * 9 / 5 + 32 : celsius)}°`;
};

export const windSpeed = (metresPerSecond, unit, windUnit) => {
  if (typeof metresPerSecond !== "number") return "Unavailable";
  if (windUnit === "m/s") return `${metresPerSecond.toFixed(1)} m/s`;
  if (windUnit === "mph" || (!windUnit && unit === "F")) {
    return `${Math.round(metresPerSecond * 2.23694)} mph`;
  }
  return `${Math.round(metresPerSecond * 3.6)} km/h`;
};

export const direction = (degrees) => {
  if (typeof degrees !== "number") return "";
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(degrees / 45) % 8];
};

const localDate = (unixSeconds, timezone) => new Date((unixSeconds + timezone) * 1000);

export const localTime = (unixSeconds, timezone) => {
  if (typeof unixSeconds !== "number") return "Unavailable";
  return new Intl.DateTimeFormat("en", {
    hour: "numeric", minute: "2-digit", timeZone: "UTC",
  }).format(localDate(unixSeconds, timezone));
};

export const localHour = (unixSeconds, timezone) => {
  if (typeof unixSeconds !== "number") return "Unavailable";
  return new Intl.DateTimeFormat("en", {
    hour: "numeric", timeZone: "UTC",
  }).format(localDate(unixSeconds, timezone));
};

export const localDay = (unixSeconds, timezone, options = {}) =>
  new Intl.DateTimeFormat("en", { timeZone: "UTC", ...options })
    .format(localDate(unixSeconds, timezone));

export const dayKey = (unixSeconds, timezone) =>
  localDate(unixSeconds, timezone).toISOString().slice(0, 10);

export const dailyForecast = (forecast, timezone) => {
  if (!Array.isArray(forecast)) return [];
  const days = new Map();

  forecast.forEach((item) => {
    const key = dayKey(item.time, timezone);
    const day = days.get(key) ?? {
      key, time: item.time, high: -Infinity, low: Infinity,
      precipitation: null, representative: item,
    };
    day.high = Math.max(day.high, item.high ?? item.temperature);
    day.low = Math.min(day.low, item.low ?? item.temperature);
    if (typeof item.precipitation === "number") {
      day.precipitation = Math.max(day.precipitation ?? 0, item.precipitation);
    }
    const hour = localDate(item.time, timezone).getUTCHours();
    const previousHour = localDate(day.representative.time, timezone).getUTCHours();
    if (Math.abs(hour - 12) < Math.abs(previousHour - 12)) day.representative = item;
    days.set(key, day);
  });

  return [...days.values()].slice(0, 5);
};

export const percent = (fraction) => typeof fraction === "number"
  ? `${Math.round(fraction * 100)}%` : "Unavailable";

export const airQualityLabel = (aqi) =>
  ["", "Good", "Fair", "Moderate", "Poor", "Very poor"][aqi] ?? "Unavailable";

export function weatherKind(code) {
  if (code >= 200 && code < 300) return "storm";
  if (code >= 300 && code < 400) return "showers";
  if (code >= 500 && code < 600) return "rain";
  if (code >= 600 && code < 700) return "snow";
  if (code >= 700 && code < 800) return "mist";
  if (code === 800) return "clear";
  if (code >= 801 && code <= 802) return "partly-cloudy";
  return "cloudy";
}

export function currentAdvice(weather, now) {
  const apparent = typeof weather.feelsLike === "number"
    ? weather.feelsLike : weather.temperature;
  const next = weather.forecast?.filter((item) => item.time > now).slice(0, 4) ?? [];
  const rainSoon = next.some((item) => item.precipitation >= 0.5);

  if (weather.code >= 200 && weather.code < 300) {
    return { kind: "storm", text: "Thunderstorms are reported. Wait for calmer conditions before heading out." };
  }
  if (weather.code >= 600 && weather.code < 700) {
    return { kind: "snow", text: "Snow is reported. Wear warm layers and shoes with good grip." };
  }
  if (weather.code >= 300 && weather.code < 600) {
    return { kind: "rain", text: "Rain is reported. Take a rain layer or umbrella if you go out." };
  }
  if (rainSoon) {
    return { kind: "rain", text: "Rain is possible in the next few hours. Keep a rain layer handy." };
  }
  if (typeof apparent === "number" && apparent >= 32) {
    return { kind: "heat", text: "It feels very hot today. Carry water and look for shade when you can." };
  }
  if (typeof apparent === "number" && apparent <= 8) {
    return { kind: "cold", text: "It feels cold outside. A warm coat and layers will help." };
  }
  if (typeof weather.windSpeed === "number" && weather.windSpeed >= 10) {
    return { kind: "wind", text: "Wind is strong today. A wind-resistant layer may be useful." };
  }
  return { kind: "mild", text: "Check the next few hours before heading out and dress for the current temperature." };
}
