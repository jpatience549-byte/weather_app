import { localHour, localTime, percent } from "../weatherUtils";

function RainChance({ weather, now }) {
  const slots = weather.forecast?.filter((item) => item.time > now).slice(0, 8);
  const known = slots?.filter((item) => typeof item.precipitation === "number") ?? [];
  const peak = known.reduce((highest, item) =>
    !highest || item.precipitation > highest.precipitation ? item : highest, null);

  return (
    <section className="card rain-card" aria-labelledby="rain-title">
      <div className="section-heading">
        <div><span className="eyebrow">LOOKING AHEAD</span><h2 id="rain-title">Chance of rain</h2></div>
        <span className="section-note">{weather.forecastSource === "Google Weather" ? "Next 8 hours" : "Next 24 hours"}</span>
      </div>
      {known.length ? (
        <>
          <p className="rain-summary">
            <span>{peak.precipitation < 0.3 ? "Low chance" : peak.precipitation < 0.6 ? "Possible rain" : "Rain likely"}</span>
            Peak {percent(peak.precipitation)} at {localTime(peak.time, weather.timezone)}
          </p>
          <div className="rain-chart" role="img"
            aria-label={"Precipitation probability: " + slots.map((item) =>
              localTime(item.time, weather.timezone) + " " + percent(item.precipitation)).join(", ")}>
            {slots.map((item) => {
              const value = typeof item.precipitation === "number"
                ? Math.round(item.precipitation * 100) : null;
              return (
                <div className="rain-column" key={item.time} title={localTime(item.time, weather.timezone) + ": " + percent(item.precipitation)}>
                  <span className="rain-percent">{value == null ? "—" : value + "%"}</span>
                  <div className="rain-bar-track">
                    {value != null && <span className="rain-bar" style={{ height: value + "%" }} />}
                  </div>
                  <span className="rain-time">{localHour(item.time, weather.timezone)}</span>
                </div>
              );
            })}
          </div>
          <p className="chart-caption">Forecast probability at {weather.forecastSource === "Google Weather" ? "hourly" : "3-hour"} intervals</p>
        </>
      ) : <p className="unavailable">Precipitation probability is unavailable for this location.</p>}
      {weather.forecastSource === "Google Weather" && <p className="weather-attribution">Source: Includes weather data from Google</p>}
    </section>
  );
}

export default RainChance;
