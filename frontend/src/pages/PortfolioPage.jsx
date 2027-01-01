import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import api, { API_ORIGIN } from "../api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./PortfolioPage.css";
import "../BrandTheme.css";

const pageContent = {
  skills: {
    eyebrow: "WHAT I DO",
    title: "Skills & Tools",
    intro: "A selection of the skills and tools I use to teach, build, and solve problems.",
    key: "skills",
  },
  education: {
    eyebrow: "MY BACKGROUND",
    title: "Education",
    intro: "The learning and training that shape my work.",
    key: "education",
  },
  experience: {
    eyebrow: "MY JOURNEY",
    title: "Experience",
    intro: "Teaching, building, and working with technology.",
    key: "experience",
  },
  projects: {
    eyebrow: "SELECTED WORK",
    title: "Projects",
    intro: "A few things I have designed, developed, and brought to life.",
    key: "projects",
  },
  services: {
    eyebrow: "HOW I CAN HELP",
    title: "Services",
    intro: "Ways I can help with education and digital projects.",
    key: "services",
  },
  contact: {
    eyebrow: "LET'S CONNECT",
    title: "Contact Me",
    intro: "Have a question or an idea? Send me a message.",
    key: "contact",
  },
};

const emptyEntries = [];

function mediaUrl(file) {
  if (!file) return "";
  if (/^https?:\/\//i.test(file)) return file;
  if (file.startsWith("/")) return `${API_ORIGIN}${file}`;
  return `${API_ORIGIN}/uploads/${file}`;
}

function EmptyState({ label }) {
  return (
    <div className="portfolio-empty-state">
      <span className="portfolio-empty-mark">+</span>
      <h2>{label} will appear here</h2>
      <p>There is no content in this section yet. Add it from the admin panel when you are ready.</p>
      <Link to="/admin/login" className="portfolio-outline-button">Open admin</Link>
    </div>
  );
}

function ProjectCard({ project, index }) {
  const technologies = Array.isArray(project.technologies)
    ? project.technologies
    : String(project.technologies || "").split(/[,|]/).map((item) => item.trim()).filter(Boolean);

  return (
    <motion.article
      className="public-project-card"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ delay: index * 0.06, duration: 0.45 }}
    >
      <div className="public-project-image">
        {project.image ? (
          <img src={mediaUrl(project.image)} alt={project.title || "Project preview"} loading="lazy" />
        ) : (
          <span aria-hidden="true">PROJECT</span>
        )}
        {project.featured ? <span className="project-featured-badge">Featured</span> : null}
      </div>
      <div className="public-project-copy">
        <div className="project-tech-list">
          {technologies.map((technology) => <span key={technology}>{technology}</span>)}
        </div>
        <h2>{project.title}</h2>
        <p>{project.description || "More details about this project are coming soon."}</p>
        <div className="public-project-actions">
          {project.live_url ? <a href={project.live_url} target="_blank" rel="noreferrer">Visit project ↗</a> : null}
          {project.github_url ? <a href={project.github_url} target="_blank" rel="noreferrer">Source code ↗</a> : null}
        </div>
      </div>
    </motion.article>
  );
}

function TimelineCard({ item, section }) {
  const title = section === "education" ? item.degree : item.position;
  const place = section === "education" ? item.institution : item.company;
  const date = section === "education"
    ? item.year
    : [item.start_date, item.end_date].filter(Boolean).join(" — ");

  return (
    <article className="portfolio-timeline-card">
      <span className="timeline-marker" aria-hidden="true" />
      <div className="timeline-card-heading">
        <div>
          <h2>{title || "Untitled"}</h2>
          <h3>{place || ""}</h3>
        </div>
        {date ? <span className="timeline-date">{date}</span> : null}
      </div>
      {item.description ? <p>{item.description}</p> : null}
    </article>
  );
}

