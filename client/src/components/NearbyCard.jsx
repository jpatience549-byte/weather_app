import { useEffect, useMemo, useState } from "react";
import { FiArrowUpRight, FiCoffee, FiMapPin, FiNavigation, FiSun } from "react-icons/fi";
import iceCreamShop from "../assets/ice-cream-shop.png";
import coffeeShop from "../assets/coffee-shop.png";
import { nearbySuggestions } from "../nearbySuggestions";

const apiBase = import.meta.env.VITE_API_BASE_URL || "";

function NearbyCard({ weather, now, preferDeviceLocation = false }) {
  const suggestions = nearbySuggestions(weather, now);
  const [chosen, setChosen] = useState("");
  const [deviceLocation, setDeviceLocation] = useState(null);
  const [locationNotice, setLocationNotice] = useState("");
  const [search, setSearch] = useState({ key: "", status: "idle", places: [], message: "" });
  const suggestion = suggestions.find((item) => item.category === chosen) ?? suggestions[0];
  const cityLocation = weather.coordinates;
  const locationError = weather.coordinateError ||
    "Weather response did not include coordinates.latitude/longitude and no city geocoding result was available.";
  const location = useMemo(() => deviceLocation ?? (cityLocation ? { ...cityLocation, source: "city" } : null),
    [deviceLocation, cityLocation]);
  const searchKey = location && suggestion
    ? `${location.latitude},${location.longitude}:${location.source}:${suggestion.category}` : "";
  const currentSearch = search.key === searchKey ? search : { key: searchKey, status: "loading", places: [], message: "" };

  useEffect(() => {
    if (!searchKey) return;
    const controller = new AbortController();
    fetch(apiBase + "/places/nearby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: suggestion.category, location }),
      signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Nearby places could not be loaded.");
      if (!Array.isArray(data?.places)) throw new Error("The places service returned an unexpected response.");
      setSearch({ key: searchKey, status: "ready", places: data.places, message: "" });
    }).catch((error) => {
      if (error.name !== "AbortError") {
        setSearch({ key: searchKey, status: "error", places: [], message: error.message === "Failed to fetch"
          ? "Could not reach the places server. Please try again." : error.message });
      }
    });
    return () => controller.abort();
  }, [searchKey, suggestion?.category, location]);

  function requestDeviceLocation() {
    if (!navigator.geolocation) {
      setDeviceLocation(null);
      setLocationNotice(`Device location is unavailable. Results are based on ${weather.city}.`);
      return;
    }

    setLocationNotice("Checking location permission…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDeviceLocation({ latitude: coords.latitude, longitude: coords.longitude, source: "device" });
        setLocationNotice("Results are based on your current location.");
      },
      (error) => {
        setDeviceLocation(null);
        setLocationNotice(error.code === 1
          ? `Location permission was denied. Results are based on ${weather.city}.`
          : `Device location is unavailable. Results are based on ${weather.city}.`);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    );
  }

  useEffect(() => {
    if (!preferDeviceLocation || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDeviceLocation({ latitude: coords.latitude, longitude: coords.longitude, source: "device" });
        setLocationNotice("Results are based on your current location.");
      },
      (error) => {
        setLocationNotice(error.code === 1
          ? `Location permission was denied. Results are based on ${weather.city}.`
          : `Device location is unavailable. Results are based on ${weather.city}.`);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    );
  }, [preferDeviceLocation, weather.city]);

  const isHot = suggestion?.category === "ice_cream_shop";
  const isCafe = suggestion?.category === "cafe";
  const shopImage = isHot ? iceCreamShop : isCafe ? coffeeShop : null;
  return (
    <section id="maps" className={"card nearby-card" + (isHot ? " nearby-cool" : "")} aria-labelledby="nearby-title">
      <div className="nearby-copy">
        <span className="eyebrow">PLACES FOR THE WEATHER</span>
        <div className="nearby-title-row">
          <span className="nearby-icon">{isHot ? <FiSun aria-hidden="true" /> : <FiCoffee aria-hidden="true" />}</span>
          <h2 id="nearby-title">Explore around {weather.city}</h2>
        </div>
        {suggestion ? <p className="nearby-reason">{suggestion.reason}</p>
          : <p>There isn’t enough weather data for a nearby suggestion yet.</p>}
        {suggestion && (weather.forecastSource === "Google Weather" || weather.uvIndex >= 8) &&
          <p className="weather-attribution">Includes data from Google Maps</p>}
        {suggestion && cityLocation && (
          <>
            <div className="nearby-controls">
              <div className="nearby-categories" role="group" aria-label="Place category">
                {suggestions.map((item) => <button type="button" key={item.category}
                  className={item.category === suggestion.category ? "selected" : ""}
                  aria-pressed={item.category === suggestion.category}
                  onClick={() => setChosen(item.category)}>{item.label}</button>)}
              </div>
              <button className="nearby-location-button" type="button" onClick={requestDeviceLocation}>
                <FiNavigation aria-hidden="true" /> Use my location
              </button>
            </div>
            <p className="nearby-disclosure"><FiMapPin aria-hidden="true" />
              {locationNotice || (deviceLocation ? "Results are based on your current location." : `Results are based on ${weather.city} city center.`)}
              {" "}Distances are straight line estimates.
            </p>
            <div className="nearby-results" aria-live="polite">
              {currentSearch.status === "loading" && <p className="nearby-state">Finding nearby {suggestion.label.toLowerCase()}…</p>}
              {currentSearch.status === "error" && <p className="nearby-state nearby-error" role="alert">{currentSearch.message}</p>}
              {currentSearch.status === "ready" && currentSearch.places.length === 0 &&
                <p className="nearby-state">No {suggestion.label.toLowerCase()} found in this search area. Try another category or your location.</p>}
              {currentSearch.status === "ready" && currentSearch.places.length > 0 && (
                <ul className="nearby-places">
                  {currentSearch.places.map((place) => <li key={place.id}>
                    <div><strong>{place.name}</strong><span>{place.address || "Address unavailable"}</span>
                      <small>{place.distanceKm != null ? `${place.distanceKm} km away` : ""}
                        {place.rating != null ? `${place.distanceKm != null ? " · " : ""}${place.rating.toFixed(1)} ★` : ""}</small></div>
                    <a href={place.directionsUrl} target="_blank" rel="noopener noreferrer"
                      aria-label={`Get directions to ${place.name} on Google Maps (opens in a new tab)`}>
                      Directions <FiArrowUpRight aria-hidden="true" />
                    </a>
                  </li>)}
                </ul>
              )}
              {currentSearch.status === "ready" && currentSearch.places.length > 0 &&
                <p className="maps-attribution" translate="no">Google Maps</p>}
            </div>
          </>
        )}
        {suggestion && !cityLocation && <p className="nearby-state">Nearby places unavailable: {locationError}</p>}
      </div>
      {shopImage ? <figure className="nearby-visual"><img src={shopImage} alt={isHot ? "Illustration of an ice cream shop" : "Lavender neighborhood coffee shop with outdoor seating"} loading="lazy" /><figcaption>Illustration</figcaption></figure>
        : <div className="nearby-visual nearby-simple" aria-hidden="true"><FiCoffee /></div>}
    </section>
  );
}

export default NearbyCard;
