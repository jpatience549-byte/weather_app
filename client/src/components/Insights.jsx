import { WiHumidity, WiStrongWind, WiSunrise, WiSunset, WiDaySunny } from "react-icons/wi";
import { FiWind } from "react-icons/fi";
import { airQualityLabel, direction, localTime, windSpeed } from "../weatherUtils";

function Insights({ weather, unit, windUnit }) {
  const aqi = weather.airQuality;
  const uv = typeof weather.uvIndex === "number" ? weather.uvIndex : null;
  const wind = windSpeed(weather.windSpeed, unit, windUnit);
  const from = direction(weather.windDirection);

  return (
    <section id="air-quality" className="card insights-card" aria-labelledby="insights-title">
      <div className="section-heading">
        <div><span className="eyebrow">THE DETAILS</span><h2 id="insights-title">Today's insights</h2></div>
      </div>
      <div className="insights-grid">
        <article className="insight-tile uv-tile">
          <div className="tile-label"><WiDaySunny aria-hidden="true" /> UV index</div>
          <div className="uv-unavailable"><span className="uv-gauge" aria-hidden="true" /><strong>{uv === null ? "Unavailable" : uv}</strong></div>
          <p className={uv === null ? "" : "weather-attribution"}>{uv === null ? weather.uvReason || "Current UV is unavailable." : "Source: Includes weather data from Google"}</p>
        </article>
        <article className="insight-tile">
          <div className="tile-label"><FiWind aria-hidden="true" /> Air quality</div>
          <div className="insight-value aqi-value">{aqi == null ? "—" : airQualityLabel(aqi)}</div>
          <p>{aqi == null ? "Unavailable" : "OpenWeather AQI " + aqi + " of 5"}</p>
        </article>
        <article className="insight-tile">
          <div className="tile-label"><WiHumidity aria-hidden="true" /> Humidity</div>
          <div className="insight-value">{typeof weather.humidity === "number" ? weather.humidity : "—"}{typeof weather.humidity === "number" && <span>%</span>}</div>
          <p>Current reading</p>
        </article>
        <article className="insight-tile">
          <div className="tile-label"><WiStrongWind aria-hidden="true" /> Wind speed</div>
          <div className="insight-value compact">{wind}</div>
          <p>{from ? "From the " + from : "Direction unavailable"}</p>
        </article>
        <article className="insight-tile">
          <div className="tile-label sunrise"><WiSunrise aria-hidden="true" /> Sunrise</div>
          <div className="insight-value compact">{localTime(weather.sunrise, weather.timezone)}</div>
          <p>Local time</p>
        </article>
        <article className="insight-tile">
          <div className="tile-label sunset"><WiSunset aria-hidden="true" /> Sunset</div>
          <div className="insight-value compact">{localTime(weather.sunset, weather.timezone)}</div>
          <p>Local time</p>
        </article>
      </div>
      {weather.currentIncludesGoogle && <p className="weather-attribution">Source: Includes weather data from Google</p>}
    </section>
  );
}

export default Insights;
