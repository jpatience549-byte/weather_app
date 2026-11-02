import { FiCalendar, FiHome, FiMap, FiMapPin, FiSettings } from "react-icons/fi";
import { WiCloud } from "react-icons/wi";

const links = [
  { id: "overview", label: "Overview", Icon: FiHome },
  { id: "forecast", label: "Forecast", Icon: FiCalendar },
  { id: "maps", label: "Maps", Icon: FiMap },
];

function Sidebar({ activeSection, panel, onNavigate }) {
  return (
    <aside className="sidebar" aria-label="Skywise sidebar">
      <a className="brand sidebar-brand" href="#overview" onClick={() => onNavigate("overview")}
        aria-label="Skywise overview">
        <span className="brand-icon"><WiCloud aria-hidden="true" /></span>
        <span>Skywise</span>
      </a>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {links.map(({ id, label, Icon }) => (
          <button key={id} className={activeSection === id && !panel ? "active" : ""}
            type="button" aria-current={activeSection === id && !panel ? "page" : undefined}
            onClick={() => onNavigate(id)}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
        <button type="button" className={activeSection === "saved" && !panel ? "active" : ""}
          aria-current={activeSection === "saved" && !panel ? "page" : undefined}
          onClick={() => onNavigate("saved")}>
          <FiMapPin aria-hidden="true" /><span>Saved locations</span>
        </button>
      </nav>

      <button className={"sidebar-settings" + (activeSection === "settings" && !panel ? " active" : "")}
        type="button" aria-current={activeSection === "settings" && !panel ? "page" : undefined}
        onClick={() => onNavigate("settings")}>
        <FiSettings aria-hidden="true" /><span>Settings</span>
      </button>
    </aside>
  );
}

export default Sidebar;
