import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import SiteMenuLink from "./SiteMenuLink";
import usePublicMenu from "../usePublicMenu";

function PortfolioNavbar() {
  const menuItems = usePublicMenu();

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
          {menuItems.map((item) => <SiteMenuLink key={item.id} item={item} activeClassName="active" />)}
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
