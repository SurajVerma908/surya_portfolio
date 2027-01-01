import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api, { API_ORIGIN } from "../api";
import SiteMenuLink from "./SiteMenuLink";
import usePublicMenu from "../usePublicMenu";

function mediaUrl(file) {
  if (!file) return "";

  if (file.startsWith("http")) {
    return file;
  }

  if (file.startsWith("/")) {
    return `${API_ORIGIN}${file}`;
  }

  return `${API_ORIGIN}/uploads/${file}`;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuHidden, setMenuHidden] = useState(false);
  const [logo, setLogo] = useState("");
  const [siteName, setSiteName] = useState("SURYA");
  const menuItems = usePublicMenu();
  const lastScrollY = useRef(0);

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await api.get("/settings");

        const data = response.data?.settings || response.data?.data || {};

        setLogo(data.logo || data.site_logo || "");
        setSiteName(data.site_name || "SURYA");
      } catch (error) {
        console.error("Failed to load header settings:", error);
      }
    }

    loadSettings();
    const handleLocalSettingsChange = () => loadSettings();
    const handleSettingsStorage = (event) => {
      if (event.key === "portfolioSettingsUpdated") loadSettings();
    };
    window.addEventListener("portfolio-settings-updated", handleLocalSettingsChange);
    window.addEventListener("storage", handleSettingsStorage);
    return () => {
      window.removeEventListener("portfolio-settings-updated", handleLocalSettingsChange);
      window.removeEventListener("storage", handleSettingsStorage);
    };
  }, []);

  useEffect(() => {
    let framePending = false;
    lastScrollY.current = window.scrollY;

    function handleScroll() {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const previousY = lastScrollY.current;
        if (currentY < 80) {
          setMenuHidden(false);
        } else if (currentY > 120 && currentY < previousY - 4 && !menuOpen) {
          setMenuHidden(true);
        } else if (currentY > previousY + 4) {
          setMenuHidden(false);
        }
        lastScrollY.current = currentY;
        framePending = false;
      });
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
    {menuHidden ? <div className="header-reveal-zone" aria-hidden="true" onMouseEnter={() => setMenuHidden(false)} /> : null}
    <motion.header
      className="portfolio-header"
      style={{ pointerEvents: menuHidden ? "none" : "auto" }}
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: menuHidden ? -110 : 0, opacity: 1 }}
      transition={{
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="portfolio-header-inner">

        {/* LOGO */}
        <Link
          to="/"
          className="portfolio-logo"
          onClick={closeMenu}
        >
          {logo ? (
            <img
              src={mediaUrl(logo)}
              alt={siteName}
              className="header-logo-image"
            />
          ) : (
            <>
              <span className="logo-main">
                {siteName}
              </span>

              <span className="logo-dot">
                .
              </span>
            </>
          )}
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="desktop-navigation">
          {menuItems.map((item) => (
            <SiteMenuLink key={item.id} item={item} className="navigation-link" activeClassName="active" />
          ))}
        </nav>

        {/* ADMIN */}
        <Link
          to="/admin/login"
          className="header-admin-button"
        >
          Admin
        </Link>

        {/* MOBILE MENU */}
        <button
          type="button"
          className={`menu-toggle ${
            menuOpen ? "open" : ""
          }`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {menuOpen
              ? <path d="M6 6l12 12M18 6L6 18" />
              : <path d="M3 6h18M3 12h18M3 18h18" />}
          </svg>
        </button>
      </div>

      {/* MOBILE NAVIGATION */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            className="mobile-navigation"
            initial={{
              opacity: 0,
              height: 0,
            }}
            animate={{
              opacity: 1,
              height: "auto",
            }}
            exit={{
              opacity: 0,
              height: 0,
            }}
          >
            {menuItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{
                  opacity: 0,
                  x: -30,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  delay: index * 0.05,
                }}
              >
                <SiteMenuLink
                  item={item}
                  onClick={closeMenu}
                  className="mobile-link"
                  activeClassName="active"
                >
                </SiteMenuLink>
              </motion.div>
            ))}

            <Link
              to="/admin/login"
              className="mobile-admin"
              onClick={closeMenu}
            >
              Admin Login
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
    </>
  );
}

export default Header;
