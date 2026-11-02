const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const axios = require("axios");
const weatherRoute = require("./weather");

test("weather keeps OpenWeather primary and maps Google UV and forecast fallback", async (t) => {
  const app = express();
  app.use("/weather", weatherRoute);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const originalGet = axios.get;
  const originalOpenKey = process.env.API_KEY;
  const originalGoogleKey = process.env.GOOGLE_WEATHER_API_KEY;
  t.after(async () => {
    axios.get = originalGet;
    if (originalOpenKey === undefined) delete process.env.API_KEY;
    else process.env.API_KEY = originalOpenKey;
    if (originalGoogleKey === undefined) delete process.env.GOOGLE_WEATHER_API_KEY;
    else process.env.GOOGLE_WEATHER_API_KEY = originalGoogleKey;
    await new Promise((resolve) => server.close(resolve));
  });
  process.env.API_KEY = "open-test-key";
  process.env.GOOGLE_WEATHER_API_KEY = "google-test-key";
  let openForecastFails = false;
  let openCurrentMissing = false;
  let googleDenied = false;
  let googleUv = 7;
  let missingCoordinates = false;
  let geocodingFails = false;
  const called = [];
  axios.get = async (url, options) => {
    called.push(url);
    if (url.endsWith("/weather")) return { data: {
      name: "Test City", coord: missingCoordinates ? undefined : { lat: 6.5, lon: 3.4 }, timezone: 3600, dt: 100,
      sys: { country: "NG" }, main: { temp: 26, feels_like: 28, humidity: openCurrentMissing ? undefined : 72, pressure: 1012 },
      wind: { speed: openCurrentMissing ? undefined : 2, deg: 180 }, weather: [{ id: 801, description: "partly cloudy", icon: "02d" }],
    } };
    if (url === "https://api.openweathermap.org/geo/1.0/direct") {
      return { data: geocodingFails ? [] : [{ name: "Test City", lat: 6.5, lon: 3.4 }] };
    }
    if (url.endsWith("/forecast")) {
      if (openForecastFails) throw { response: { status: 503 } };
      return { data: { list: [{ dt: 200, main: { temp: 27, temp_min: 26, temp_max: 28 }, weather: [{ id: 800, description: "clear", icon: "01d" }], pop: 0.1 }] } };
    }
    if (url.endsWith("/air_pollution")) return { data: { list: [{ main: { aqi: 2 } }] } };
    assert.equal(options.headers["X-Goog-Api-Key"], "google-test-key");
    assert.equal(options.params["location.latitude"], 6.5);
    assert.equal(options.params["location.longitude"], 3.4);
    assert.equal(options.params.unitsSystem, "METRIC");
    if (googleDenied) throw { response: { status: 403 } };
    if (url.endsWith("/currentConditions:lookup")) return { data: {
      currentTime: "2026-11-02T12:00:00Z", uvIndex: googleUv,
      temperature: { degrees: 30 }, relativeHumidity: 65,
      wind: { speed: { value: 36, unit: "KILOMETERS_PER_HOUR" }, direction: { degrees: 180 } },
      precipitation: { probability: { percent: 20 } },
      weatherCondition: { type: "CLEAR", description: { text: "Sunny" } }, isDaytime: true,
    } };
    assert.equal(url, "https://weather.googleapis.com/v1/forecast/hours:lookup");
    assert.equal(options.params.hours, 24);
    assert.equal(options.params.pageSize, 24);
    return { data: { forecastHours: [{
      interval: { startTime: "2026-11-02T13:00:00Z" }, temperature: { degrees: 29 },
      weatherCondition: { type: "RAIN", description: { text: "Rain" } },
      precipitation: { probability: { percent: 60 } }, uvIndex: 5, isDaytime: true,
    }] } };
  };
  const request = async () => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/weather/Test%20City`);
    return { status: response.status, data: await response.json() };
  };

  let response = await request();
  assert.equal(response.status, 200);
  assert.equal(response.data.temperature, 26);
  assert.equal(response.data.uvIndex, 7);
  assert.equal(response.data.forecastSource, "OpenWeather");
  assert.equal(response.data.forecast[0].time, 200);
  assert.equal(response.data.currentIncludesGoogle, false);
  assert.ok(called.includes("https://weather.googleapis.com/v1/currentConditions:lookup"));
  assert.ok(called.includes("https://weather.googleapis.com/v1/forecast/hours:lookup"));
  assert.doesNotMatch(JSON.stringify(response.data), /test-key/);

  openCurrentMissing = true;
  response = await request();
  assert.equal(response.data.humidity, 65);
  assert.equal(response.data.windSpeed, 10);
  assert.equal(response.data.currentIncludesGoogle, true);
  openCurrentMissing = false;

  googleUv = 0;
  response = await request();
  assert.equal(response.data.uvIndex, 0);
  assert.equal(response.data.uvReason, null);
  googleUv = 7;

  openForecastFails = true;
  response = await request();
  assert.equal(response.data.forecastSource, "Google Weather");
  assert.equal(response.data.forecast[0].precipitation, 0.6);
  assert.equal(response.data.forecast[0].temperature, 29);
  assert.equal(response.data.forecast[0].code, 500);

  googleDenied = true;
  response = await request();
  assert.equal(response.status, 200);
  assert.equal(response.data.temperature, 26);
  assert.equal(response.data.uvIndex, null);
  assert.match(response.data.uvReason, /access is denied/);
  assert.equal(response.data.forecast, null);
  assert.doesNotMatch(JSON.stringify(response.data), /test-key/);

  delete process.env.GOOGLE_WEATHER_API_KEY;
  response = await request();
  assert.match(response.data.uvReason, /GOOGLE_WEATHER_API_KEY/);

  missingCoordinates = true;
  process.env.GOOGLE_WEATHER_API_KEY = "google-test-key";
  response = await request();
  assert.equal(response.data.coordinates.latitude, 6.5);
  assert.equal(response.data.coordinates.longitude, 3.4);
  assert.equal(response.data.coordinateSource, "OpenWeather city geocoding");
  assert.ok(called.includes("https://api.openweathermap.org/geo/1.0/direct"));

  geocodingFails = true;
  response = await request();
  assert.equal(response.data.coordinates, null);
  assert.match(response.data.coordinateError, /no lat\/lon/);
  assert.equal(response.data.forecast, null);

  delete process.env.API_KEY;
  response = await request();
  assert.equal(response.status, 503);
  assert.match(response.data.message, /server\/\.env/);
});
