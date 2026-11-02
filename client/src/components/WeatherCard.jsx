import { FiMapPin, FiEye, FiDroplet, FiCloudRain, FiWind, FiThermometer, FiAlertTriangle, FiInfo } from "react-icons/fi";
import { WiBarometer, WiHumidity, WiStrongWind } from "react-icons/wi";
import WeatherIcon from "./WeatherIcon";
import { currentAdvice, direction, localDay, localTime, temperature, weatherKind, windSpeed } from "../weatherUtils";

const adviceIcons = {
  heat: FiDroplet,
  rain: FiCloudRain,
  storm: FiAlertTriangle,
  snow: FiThermometer,
  cold: FiThermometer,
  wind: FiWind,
  mild: FiInfo,
};

const countryName = (code) => {
  if (!code) return "";
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code; }
  catch { return code; }
};

function WeatherCard({ weather, unit, windUnit, now }) {
  const kind = weatherKind(weather.code);
  const place = [weather.city, countryName(weather.country)].filter(Boolean).join(", ");
  const visibility = typeof weather.visibility === "number"
    ? `${(weather.visibility / 1000).toFixed(weather.visibility % 1000 ? 1 : 0)} km`
    : "Unavailable";
  const wind = windSpeed(weather.windSpeed, unit, windUnit);
  const from = direction(weather.windDirection);
  const advice = currentAdvice(weather, now);
  const AdviceIcon = adviceIcons[advice.kind];

  return (
    <section id="overview" className={"card hero-card hero-" + kind + (weather.icon.endsWith("n") ? " hero-night" : "")} aria-labelledby="current-title">
      <div className="hero-scrim" />
      <div className="hero-content">
        <div className="hero-topline">
          <div>
            <h1 id="current-title"><FiMapPin aria-hidden="true" /> {place}</h1>
            <p>{localDay(now, weather.timezone, {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            })}</p>
          </div>
          <div className="local-clock"><span>Local time</span><strong>{localTime(now, weather.timezone)}</strong></div>
        </div>
        <div className="hero-condition">
          <WeatherIcon code={weather.code} icon={weather.icon} className="hero-weather-icon" />
          <div>
            <div className="hero-temperature">{temperature(weather.temperature, unit)}<span>{unit}</span></div>
            <h2>{weather.description}</h2>
            <p>Feels like {temperature(weather.feelsLike, unit)}{unit}</p>
          </div>
        </div>
        <div className="hero-advice">
          <span className="hero-advice-icon"><AdviceIcon aria-hidden="true" /></span>
          <p>{advice.text}</p>
        </div>
        <div className="hero-metrics">
          <div><WiHumidity aria-hidden="true" /><span>Humidity<strong>{typeof weather.humidity === "number" ? weather.humidity + "%" : "Unavailable"}</strong></span></div>
          <div><WiStrongWind aria-hidden="true" /><span>Wind<strong>{wind}{from && <small> {from}</small>}</strong></span></div>
          <div><FiEye aria-hidden="true" /><span>Visibility<strong>{visibility}</strong></span></div>
          <div><WiBarometer aria-hidden="true" /><span>Pressure<strong>{typeof weather.pressure === "number" ? weather.pressure + " hPa" : "Unavailable"}</strong></span></div>
        </div>
        {weather.currentIncludesGoogle && <p className="weather-attribution">Source: Includes weather data from Google</p>}
      </div>
    </section>
  );
}

export default WeatherCard;
