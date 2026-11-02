import winterParka from "./assets/outfits/winter-parka.png";
import winterMenswear from "./assets/outfits/winter-menswear.png";
import mildLayers from "./assets/outfits/mild-layers.png";
import hotLinen from "./assets/outfits/hot-linen.png";
import hotMenswear from "./assets/outfits/hot-menswear.png";

const looks = {
  cold: [
    {
      style: "women",
      src: winterParka,
      alt: "Warm parka, knit hat, scarf, gloves, and boots",
    },
    {
      style: "men",
      src: winterMenswear,
      alt: "Wool coat, sweater, scarf, trousers, and boots",
    },
  ],
  mild: [
    {
      style: "women",
      src: mildLayers,
      alt: "Light olive cardigan, jeans, and sneakers",
    },
  ],
  hot: [
    {
      style: "women",
      src: hotLinen,
      alt: "Breathable linen outfit and wide-brimmed hat",
    },
    {
      style: "men",
      src: hotMenswear,
      alt: "Light T-shirt, shorts, sunglasses, and sneakers",
    },
  ],
};

const apparentTemperature = (weather) =>
  typeof weather.feelsLike === "number"
    ? weather.feelsLike
    : typeof weather.temperature === "number" ? weather.temperature : null;

export function getOutfitScenario(weather) {
  const apparent = apparentTemperature(weather);
  if (apparent === null) {
    return { label: "Outfit guidance unavailable", looks: [] };
  }
  const snowy = weather.code >= 600 && weather.code < 700;
  if (snowy || apparent <= 12) {
    return { label: snowy ? "Snowy weather layers" : "Cold weather layers", looks: looks.cold };
  }
  if (apparent < 26) {
    return { label: "Comfortable everyday layers", looks: looks.mild };
  }
  return { label: "Light clothing for warm weather", looks: looks.hot };
}

export function clothingTips(weather, now) {
  const tips = [];
  const apparent = apparentTemperature(weather);
  if (apparent === null) return tips;
  const snowy = weather.code >= 600 && weather.code < 700;
  const raining = weather.code >= 200 && weather.code < 600;
  const next = weather.forecast?.filter((item) => item.time > now).slice(0, 4) ?? [];
  const rainExpected = next.some((item) => item.precipitation >= 0.4);

  if (snowy || apparent <= 5) tips.push("Insulated coat and warm layers");
  else if (apparent <= 12) tips.push("A coat or warm sweater");
  else if (apparent < 26) tips.push("Comfortable layers");
  else tips.push("Light, breathable clothing");

  if (snowy) tips.push("Waterproof boots and gloves");
  else if (raining || rainExpected) tips.push("Bring an umbrella or rain layer");
  if (weather.windSpeed >= 10) tips.push("Add a wind-resistant layer");
  if (apparent >= 30) tips.push("Carry water");

  return tips.slice(0, 4);
}
