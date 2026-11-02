import test from "node:test";
import assert from "node:assert/strict";
import { nearbySuggestions } from "./src/nearbySuggestions.js";

const now = 100;
const dryForecast = [{ time: 101, precipitation: 0 }, { time: 102, precipitation: 0.1 }];

test("weather selects supported nearby categories only when readings justify them", () => {
  assert.equal(nearbySuggestions({ code: 800, feelsLike: 31, forecast: dryForecast }, now)[0].category, "ice_cream_shop");
  assert.equal(nearbySuggestions({ code: 800, feelsLike: 27, forecast: dryForecast }, now)[0].category, "ice_cream_shop");
  assert.equal(nearbySuggestions({ code: 800, feelsLike: 24, uvIndex: 9, forecast: dryForecast }, now)[0].category, "ice_cream_shop");
  assert.equal(nearbySuggestions({ code: 801, feelsLike: 22, forecast: [{ time: 101, precipitation: 0.6 }] }, now)[0].category, "cafe");
  assert.equal(nearbySuggestions({ code: 500, feelsLike: 22 }, now)[0].category, "cafe");
  assert.equal(nearbySuggestions({ code: 800, temperature: 10, forecast: dryForecast }, now)[0].category, "cafe");
  assert.equal(nearbySuggestions({ code: 801, feelsLike: 22, forecast: dryForecast }, now)[0].category, "park");
  assert.deepEqual(nearbySuggestions({ code: 801, feelsLike: 22, forecast: null }, now), []);
  assert.deepEqual(nearbySuggestions({ code: null, feelsLike: null, forecast: null }, now), []);
});
