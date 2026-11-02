import WeatherIcon from "./WeatherIcon";
import { localHour, temperature } from "../weatherUtils";

function HourlyForecast({ weather, unit, now }) {
  const slots = weather.forecast?.filter((item) => item.time > now).slice(0, 8);

  return (
    <section className="card hourly-card" aria-labelledby="hourly-title">
      <div className="section-heading">
        <div><span className="eyebrow">COMING UP</span><h2 id="hourly-title">Hourly forecast</h2></div>
        <span className="section-note">{weather.forecastSource === "Google Weather" ? "Next 8 hours · hourly" : "Next 24 hours · 3-hour steps"}</span>
      </div>
      {slots?.length ? (
        <div className="hourly-scroll" aria-label="Current conditions and upcoming three-hour forecasts">
          <div className="hour-item current-hour">
            <span>Now</span>
            <WeatherIcon code={weather.code} icon={weather.icon} />
            <strong>{temperature(weather.temperature, unit)}</strong>
          </div>
          {slots.map((item) => (
            <div className="hour-item" key={item.time}>
              <span>{localHour(item.time, weather.timezone)}</span>
              <WeatherIcon code={item.code} icon={item.icon} />
              <strong>{temperature(item.temperature, unit)}</strong>
            </div>
          ))}
        </div>
      ) : <p className="unavailable">The hourly forecast is unavailable right now.</p>}
      {weather.forecastSource === "Google Weather" && <p className="weather-attribution">Source: Includes weather data from Google</p>}
    </section>
  );
}

export default HourlyForecast;