function PortfolioPage({ section }) {
  const content = pageContent[section] || pageContent.projects;
  const editablePage = usePageContent(content.key);
  const [portfolio, setPortfolio] = useState({});
  const [loading, setLoading] = useState(section !== "contact");
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [formNotice, setFormNotice] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    api.get("/portfolio")
      .then((response) => {
        if (active) setPortfolio(response.data?.data || {});
      })
      .catch((error) => {
        if (active) setLoadError(error.response?.data?.message || "Portfolio data could not be loaded. Check that the backend is running.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const entries = portfolio[content.key] || emptyEntries;
  const groupedSkills = useMemo(() => entries.reduce((groups, skill) => {
    const group = skill.category || "General";
    (groups[group] ||= []).push(skill);
    return groups;
  }, {}), [entries]);

  async function submitMessage(event) {
    event.preventDefault();
    setSending(true);
    setFormNotice({ type: "", text: "" });
    try {
      const response = await api.post("/messages", form);
      setFormNotice({ type: "success", text: response.data?.message || "Your message has been sent." });
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (error) {
      setFormNotice({ type: "error", text: error.response?.data?.message || "Your message could not be sent. Please try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="portfolio-public-page" style={getPageAppearanceStyle(editablePage.appearance)}>
      <Header />
      <main>
        {editablePage.visibility?.hero !== false ? <section className="public-page-hero">
          <div className="public-page-hero-grid" aria-hidden="true" />
          <div className="public-page-hero-content">
            <span>{editablePage.eyebrow || content.eyebrow}</span>
            <h1>{editablePage.title || content.title}</h1>
            <p>{editablePage.intro || content.intro}</p>
          </div>
        </section> : null}

        {editablePage.visibility?.content !== false ? <section className="public-page-content">
          {section === "contact" ? (
            <div className="contact-page-grid">
              <div className="contact-page-intro">
                <span className="public-section-kicker">A GOOD PLACE TO START</span>
                <h2>Tell me a little about what you have in mind.</h2>
                <p>I’ll get back to you as soon as I can.</p>
                {portfolio.profile?.email ? <a className="contact-email-link" href={`mailto:${portfolio.profile.email}`}>{portfolio.profile.email}</a> : null}
                {portfolio.profile?.phone ? <a className="contact-email-link" href={`tel:${portfolio.profile.phone}`}>{portfolio.profile.phone}</a> : null}
              </div>
              <form className="contact-form" onSubmit={submitMessage}>
                <div className="contact-form-row">
                  <label>Name<input name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required autoComplete="name" /></label>
                  <label>Email<input name="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required autoComplete="email" /></label>
                </div>
                <div className="contact-form-row">
                  <label>Phone <span>(optional)</span><input name="phone" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} autoComplete="tel" /></label>
                  <label>Subject <span>(optional)</span><input name="subject" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></label>
                </div>
                <label>Message<textarea name="message" rows="6" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required /></label>
                {formNotice.text ? <p className={`contact-form-notice ${formNotice.type}`} role="status">{formNotice.text}</p> : null}
                <button className="portfolio-submit-button" type="submit" disabled={sending}>{sending ? "Sending…" : "Send message"}<span aria-hidden="true">↗</span></button>
              </form>
            </div>
          ) : loading ? (
            <div className="portfolio-loading" role="status">Loading {content.title.toLowerCase()}…</div>
          ) : loadError ? (
            <div className="portfolio-page-error" role="alert"><p>{loadError}</p><button onClick={() => window.location.reload()}>Try again</button></div>
          ) : entries.length === 0 ? (
            <EmptyState label={content.title} />
          ) : section === "skills" ? (
            <div className="skill-groups">
              {Object.entries(groupedSkills).map(([group, skills]) => (
                <section className="public-skill-group" key={group}>
                  <div className="public-skill-group-title"><span>{group}</span><small>{skills.length} {skills.length === 1 ? "skill" : "skills"}</small></div>
                  <div className="public-skill-grid">
                    {skills.map((skill) => {
                      const level = Math.max(0, Math.min(100, Number(skill.level) || 0));
                      return <article className="public-skill-card" key={skill.id || skill.name}>
                        <div className="public-skill-heading"><h2>{skill.name}</h2><span>{level}%</span></div>
                        <div className="public-skill-track"><span style={{ width: `${level}%` }} /></div>
                      </article>;
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : section === "projects" ? (
            <div className="public-project-grid">{entries.map((project, index) => <ProjectCard key={project.id || project.title} project={project} index={index} />)}</div>
          ) : section === "education" || section === "experience" ? (
            <div className="portfolio-timeline">{entries.map((item) => <TimelineCard key={item.id || item.degree || item.position} item={item} section={section} />)}</div>
          ) : (
            <div className="public-service-grid">{entries.map((service, index) => <motion.article className="public-service-card" key={service.id || service.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.06 }}><span className="service-number">{String(index + 1).padStart(2, "0")}</span><h2>{service.title}</h2><p>{service.description}</p></motion.article>)}</div>
          )}
        </section> : null}
        <EditableContentSections sections={editablePage.sections} appearance={editablePage.appearance} />
      </main>
      <Footer />
    </div>
  );
}

export default PortfolioPage;
