function Forecast({ forecast }) {
  return (
    <div className="forecast-section">

      <h2 className="forecast-title">
        📅 5-Day Forecast
      </h2>

      <div className="forecast-container">

        {forecast.map((item, index) => (
          <div className="forecast-card" key={index}>

            <h4>{item.day}</h4>

            <div className="icon">
              {item.icon}
            </div>

            <p className="forecast-description">
              {item.description}
            </p>

            <div className="temp">
              {item.temp}°
            </div>

          </div>
        ))}

      </div>

    </div>
  );
}

export default Forecast;