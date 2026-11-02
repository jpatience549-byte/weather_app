const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const axios = require("axios");
const placesRoute = require("./places");

test("nearby places validates inputs, shapes results, and handles provider failures", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/places", placesRoute);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}/places/nearby`;
  const originalPost = axios.post;
  const originalKey = process.env.GOOGLE_MAPS_API_KEY;
  t.after(async () => {
    axios.post = originalPost;
    if (originalKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY;
    else process.env.GOOGLE_MAPS_API_KEY = originalKey;
    await new Promise((resolve) => server.close(resolve));
  });
  const body = { category: "cafe", location: { latitude: 9.2, longitude: 12.5, source: "city" } };
  const request = async (payload) => {
    const response = await fetch(base, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    return { status: response.status, data: await response.json() };
  };

  process.env.GOOGLE_MAPS_API_KEY = "test-only-placeholder";
  let response = await request({ ...body, category: "not_a_place_type" });
  assert.equal(response.status, 400);
  response = await request({ ...body, location: { latitude: 999, longitude: 12.5, source: "city" } });
  assert.equal(response.status, 400);

  delete process.env.GOOGLE_MAPS_API_KEY;
  response = await request(body);
  assert.equal(response.status, 503);
  assert.match(response.data.message, /GOOGLE_MAPS_API_KEY/);

  process.env.GOOGLE_MAPS_API_KEY = "test-only-placeholder";
  axios.post = async (url, payload, config) => {
    assert.equal(url, "https://places.googleapis.com/v1/places:searchNearby");
    assert.deepEqual(payload.includedTypes, ["cafe"]);
    assert.deepEqual(payload.locationRestriction.circle.center, { latitude: 9.2, longitude: 12.5 });
    assert.equal(payload.locationRestriction.circle.radius, 15000);
    assert.equal(config.headers["X-Goog-Api-Key"], "test-only-placeholder");
    assert.match(config.headers["X-Goog-FieldMask"], /places\.displayName/);
    return { data: { places: [{
      id: "sample-id", displayName: { text: "Sample Café" }, formattedAddress: "Sample Street",
      location: { latitude: 9.21, longitude: 12.5 }, rating: 4.2,
    }] } };
  };
  response = await request(body);
  assert.equal(response.status, 200);
  assert.equal(response.data.places[0].name, "Sample Café");
  assert.equal(response.data.places[0].rating, 4.2);
  assert.equal(typeof response.data.places[0].distanceKm, "number");
  assert.equal(new URL(response.data.places[0].directionsUrl).searchParams.get("destination_place_id"), "sample-id");
  assert.doesNotMatch(JSON.stringify(response.data), /test-only-placeholder/);

  axios.post = async () => ({ data: { places: [] } });
  response = await request(body);
  assert.deepEqual(response.data, { places: [] });

  axios.post = async () => { throw { response: { status: 403 } }; };
  response = await request(body);
  assert.equal(response.status, 503);
  assert.doesNotMatch(JSON.stringify(response.data), /test-only-placeholder/);

  axios.post = async () => { throw new Error("network failure"); };
  response = await request(body);
  assert.equal(response.status, 502);
});
