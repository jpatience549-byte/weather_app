import { FiSearch, FiArrowRight } from "react-icons/fi";

function SearchBar({ city, setCity, onSearch, loading }) {
  return (
    <form className="search-box" role="search" onSubmit={(event) => {
      event.preventDefault();
      onSearch(city);
    }}>
      <label className="sr-only" htmlFor="city-search">Search for a city or location</label>
      <FiSearch className="search-icon" aria-hidden="true" />
      <input id="city-search" className="search-input" type="search"
        placeholder="Search for a city or location..." autoComplete="off"
        value={city} onChange={(event) => setCity(event.target.value)} />
      <button className="search-button" type="submit" disabled={loading}
        aria-label={loading ? "Searching weather" : "Search weather"}>
        {loading ? <span className="button-spinner" aria-hidden="true" /> : <FiArrowRight aria-hidden="true" />}
      </button>
    </form>
  );
}

export default SearchBar;
