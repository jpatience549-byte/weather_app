export function nearbySuggestions(weather, now) {
  const code = weather?.code;
  const feelsLike = typeof weather?.feelsLike === "number" ? weather.feelsLike : weather?.temperature;
    const HOT_FEELS_LIKE = 30;
    const COLD_FEELS_LIKE = 12;
  const upcoming = Array.isArray(weather?.forecast)
    ? weather.forecast.filter((slot) => slot.time > now).slice(0, 4) : [];
  const raining = typeof code === "number" && code >= 200 && code < 600;
  const snowing = typeof code === "number" && code >= 600 && code < 700;
  const rainSoon = upcoming.some((slot) => typeof slot.precipitation === "number" && slot.precipitation >= 0.5);

  if (raining || rainSoon || snowing) {
    const reason = raining ? "Rain is reported—try somewhere indoors."
      : snowing ? "Snow is reported—find a warm indoor stop."
        : "Rain is expected soon—try somewhere indoors.";
    return [
      { category: "cafe", label: "Cafés", reason },
      { category: "library", label: "Libraries", reason },
      { category: "shopping_mall", label: "Shopping centers", reason },
    ];
  }
  if ((typeof feelsLike === "number" && (feelsLike >= HOT_FEELS_LIKE || (code === 800 && feelsLike >= 27))) ||
      (typeof weather?.uvIndex === "number" && weather.uvIndex >= 8)) {
    const reason = typeof weather?.uvIndex === "number" && weather.uvIndex >= 8 && feelsLike < 30
      ? "UV is high—consider a shaded or indoor stop." : "A cool treat for a hot afternoon.";
    return [
      { category: "ice_cream_shop", label: "Ice cream", reason },
      { category: "cafe", label: "Cafés", reason: "Take a break from the heat indoors." },
    ];
  }
  if (typeof feelsLike === "number" && feelsLike <= COLD_FEELS_LIKE) {
    return [{ category: "cafe", label: "Cafés", reason: "Warm up with an indoor break." }];
  }
  if (typeof feelsLike === "number" && feelsLike > 12 && feelsLike < 30 &&
      typeof code === "number" && code >= 800 && code <= 804 &&
      upcoming.length >= 2 && upcoming.every((slot) =>
        typeof slot.precipitation === "number" && slot.precipitation <= 0.2)) {
    return [{ category: "park", label: "Parks", reason: "Mild weather and a low rain chance suit a walk outside." }];
  }
  return [];
}
