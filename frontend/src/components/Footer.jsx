import { Link } from "react-router-dom";

function Footer() {
  const year = new Date().getFullYear();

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

          <Link to="/about">About</Link>
          <Link to="/skills">Skills</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/library">File Library</Link>
          <Link to="/services">Services</Link>
          <Link to="/contact">Contact</Link>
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