import {
  WiDaySunny, WiNightClear, WiDayCloudy, WiNightAltCloudy,
  WiCloudy, WiRain, WiThunderstorm, WiSnow, WiFog, WiShowers,
} from "react-icons/wi";
import { weatherKind } from "../weatherUtils";

function WeatherIcon({ code, icon = "", className = "" }) {
  const kind = weatherKind(code);
  const night = icon.endsWith("n");
  const Icon = {
    storm: WiThunderstorm,
    showers: WiShowers,
    rain: WiRain,
    snow: WiSnow,
    mist: WiFog,
    clear: night ? WiNightClear : WiDaySunny,
    "partly-cloudy": night ? WiNightAltCloudy : WiDayCloudy,
    cloudy: WiCloudy,
  }[kind];

  return <Icon className={"weather-icon " + kind + " " + className}
    role="img" aria-label={kind.replace("-", " ")} />;
}

export default WeatherIcon;
