import { FaSearch } from "react-icons/fa";

function SearchBar({ city, setCity, searchWeather }) {

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      searchWeather();
    }
  };

  return (
    <div className="search-box">

      <input
        className="search-input"
        type="text"
        placeholder="Search any city in the world..."
        value={city}
        onChange={(e) => setCity(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <button
        className="search-button"
        onClick={searchWeather}
      >
        <FaSearch />
      </button>

    </div>
  );
}

export default SearchBar;