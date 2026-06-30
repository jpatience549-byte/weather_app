import {
  WiDaySunny,
  WiCloud,
  WiRain,
  WiSnow,
  WiThunderstorm,
  WiHumidity,
  WiStrongWind,
  WiThermometer,
  WiBarometer,
} from "react-icons/wi";

function getWeatherIcon(description = "") {
  const text = description.toLowerCase();

  if (text.includes("cloud")) return <WiCloud className="weather-main-icon" />;
  if (text.includes("rain")) return <WiRain className="weather-main-icon" />;
  if (text.includes("snow")) return <WiSnow className="weather-main-icon" />;
  if (text.includes("storm") || text.includes("thunder"))
    return <WiThunderstorm className="weather-main-icon" />;

  return <WiDaySunny className="weather-main-icon" />;
}

function WeatherCard({ weather }) {
  if (!weather) return null;

  return (
    <div className="weather-card">
      <div className="weather-header">
        {getWeatherIcon(weather.description)}

        <h2 className="city-name">
          📍 {weather.city}
        </h2>

        <h1 className="temperature">
          {Math.round(weather.temperature)}°
        </h1>

        <p className="description">
          {weather.description}
        </p>
      </div>

      <div className="weather-details">
        <div className="detail-box">
          <WiThermometer className="detail-icon" />
          <span>Feels Like</span>
          <h3>{Math.round(weather.feelsLike)}°C</h3>
        </div>

        <div className="detail-box">
          <WiHumidity className="detail-icon" />
          <span>Humidity</span>
          <h3>{weather.humidity}%</h3>
        </div>

        <div className="detail-box">
          <WiStrongWind className="detail-icon" />
          <span>Wind Speed</span>
          <h3>{weather.windSpeed} m/s</h3>
        </div>

        <div className="detail-box">
          <WiBarometer className="detail-icon" />
          <span>Pressure</span>
          <h3>{weather.pressure} hPa</h3>
        </div>
      </div>
    </div>
  );
}

export default WeatherCard;