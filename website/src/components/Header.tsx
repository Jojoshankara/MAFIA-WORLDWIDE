import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useStore } from "../store/useStore";

/**
 * On the runway (home) the header floats top-left and scales with the stage,
 * exactly as in the original static page. Everywhere else it becomes a
 * conventional sticky store header.
 */
export default function Header({ floating }: { floating: boolean }) {
  const theme = useStore((s) => s.theme);
  const settings = useStore((s) => s.settings);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!floating) return;
    const update = () =>
      setScale(Math.max(window.innerWidth / 1440, window.innerHeight / 900));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [floating]);

  return (
    <header
      className={floating ? "header-bar" : "header-bar static"}
      style={floating ? { transform: `scale(${scale})` } : undefined}
    >
      <Link to="/" aria-label={`${settings.brandName} — home`}>
        <img
          src={settings.logo ?? "/mafia-logo.svg"}
          alt={settings.brandName}
          className="brand-logo"
        />
      </Link>
      <div className="header-actions">
        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          aria-label="Toggle colour theme"
        >
          {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </button>
      </div>
    </header>
  );
}
