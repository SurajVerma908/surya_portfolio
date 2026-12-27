import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";

function PortfolioNavbar() {
  const links = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Skills", path: "/skills" },
    { name: "Education", path: "/education" },
    { name: "Experience", path: "/experience" },
    { name: "Projects", path: "/projects" },
    { name: "Services", path: "/services" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <motion.header
      className="cinematic-navbar"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7 }}
    >
      <div className="portfolio-container navbar-inner">

        <NavLink to="/" className="cinematic-logo">
          SURYA<span>.</span>
        </NavLink>

        <nav>
          {links.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                isActive ? "active" : ""
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/admin/login"
          className="cinematic-admin"
        >
          Admin
        </NavLink>

      </div>
    </motion.header>
  );
}

export default PortfolioNavbar;
