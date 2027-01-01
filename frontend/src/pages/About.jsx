import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import api, { API_ORIGIN } from "../api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./About.css";
import "../BrandTheme.css";

const mediaUrl = (file) => {
  if (!file) return "";

  if (file.startsWith("http")) {
    return file;
  }

  if (file.startsWith("/")) {
    return `${API_ORIGIN}${file}`;
  }

  return `${API_ORIGIN}/uploads/${file}`;
};

function About() {
  const pageContent = usePageContent("about");
  const [profile, setProfile] = useState(null);
  const [socialLinks, setSocialLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/portfolio");
      const data = response.data?.data || response.data || {};
      setProfile(data.profile || null);
      setSocialLinks(Array.isArray(data.socialLinks) ? data.socialLinks : []);
    } catch (err) {
      console.error("ABOUT PROFILE ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load profile information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  /* =========================================
     LOADING
  ========================================= */

  if (loading) {
    return (
      <div className="about-loading">
        <div className="about-loader"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  /* =========================================
     ERROR
  ========================================= */

  if (error) {
    return (
      <div className="about-error-page">
        <Header />

        <div className="about-error">
          <h2>Unable to load profile</h2>
          <p>{error}</p>

          <button onClick={loadProfile}>
            Try Again
          </button>
        </div>

        <Footer />
      </div>
    );
  }

  return (
    <div className="about-page" style={getPageAppearanceStyle(pageContent.appearance)}>

      <Header />

      {/* =====================================
          ABOUT HERO
      ===================================== */}

      {pageContent.visibility?.hero !== false ? <section className="about-hero">

        <div className="about-hero-background"></div>

        <div className="about-hero-overlay"></div>

        <div className="about-hero-content">

          <motion.span
            className="about-label"
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.7,
            }}
          >
            {pageContent.eyebrow || "ABOUT ME"}
          </motion.span>

          <motion.h1
            initial={{
              opacity: 0,
              y: 40,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.9,
              delay: 0.1,
            }}
          >
            {pageContent.title || profile?.name || "About Me"}
          </motion.h1>

          <motion.p
            initial={{
              opacity: 0,
              y: 30,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.8,
              delay: 0.25,
            }}
          >
            {pageContent.intro || profile?.subtitle ||
              profile?.title ||
              "Welcome to my personal portfolio."}
          </motion.p>

        </div>

      </section> : null}

      {/* =====================================
          MAIN ABOUT
      ===================================== */}

      {pageContent.visibility?.profile !== false ? <section className="about-main">

        <div className="about-container">

          {/* IMAGE */}

          <motion.div
            className="about-photo-column"
            initial={{
              opacity: 0,
              x: -70,
            }}
            whileInView={{
              opacity: 1,
              x: 0,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              duration: 0.8,
            }}
          >

            <div className="about-photo-card">

              {profile?.profile_image ? (
                <img
                  src={mediaUrl(
                    profile.profile_image
                  )}
                  alt={
                    profile?.name ||
                    "Profile"
                  }
                />
              ) : (
                <div className="about-avatar">
                  {profile?.name
                    ? profile.name
                        .charAt(0)
                        .toUpperCase()
                    : "S"}
                </div>
              )}

              <div className="photo-corner corner-one"></div>
              <div className="photo-corner corner-two"></div>

            </div>

          </motion.div>

          {/* CONTENT */}

          <motion.div
            className="about-info"
            initial={{
              opacity: 0,
              x: 70,
            }}
            whileInView={{
              opacity: 1,
              x: 0,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              duration: 0.8,
            }}
          >

            <span className="section-label">
              WHO I AM
            </span>

            <h2>
              {profile?.title ||
                "Professional & Developer"}
            </h2>

            {profile?.subtitle && (
              <h3>
                {profile.subtitle}
              </h3>
            )}

            <div className="about-divider"></div>

            <div className="about-bio">

              {profile?.bio ? (
                profile.bio
                  .split("\n")
                  .map((paragraph, index) => (
                    <p key={index}>
                      {paragraph}
                    </p>
                  ))
              ) : (
                <p>
                  Welcome to my portfolio.
                </p>
              )}

            </div>

            {/* CONTACT DETAILS */}

            <div className="about-details">

              {profile?.email && (
                <div className="about-detail">

                  <div className="detail-icon">
                    ✉
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>
                      {profile.email}
                    </strong>
                  </div>

                </div>
              )}

              {profile?.phone && (
                <div className="about-detail">

                  <div className="detail-icon">
                    ☎
                  </div>

                  <div>
                    <span>Phone</span>
                    <strong>
                      {profile.phone}
                    </strong>
                  </div>

                </div>
              )}

              {profile?.address && (
                <div className="about-detail">

                  <div className="detail-icon">
                    📍
                  </div>

                  <div>
                    <span>Address</span>
                    <strong>
                      {profile.address}
                    </strong>
                  </div>

                </div>
              )}

              {profile?.website && (
                <div className="about-detail">

                  <div className="detail-icon">
                    🌐
                  </div>

                  <div>
                    <span>Website</span>

                    <a
                      href={
                        profile.website
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      {profile.website}
                    </a>
                  </div>

                </div>
              )}

            </div>

            {/* BUTTONS */}

            <div className="about-buttons">

              <Link
                to="/contact"
                className="about-primary-button"
              >
                Contact Me
              </Link>

              <Link
                to="/projects"
                className="about-secondary-button"
              >
                View My Projects
              </Link>

            </div>

          </motion.div>

        </div>

      </section> : null}

      {/* =====================================
          SOCIAL LINKS
      ===================================== */}

      {(profile?.github ||
        profile?.linkedin ||
        profile?.facebook ||
        profile?.instagram ||
        socialLinks.length > 0) && pageContent.visibility?.social !== false && (

        <section className="social-section">

          <div className="about-container social-container">

            <div className="social-heading">

              <span className="section-label">
                CONNECT
              </span>

              <h2>
                Find Me <span>Online</span>
              </h2>

            </div>

            <div className="social-links">

              {profile.github && (
                <a
                  href={profile.github}
                  target="_blank"
                  rel="noreferrer"
                  className="social-card"
                >
                  <span>GH</span>
                  <div>
                    <strong>GitHub</strong>
                    <small>
                      View my projects
                    </small>
                  </div>
                </a>
              )}

              {profile.linkedin && (
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="social-card"
                >
                  <span>in</span>
                  <div>
                    <strong>LinkedIn</strong>
                    <small>
                      Professional profile
                    </small>
                  </div>
                </a>
              )}

              {profile.facebook && (
                <a
                  href={profile.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="social-card"
                >
                  <span>f</span>
                  <div>
                    <strong>Facebook</strong>
                    <small>
                      Connect with me
                    </small>
                  </div>
                </a>
              )}

              {profile.instagram && (
                <a
                  href={profile.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="social-card"
                >
                  <span>◎</span>
                  <div>
                    <strong>Instagram</strong>
                    <small>
                      Follow me
                    </small>
                  </div>
                </a>
              )}

              {socialLinks.map((social) => (
                <a
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  className="social-card"
                  key={social.id || `${social.platform}-${social.url}`}
                >
                  <span>{social.icon || (social.platform || "↗").slice(0, 2)}</span>
                  <div>
                    <strong>{social.platform || "Social profile"}</strong>
                    <small>Connect with me</small>
                  </div>
                </a>
              ))}

            </div>

          </div>

        </section>

      )}

      {/* =====================================
          CTA
      ===================================== */}

      {pageContent.visibility?.cta !== false ? <section className="about-cta">

        <div className="about-cta-content">

          <motion.span
            className="section-label"
            initial={{
              opacity: 0,
            }}
            whileInView={{
              opacity: 1,
            }}
            viewport={{
              once: true,
            }}
          >
            LET'S CONNECT
          </motion.span>

          <motion.h2
            initial={{
              opacity: 0,
              y: 30,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
            }}
          >
            Let's Create Something
            <span> Meaningful</span>
          </motion.h2>

          <p>
            Have a project, idea or opportunity?
            Let's talk.
          </p>

          <Link
            to="/contact"
            className="about-cta-button"
          >
            Get In Touch →
          </Link>

        </div>

      </section> : null}

      <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />

      <Footer />

    </div>
  );
}

export default About;
