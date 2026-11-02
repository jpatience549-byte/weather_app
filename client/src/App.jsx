import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import SearchBar from "./components/SearchBar";
import WeatherCard from "./components/WeatherCard";
import Insights from "./components/Insights";
import HourlyForecast from "./components/HourlyForecast";
import RainChance from "./components/RainChance";
import Forecast from "./components/Forecast";
import Recommendations from "./components/Recommendations";
import NearbyCard from "./components/NearbyCard";
import Loading from "./components/Loading";
import ErrorMessage from "./components/ErrorMessage";
import Sidebar from "./components/Sidebar";
import { dailyForecast } from "./weatherUtils";
import { WiDayCloudy } from "react-icons/wi";
import { FiCheck, FiX } from "react-icons/fi";

const initialCity = import.meta.env.VITE_DEFAULT_CITY || "Lagos";
const apiBase = import.meta.env.VITE_API_BASE_URL || "";
const savedCitiesKey = "skywise.savedCities";
const preferencesKey = "skywise.preferences";
const defaultPreferences = {
  temperatureUnit: "C",
  windUnit: "km/h",
  theme: "light",
  reducedMotion: false,
  defaultCity: initialCity,
  useDeviceLocation: false,
  nearbyRecommendations: true,
};

function readSavedCities() {
  try {
    const stored = JSON.parse(localStorage.getItem(savedCitiesKey));
    return Array.isArray(stored) ? stored.filter((city) => typeof city === "string" && city.trim()) : [];
  } catch {
    return [];
  }
}

function readPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(preferencesKey));
    const preferences = { ...defaultPreferences, ...(stored && typeof stored === "object" ? stored : {}) };
    return {
      ...preferences,
      theme: preferences.theme === "dark" ? "dark" : "light",
      temperatureUnit: preferences.temperatureUnit === "F" ? "F" : "C",
      windUnit: ["km/h", "mph", "m/s"].includes(preferences.windUnit) ? preferences.windUnit : "km/h",
    };
  } catch {
    return defaultPreferences;
  }
}

