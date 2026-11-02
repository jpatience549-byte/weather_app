import { useState } from "react";
import { FiCheckCircle, FiSun } from "react-icons/fi";
import { localTime, percent, temperature } from "../weatherUtils";
import { clothingTips, getOutfitScenario } from "../outfitSuggestions";
import NearbyCard from "./NearbyCard";

function bestWindow(weather, now) {
  const slots = weather.forecast?.filter((item) => item.time > now).slice(0, 8) ?? [];
  const eligible = slots.filter((item) => {
    const localHour = new Date((item.time + weather.timezone) * 1000).getUTCHours();
    return localHour >= 6 && localHour <= 18 &&
      typeof item.precipitation === "number" &&
      typeof item.temperature === "number" &&
      item.precipitation <= 0.4 && item.temperature <= 35;
  });
  return eligible.sort((a, b) =>
    (a.precipitation * 100 + Math.abs(a.temperature - 25) * 2) -
    (b.precipitation * 100 + Math.abs(b.temperature - 25) * 2))[0] ?? null;
}

function Recommendations({ weather, unit, now, showNearby = true, preferDeviceLocation = false }) {
  const [lookStyle, setLookStyle] = useState("women");
  const best = bestWindow(weather, now);
  const tips = clothingTips(weather, now);
  const outfit = getOutfitScenario(weather);
  const selectedLook = outfit.looks.find((look) => look.style === lookStyle) ?? outfit.looks[0];
  return (
    <div className="recommendations">
      <section className="card wear-card" aria-labelledby="wear-title">
        <div className="section-heading">
          <div><span className="eyebrow">BE PREPARED</span><h2 id="wear-title">What to wear</h2></div>
          <span className="section-note">Today</span>
        </div>
        {selectedLook ? (
          <div className="wear-layout">
            <div className="outfit-preview">
              <img src={selectedLook.src} alt={selectedLook.alt} loading="lazy" />
            </div>
            <div className="wear-advice">
              <p className="outfit-label">{outfit.label}</p>
              <ul className="tips-list">
                {tips.map((tip) => <li key={tip}><FiCheckCircle aria-hidden="true" />{tip}</li>)}
              </ul>
            </div>
          </div>
        ) : <p className="unavailable">Current temperature is unavailable.</p>}
        {outfit.looks.length > 1 && (
          <div className="outfit-switch" role="group" aria-label="Outfit look">
            {outfit.looks.map((look) => (
              <button key={look.style} type="button"
                className={selectedLook.style === look.style ? "selected" : ""}
                aria-pressed={selectedLook.style === look.style}
                onClick={() => setLookStyle(look.style)}>
                {look.style === "women" ? "Women's look" : "Men's look"}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="card outdoors-card" aria-labelledby="outdoors-title">
        <div className="section-heading">
          <div><span className="eyebrow">MAKE A PLAN</span><h2 id="outdoors-title">Best time to go out</h2></div>
        </div>
        <div className="outdoors-content">
          <FiSun className="outdoors-sun" aria-hidden="true" />
          {best ? (
            <div>
              <strong>Around {localTime(best.time, weather.timezone)}</strong>
              <p>{percent(best.precipitation)} rain chance and about {temperature(best.temperature, unit)}{unit} in the {weather.forecastSource === "Google Weather" ? "hourly" : "3-hour"} forecast.</p>
            </div>
          ) : <p>Not enough favorable daytime forecast data for a suggestion.</p>}
        </div>
        {weather.forecastSource === "Google Weather" && <p className="weather-attribution">Source: Includes weather data from Google</p>}
      </section>
      {showNearby && <NearbyCard key={`${weather.city}:${weather.coordinates?.latitude}:${weather.coordinates?.longitude}`} weather={weather} now={now} preferDeviceLocation={preferDeviceLocation} />}
    </div>
  );
}

export default Recommendations;
