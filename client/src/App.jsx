import { useState } from "react";
import axios from "axios";
import "./App.css";

import SearchBar from "./components/SearchBar";
import WeatherCard from "./components/WeatherCard";
import Forecast from "./components/Forecast";
import Loading from "./components/Loading";
import ErrorMessage from "./components/ErrorMessage";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchWeather = async () => {
    if (!city.trim()) {
      setError("Please enter a city.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `http://localhost:5000/weather/${city}`
      );

      setWeather(response.data);

      // Temporary forecast (we'll replace with real API later)
      setForecast([
        { day: "Mon", icon: "☀️", temp: 30, description: "Sunny" },
        { day: "Tue", icon: "🌤️", temp: 28, description: "Clear" },
        { day: "Wed", icon: "☁️", temp: 27, description: "Cloudy" },
        { day: "Thu", icon: "🌧️", temp: 26, description: "Rain" },
        { day: "Fri", icon: "⛅", temp: 29, description: "Partly Cloudy" },
      ]);
    } catch (error) {
      setWeather(null);
      setForecast([]);
      setError("City not found. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="glass-card">

        <h1 className="title">🌤 Weather Forecast</h1>

        <SearchBar
          city={city}
          setCity={setCity}
          searchWeather={searchWeather}
        />

        {loading && <Loading />}

        {error && <ErrorMessage message={error} />}

        {weather && <WeatherCard weather={weather} />}

        {forecast.length > 0 && (
          <Forecast forecast={forecast} />
        )}

      </div>
    </div>
  );
}

export default App;