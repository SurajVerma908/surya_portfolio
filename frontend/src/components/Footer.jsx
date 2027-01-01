import { Link } from "react-router-dom";
import SiteMenuLink from "./SiteMenuLink";
import usePublicMenu from "../usePublicMenu";

function Footer() {
  const year = new Date().getFullYear();
  const menuItems = usePublicMenu();

  return (
    <footer className="portfolio-footer">

      <div className="footer-container">

        {/* Brand */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            SURYA<span>.</span>
          </Link>

          <p>
            Computer Teacher, Developer and Technology Enthusiast.
          </p>
        </div>

        {/* Quick Links */}
        <div className="footer-column">
          <h3>Quick Links</h3>

          {menuItems.map((item) => <SiteMenuLink key={item.id} item={item} />)}
        </div>

        {/* Contact */}
        <div className="footer-column">
          <h3>Contact</h3>

          <p>Nepalgunj, Banke, Nepal</p>
          <p>Computer Teacher & Developer</p>
        </div>

      </div>

      {/* Bottom */}
      <div className="footer-bottom">
        <a className="footer-app-download" href="https://github.com/SurajVerma908/surya_portfolio/releases/download/android-latest/surya-portfolio.apk">Download Android app</a>
        <p>
          © {year} Surya Dev Prasad Kurmi. All Rights Reserved.
        </p>

        <Link to="/admin/login" className="footer-admin">
          Admin
        </Link>
      </div>

    </footer>
  );
}

export default Footer;