function App() {
  const [city, setCity] = useState(() => readPreferences().defaultCity);
  const [weather, setWeather] = useState(null);
  const [preferences, setPreferences] = useState(readPreferences);
  const [settingsDraft, setSettingsDraft] = useState(readPreferences);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const [activeSection, setActiveSection] = useState("overview");
  const [panel, setPanel] = useState(null);
  const [savedCities, setSavedCities] = useState(readSavedCities);
  const requestRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(savedCitiesKey, JSON.stringify(savedCities));
    } catch {
      // Saved locations remain usable for this visit when storage is unavailable.
    }
  }, [savedCities]);

  useEffect(() => {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(preferences));
    } catch {
      // Preferences remain active for this visit when storage is unavailable.
    }
    document.documentElement.classList.toggle("reduced-motion", preferences.reducedMotion);
  }, [preferences]);

  const displayTheme = activeSection === "settings" ? settingsDraft.theme : preferences.theme;

  useEffect(() => {
    document.documentElement.dataset.theme = displayTheme;
    document.documentElement.style.colorScheme = displayTheme;
  }, [displayTheme]);

  const searchWeather = useCallback(async (requestedCity) => {
    const query = requestedCity.trim();
    requestRef.current?.abort();
    if (!query) {
      setLoading(false);
      setWeather(null);
      setError("Enter a city or location to see its weather.");
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    setWeather(null);

    try {
      const response = await fetch(
        apiBase + "/weather/" + encodeURIComponent(query),
        { signal: controller.signal },
      );
      const body = await response.text();
      let data = null;
      if (body.trim()) {
        try {
          data = JSON.parse(body);
        } catch {
          throw new Error(`Weather server returned an invalid response (HTTP ${response.status}).`);
        }
      }
      if (!response.ok) {
        throw new Error(data?.message || `Weather server returned HTTP ${response.status}.`);
      }
      if (!data || typeof data !== "object") {
        throw new Error("Weather server returned an empty response.");
      }
      setWeather(data);
      setCity(data.city);
    } catch (caught) {
      if (caught.name !== "AbortError") {
        setError(caught.message === "Failed to fetch"
          ? "Could not reach the weather server. Check that it is running."
          : caught.message);
      }
    } finally {
      if (requestRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const firstTick = window.setTimeout(() => {
      if (active) {
        setNow(Math.floor(Date.now() / 1000));
        searchWeather(preferences.defaultCity);
      }
    }, 0);
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 60000);
    return () => {
      active = false;
      window.clearTimeout(firstTick);
      requestRef.current?.abort();
      window.clearInterval(timer);
    };
  }, [preferences.defaultCity, searchWeather]);

  const forecast = weather?.forecast;
  const days = weather ? dailyForecast(forecast, weather.timezone) : [];
  const unit = preferences.temperatureUnit;
  const currentCitySaved = weather && savedCities.some((saved) =>
    saved.toLocaleLowerCase() === weather.city.toLocaleLowerCase());

  function navigateTo(section) {
    if (section === "settings") setSettingsDraft(preferences);
    setPanel(null);
    setActiveSection(section);
  }

  function savePreferences() {
    setPreferences(settingsDraft);
    setPanel(null);
    if (settingsDraft.defaultCity.trim() && settingsDraft.defaultCity.trim() !== city) {
      setCity(settingsDraft.defaultCity.trim());
      searchWeather(settingsDraft.defaultCity.trim());
    }
  }

  function clearSavedLocations() {
    setSavedCities([]);
    setSettingsDraft((current) => ({ ...current, useDeviceLocation: false }));
  }

  function toggleCurrentCity() {
    if (!weather) return;
    setSavedCities((current) => currentCitySaved
      ? current.filter((saved) => saved.toLocaleLowerCase() !== weather.city.toLocaleLowerCase())
      : [...current, weather.city]);
  }

  function openSavedCity(saved) {
    setCity(saved);
    navigateTo("overview");
    searchWeather(saved);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app" data-theme={displayTheme}>
      <div className="dashboard-shell">
        <Sidebar activeSection={activeSection} panel={panel}
          onNavigate={navigateTo} />
        <div className="dashboard-content">
          <header className="topbar">
            <SearchBar city={city} setCity={setCity} onSearch={searchWeather} loading={loading} />
            <div className="unit-switch" role="group" aria-label="Temperature unit">
              <button type="button" className={unit === "C" ? "active" : ""}
                aria-pressed={unit === "C"} onClick={() => setPreferences((current) => ({ ...current, temperatureUnit: "C" }))}>°C</button>
              <button type="button" className={unit === "F" ? "active" : ""}
                aria-pressed={unit === "F"} onClick={() => setPreferences((current) => ({ ...current, temperatureUnit: "F" }))}>°F</button>
            </div>
          </header>
          <main>
          {activeSection === "saved" && (
            <section className="sidebar-panel card" aria-labelledby="saved-locations-title">
              <div className="sidebar-panel-heading">
                <div><span className="eyebrow">YOUR PLACES</span><h2 id="saved-locations-title">Saved locations</h2></div>
                <button type="button" className="panel-close" aria-label="Close saved locations" onClick={() => navigateTo("overview")}><FiX /></button>
              </div>
              {weather && <button type="button" className="save-current-city" onClick={toggleCurrentCity}>
                {currentCitySaved ? `Remove ${weather.city} from saved locations` : `Save ${weather.city}`}
              </button>}
              {savedCities.length ? (
                <ul className="saved-city-list">
                  {savedCities.map((saved) => <li key={saved}>
                    <button type="button" onClick={() => openSavedCity(saved)}>{saved}</button>
                    <button type="button" className="remove-saved-city" aria-label={`Remove ${saved} from saved locations`}
                      onClick={() => setSavedCities((current) => current.filter((cityName) => cityName !== saved))}><FiX aria-hidden="true" /></button>
                  </li>)}
                </ul>
              ) : <p className="sidebar-panel-empty">No saved locations yet. Search for a city, then save it here.</p>}
            </section>
          )}
          {activeSection === "settings" && (
            <section className="sidebar-panel card" aria-labelledby="settings-title">
              <div className="sidebar-panel-heading">
                <div><span className="eyebrow">PREFERENCES</span><h2 id="settings-title">Settings</h2></div>
                <button type="button" className="panel-close" aria-label="Close settings" onClick={() => navigateTo("overview")}><FiX /></button>
              </div>
              <div className="settings-row">
                <div><strong>Temperature unit</strong><p>Choose how temperatures appear across the dashboard.</p></div>
                <div className="unit-switch" role="group" aria-label="Settings temperature unit">
                  <button type="button" className={settingsDraft.temperatureUnit === "C" ? "active" : ""}
                    aria-pressed={settingsDraft.temperatureUnit === "C"} onClick={() => setSettingsDraft((current) => ({ ...current, temperatureUnit: "C" }))}>°C</button>
                  <button type="button" className={settingsDraft.temperatureUnit === "F" ? "active" : ""}
                    aria-pressed={settingsDraft.temperatureUnit === "F"} onClick={() => setSettingsDraft((current) => ({ ...current, temperatureUnit: "F" }))}>°F</button>
                </div>
              </div>
              <div className="settings-grid">
                <label className="settings-field"><span>Wind speed</span>
                  <select value={settingsDraft.windUnit} onChange={(event) => setSettingsDraft((current) => ({ ...current, windUnit: event.target.value }))}>
                    <option>km/h</option><option>mph</option><option>m/s</option>
                  </select>
                </label>
                <label className="settings-field"><span>Default city</span>
                  <input value={settingsDraft.defaultCity} onChange={(event) => setSettingsDraft((current) => ({ ...current, defaultCity: event.target.value }))} placeholder="e.g. Lagos" />
                </label>
                <label className="settings-field"><span>Appearance</span>
                  <select value={settingsDraft.theme} onChange={(event) => setSettingsDraft((current) => ({ ...current, theme: event.target.value }))}>
                    <option value="light">Light</option><option value="dark">Dark</option>
                  </select>
                </label>
              </div>
              <div className="settings-options">
                <label className="settings-toggle"><span><strong>Use device location</strong><small>Ask for permission when using location-based features.</small></span>
                  <input type="checkbox" checked={settingsDraft.useDeviceLocation} onChange={(event) => setSettingsDraft((current) => ({ ...current, useDeviceLocation: event.target.checked }))} /><span className="toggle-track" /></label>
                <label className="settings-toggle"><span><strong>Reduced motion</strong><small>Minimize animations and transitions.</small></span>
                  <input type="checkbox" checked={settingsDraft.reducedMotion} onChange={(event) => setSettingsDraft((current) => ({ ...current, reducedMotion: event.target.checked }))} /><span className="toggle-track" /></label>
                <label className="settings-toggle"><span><strong>Nearby recommendations</strong><small>Show weather-based place suggestions.</small></span>
                  <input type="checkbox" checked={settingsDraft.nearbyRecommendations} onChange={(event) => setSettingsDraft((current) => ({ ...current, nearbyRecommendations: event.target.checked }))} /><span className="toggle-track" /></label>
              </div>
              <div className="settings-alerts"><strong>Weather alerts</strong><span>Rain, severe weather, and heat notifications are not supported yet.</span></div>
              <div className="settings-footer">
                <button type="button" className="clear-data-button" onClick={clearSavedLocations}>Clear saved locations</button>
                <button type="button" className="save-preferences-button" onClick={savePreferences}><FiCheck aria-hidden="true" /> Save preferences</button>
              </div>
              <p className="settings-about">Skywise · Weather data by OpenWeather and Google Weather.</p>
            </section>
          )}
          {error && <ErrorMessage message={error} />}
          {loading ? <Loading /> : weather ? (
            activeSection === "overview" ? (
              <div className="dashboard-grid">
                <WeatherCard weather={weather} unit={unit} windUnit={preferences.windUnit} now={now} />
                <Insights weather={weather} unit={unit} windUnit={preferences.windUnit} />
                <HourlyForecast weather={weather} unit={unit} now={now} />
                <RainChance weather={weather} now={now} />
                <Forecast days={days} timezone={weather.timezone} unit={unit} available={Array.isArray(forecast)} source={weather.forecastSource} googleError={weather.googleForecastError} />
                <Recommendations weather={weather} unit={unit} now={now}
                  showNearby={preferences.nearbyRecommendations}
                  preferDeviceLocation={preferences.useDeviceLocation} />
              </div>
            ) : activeSection === "forecast" ? (
              <div className="single-page-view">
                <div className="page-heading"><span className="eyebrow">YOUR WEATHER</span><h1>Forecast</h1><p>Plan the next few days with a clear daily outlook for {weather.city}.</p></div>
                <Forecast days={days} timezone={weather.timezone} unit={unit} available={Array.isArray(forecast)} source={weather.forecastSource} googleError={weather.googleForecastError} />
                <HourlyForecast weather={weather} unit={unit} now={now} />
              </div>
            ) : activeSection === "maps" ? (
              <div className="single-page-view">
                <div className="page-heading"><span className="eyebrow">DISCOVER NEARBY</span><h1>Maps</h1><p>Find places that fit today&apos;s weather around {weather.city}.</p></div>
                <NearbyCard weather={weather} now={now} preferDeviceLocation={preferences.useDeviceLocation} />
              </div>
            ) : null
          ) : (
            <section className="empty-state card" aria-live="polite">
              <WiDayCloudy aria-hidden="true" />
              <h1>Find your forecast</h1>
              <p>Search for a city to see current weather and the next few days.</p>
            </section>
          )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
