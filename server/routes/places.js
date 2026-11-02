const express = require("express");
const axios = require("axios");

const router = express.Router();
const PLACES_URL = "https://places.googleapis.com/v1/places:searchNearby";
const FIELD_MASK = "places.id,places.displayName,places.formattedAddress,places.location,places.rating";
const CATEGORIES = new Set(["ice_cream_shop", "cafe", "library", "shopping_mall", "park"]);

function validCoordinate(value, minimum, maximum) {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function straightLineDistanceKm(from, to) {
  if (!validCoordinate(to?.latitude, -90, 90) || !validCoordinate(to?.longitude, -180, 180)) return null;
  const radians = (degrees) => degrees * Math.PI / 180;
  const deltaLatitude = radians(to.latitude - from.latitude);
  const deltaLongitude = radians(to.longitude - from.longitude);
  const arc = Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) *
    Math.sin(deltaLongitude / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(arc), Math.sqrt(1 - arc)) * 10) / 10;
}

function toResult(place, origin) {
  const name = place?.displayName?.text;
  if (typeof name !== "string" || !name.trim() || typeof place.id !== "string" || !place.id) return null;
  const address = typeof place.formattedAddress === "string" ? place.formattedAddress : null;
  const directions = new URL("https://www.google.com/maps/dir/");
  directions.searchParams.set("api", "1");
  directions.searchParams.set("destination", address || name);
  directions.searchParams.set("destination_place_id", place.id);

  const distanceKm = straightLineDistanceKm(origin, place.location);
  const rating = typeof place.rating === "number" && place.rating >= 1 && place.rating <= 5
    ? place.rating : null;
  return { id: place.id, name: name.trim(), address, distanceKm, rating, directionsUrl: directions.toString() };
}

router.post("/nearby", async (req, res) => {
  const { category, location } = req.body ?? {};
  if (!CATEGORIES.has(category)) {
    return res.status(400).json({ message: "Choose a supported place category." });
  }
  if (!location || !validCoordinate(location.latitude, -90, 90) ||
      !validCoordinate(location.longitude, -180, 180) ||
      !["city", "device"].includes(location.source)) {
    return res.status(400).json({ message: "Choose a valid city or location." });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: "Set GOOGLE_MAPS_API_KEY in server/.env to load nearby places." });
  }

  const origin = { latitude: location.latitude, longitude: location.longitude };
  try {
    const { data } = await axios.post(PLACES_URL, {
      includedTypes: [category],
      maxResultCount: 6,
      rankPreference: "DISTANCE",
      locationRestriction: {
        circle: { center: origin, radius: location.source === "device" ? 3000 : 15000 },
      },
    }, {
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": FIELD_MASK },
      timeout: 10000,
    });
    const places = Array.isArray(data?.places) ? data.places.map((place) => toResult(place, origin)).filter(Boolean) : [];
    return res.json({ places });
  } catch (error) {
    const status = error.response?.status;
    if (status === 400) return res.status(502).json({ message: "The places service rejected the search. Please try another category." });
    if (status === 401 || status === 403) return res.status(503).json({ message: "Places access is unavailable. Check the server key, Places API access, and billing." });
    if (status === 429) return res.status(503).json({ message: "The places service is busy. Please try again shortly." });
    return res.status(502).json({ message: "Nearby places could not be loaded. Please try again." });
  }
});

module.exports = router;
