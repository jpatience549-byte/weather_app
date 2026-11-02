import { WiRaindrop } from "react-icons/wi";
import WeatherIcon from "./WeatherIcon";
import { localDay, percent, temperature } from "../weatherUtils";

function Forecast({ days, timezone, unit, available, source, googleError }) {
  return (
    <section id="forecast" className="card forecast-card" aria-labelledby="forecast-title">
      <div className="section-heading">
        <div><span className="eyebrow">THE NEXT FEW DAYS</span><h2 id="forecast-title">{source === "Google Weather" ? "Daily outlook" : "5-day forecast"}</h2></div>
        <span className="section-note">{source === "Google Weather" ? "Hourly Google Weather samples" : "3-hour forecast samples"}</span>
      </div>
      {days.length ? (
        <div className="forecast-scroll">
          {days.map((day) => (
            <article className="forecast-day" key={day.key}>
              <strong>{localDay(day.time, timezone, { weekday: "short" })}</strong>
              <span className="forecast-date">{localDay(day.time, timezone, { day: "numeric", month: "short" })}</span>
              <WeatherIcon code={day.representative.code} icon={day.representative.icon} />
              <div className="forecast-temps">
                <strong>{temperature(day.high, unit)}</strong><span>{temperature(day.low, unit)}</span>
              </div>
              <span className="forecast-description">{day.representative.description}</span>
              <span className="forecast-rain"><WiRaindrop aria-hidden="true" /> {percent(day.precipitation)}</span>
            </article>
          ))}
        </div>
      ) : <p className="unavailable">{available ? "No daily forecast is available." : "The forecast is unavailable right now."}</p>}
      {googleError && <p className="forecast-provider-note">{googleError} {source === "OpenWeather" && "OpenWeather forecast is shown."}</p>}
      {source === "Google Weather" && <p className="weather-attribution">Source: Includes weather data from Google</p>}
    </section>
  );
}

export default Forecast;
