import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import api, { API_ORIGIN } from "../api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import PageTransition from "../components/PageTransition";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./Home.css";
import "./CinematicHome.css";
import "./ShowcaseHome.css";
import "./AlternativeHomes.css";
import "../BrandTheme.css";

const emptySkills = [];

function mediaUrl(file) {
  if (!file) return "";
  if (/^https?:\/\//i.test(file)) return file;
  if (file.startsWith("/")) return `${API_ORIGIN}${file}`;
  return `${API_ORIGIN}/uploads/${file}`;
}

function SectionHeading({ eyebrow, title, description, link, linkLabel }) {
  return (
    <div className="home-section-heading">
      <div>
        <span className="home-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {link ? <Link className="home-text-link" to={link}>{linkLabel} <span aria-hidden="true">↗</span></Link> : null}
    </div>
  );
}

function isHomeSectionVisible(pageContent, section) {
  return pageContent.visibility?.[section] !== false;
}

function CinematicHome({ portfolio, heroVideo, heroSlides, pageContent }) {
  const profile = portfolio.profile || {};
  const projects = portfolio.projects || [];
  const skills = portfolio.skills || emptySkills;
  const name = profile.name || "Surya Dev Prasad Kurmi";
  const bio = (profile.bio || "").split(/\n\s*\n/)[0];
  const fallbackSlides = [
    { label: profile.title || "Computer Teacher & Software Developer", title: "Teaching through technology", description: bio || "Explore my teaching, projects, and work with technology." },
    { label: "Selected work", title: "Building useful digital experiences", description: projects.length ? `Browse ${projects.length} project${projects.length === 1 ? "" : "s"} from my portfolio.` : "Explore the ideas and tools I’m working on." },
    { label: profile.subtitle || "Technology · Education · Creativity", title: "Learning by making", description: "See the skills and practical work behind my portfolio." },
  ];
  const slides = heroSlides?.length ? heroSlides : fallbackSlides;
  const [currentSlide, setCurrentSlide] = useState(0);
  const slide = slides[currentSlide] || slides[0];

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = window.setInterval(() => setCurrentSlide((current) => (current + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  function changeSlide(direction) {
    setCurrentSlide((current) => (current + direction + slides.length) % slides.length);
  }

  return <div className="cinematic-home">
    <Header />
    <main style={getPageAppearanceStyle(pageContent.appearance)}>
      {isHomeSectionVisible(pageContent, "hero") ? <section className="cinematic-hero" aria-label="Portfolio introduction">
        <div className="cinematic-hero-media-frame" aria-hidden="true">
          {heroVideo ? <video className="cinematic-hero-video" src={mediaUrl(heroVideo)} autoPlay muted loop playsInline /> : null}
          <div className="cinematic-hero-overlay" />
        </div>
        <div className="cinematic-hero-inner">
          <motion.div className="cinematic-hero-copy" key={`slide-${currentSlide}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
            <span className="cinematic-hero-label"><i /> {pageContent.eyebrow || slide.label}</span>
            <h1>{name}</h1>
            <h2>{pageContent.title || slide.title}</h2>
            <p>{pageContent.intro || slide.description}</p>
            <div className="cinematic-hero-actions"><Link to="/projects" className="cinematic-theme-button primary">Explore projects <span>↗</span></Link><Link to="/contact" className="cinematic-theme-button">Contact me <span>↗</span></Link></div>
          </motion.div>
          <motion.div className="cinematic-portrait" initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .6 }}>
            <div className="cinematic-portrait-orbit orbit-one" />
            <div className="cinematic-portrait-orbit orbit-two" />
            {profile.profile_image ? <img src={mediaUrl(profile.profile_image)} alt={name} /> : <div className="cinematic-portrait-placeholder">{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</div>}
            <span className="cinematic-portrait-caption">{profile.subtitle || "Educator · Developer"}</span>
          </motion.div>
        </div>
        <div className="cinematic-slide-controls">
          <button type="button" aria-label="Previous introduction" onClick={() => changeSlide(-1)}>‹</button>
          <div>{slides.map((item, index) => <button type="button" key={item.title} className={index === currentSlide ? "active" : ""} aria-label={`Show slide ${index + 1}`} aria-current={index === currentSlide ? "true" : undefined} onClick={() => setCurrentSlide(index)} />)}</div>
          <button type="button" aria-label="Next introduction" onClick={() => changeSlide(1)}>›</button>
        </div>
      </section> : null}

      {isHomeSectionVisible(pageContent, "projects") ? <section className="cinematic-work-section" id="cinematic-work">
        <div className="cinematic-section-wrap"><div className="cinematic-section-heading"><span>SELECTED WORK</span><h2>Projects and experiments</h2><p>Work from the portfolio, with the details and links available for each project.</p><Link to="/projects">All projects ↗</Link></div>
          {projects.length ? <div className="cinematic-card-grid">{projects.slice(0, 3).map((project, index) => <motion.article className="cinematic-project-card" key={project.id || project.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .08 }}>
            <Link to="/projects" className="cinematic-project-art">{project.image ? <img src={mediaUrl(project.image)} alt="" loading="lazy" /> : <span>0{index + 1}</span>}{project.featured ? <b>Featured</b> : null}</Link>
            <div><small>{project.technologies || "Project"}</small><h3>{project.title}</h3><p>{project.description || "More details are available on the projects page."}</p>{project.live_url ? <a href={project.live_url} target="_blank" rel="noreferrer">Visit project ↗</a> : null}</div>
          </motion.article>)}</div> : <p className="cinematic-empty">Projects will appear here as you add them from the admin panel.</p>}
        </div>
      </section> : null}

      {isHomeSectionVisible(pageContent, "skills") ? <section className="cinematic-skills-section"><div className="cinematic-section-wrap"><div className="cinematic-section-heading"><span>CAPABILITIES</span><h2>Skills I work with</h2><p>Areas and tools currently listed in my portfolio.</p><Link to="/skills">Explore skills ↗</Link></div>
        {skills.length ? <div className="cinematic-skill-grid">{skills.slice(0, 6).map((skill) => { const level = Math.max(0, Math.min(100, Number(skill.level) || 0)); return <article key={skill.id || skill.name}><div><span>{skill.category || "General"}</span><strong>{skill.name}</strong></div><div className="cinematic-skill-meter"><span style={{ width: `${level}%` }} /></div><small>{level}%</small></article>; })}</div> : <p className="cinematic-empty">Skills will appear here as you add them.</p>}
      </div></section> : null}

      {isHomeSectionVisible(pageContent, "contact") ? <section className="cinematic-contact-band"><span>HAVE AN IDEA OR QUESTION?</span><h2>Let’s start a conversation.</h2><p>Reach out about a project, an opportunity, or a shared interest in technology.</p><Link to="/contact">Get in touch <span>↗</span></Link></section> : null}
      <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
    </main>
    <Footer />
  </div>;
}

function ShowcaseHome({ portfolio, heroVideo, pageContent }) {
  const profile = portfolio.profile || {};
  const projects = portfolio.projects || [];
  const skills = portfolio.skills || emptySkills;
  const name = profile.name || "Surya Dev Prasad Kurmi";
  const bio = (profile.bio || "I teach technology and build useful digital experiences.").split(/\n\s*\n/)[0];

  return <div className="showcase-home">
    <Header />
    <main style={getPageAppearanceStyle(pageContent.appearance)}>
      {isHomeSectionVisible(pageContent, "hero") ? <section className="showcase-hero">
        {heroVideo ? <video src={mediaUrl(heroVideo)} autoPlay muted loop playsInline aria-hidden="true" /> : null}
        <div className="showcase-hero-inner">
          <div className="showcase-hero-copy">
            <span className="showcase-overline">{pageContent.eyebrow || `Portfolio / ${profile.location || "Open to opportunities"}`}</span>
            <h1>{pageContent.title || name}<span>.</span></h1>
            <h2>{profile.title || "Educator, developer, and curious maker."}</h2>
            <p>{pageContent.intro || bio}</p>
            <div className="showcase-actions"><Link to="/projects">View selected work <span aria-hidden="true">↗</span></Link><Link to="/contact">Get in touch</Link></div>
          </div>
          <div className="showcase-hero-art">
            {profile.profile_image ? <img src={mediaUrl(profile.profile_image)} alt={name} /> : <div className="showcase-initials">{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</div>}
            <span className="showcase-art-caption">{profile.subtitle || "Learning · Making · Sharing"}</span>
          </div>
          <span className="showcase-hero-index">01 — PROFILE</span>
        </div>
      </section> : null}
      {isHomeSectionVisible(pageContent, "projects") ? <section className="showcase-work" id="showcase-work">
        <div className="showcase-wrap">
          <div className="showcase-section-title"><span>SELECTED PROJECTS</span><h2>Work that makes<br />ideas useful.</h2><Link to="/projects">See everything ↗</Link></div>
          {projects.length ? <div className="showcase-project-grid">{projects.slice(0, 4).map((project, index) => <article className="showcase-project" key={project.id || project.title}>
            <Link className="showcase-project-image" to="/projects" aria-label={`View ${project.title}`}>
              {project.image ? <img src={mediaUrl(project.image)} alt="" loading="lazy" /> : <span>0{index + 1}</span>}
              {project.featured ? <b>Featured</b> : null}
            </Link>
            <div className="showcase-project-copy"><small>{project.technologies || "Project"}</small><h3>{project.title}</h3><p>{project.description || "Explore the details and links for this project."}</p>{project.live_url ? <a href={project.live_url} target="_blank" rel="noreferrer">Open project ↗</a> : null}</div>
          </article>)}</div> : <p className="showcase-empty">Projects added in the admin panel will appear here.</p>}
        </div>
      </section> : null}
      {isHomeSectionVisible(pageContent, "skills") || isHomeSectionVisible(pageContent, "contact") ? <section className="showcase-bottom"><div className="showcase-wrap showcase-bottom-grid" style={{ gridTemplateColumns: `repeat(${Number(isHomeSectionVisible(pageContent, "skills")) + Number(isHomeSectionVisible(pageContent, "contact"))}, minmax(0, 1fr))` }}>
        {isHomeSectionVisible(pageContent, "skills") ? <div><span className="showcase-overline">A FEW THINGS I WORK WITH</span><div className="showcase-skill-list">{skills.slice(0, 8).map((skill) => <span key={skill.id || skill.name}>{skill.name}</span>)}</div></div> : null}
        {isHomeSectionVisible(pageContent, "contact") ? <div className="showcase-contact"><span className="showcase-overline">HAVE A PROJECT IN MIND?</span><h2>Let’s make something helpful.</h2><Link to="/contact">Start a conversation ↗</Link></div> : null}
      </div></section> : null}
      <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
    </main>
    <Footer />
  </div>;
}

function MinimalHome({ portfolio, pageContent }) {
  const profile = portfolio.profile || {};
  const projects = portfolio.projects || [];
  const skills = portfolio.skills || emptySkills;
  const name = profile.name || "Surya Dev Prasad Kurmi";
  const bio = (profile.bio || "I teach technology and build useful digital experiences.").split(/\n\s*\n/)[0];
  return <div className="minimal-home">
    <Header />
    <main style={getPageAppearanceStyle(pageContent.appearance)}>
      {isHomeSectionVisible(pageContent, "hero") ? <section className="minimal-intro"><div className="minimal-wrap minimal-intro-grid"><div><span className="minimal-label">{pageContent.eyebrow || `PORTFOLIO · ${profile.location || "2026"}`}</span><h1>{pageContent.title || <>Hello, I’m<br /><em>{name}.</em></>}</h1><h2>{profile.title || "Educator and software developer"}</h2><p>{pageContent.intro || bio}</p><div className="minimal-actions"><Link to="/projects">Explore selected work <span aria-hidden="true">↗</span></Link><Link to="/contact">Contact</Link></div></div>{profile.profile_image ? <img className="minimal-portrait" src={mediaUrl(profile.profile_image)} alt={name} /> : <div className="minimal-portrait minimal-initials">{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</div>}</div></section> : null}
      {isHomeSectionVisible(pageContent, "projects") ? <section className="minimal-projects"><div className="minimal-wrap"><div className="minimal-heading"><span>01 / SELECTED WORK</span><h2>Things I’ve made.</h2></div>{projects.length ? <div>{projects.slice(0, 5).map((project, index) => <Link className="minimal-project-row" to="/projects" key={project.id || project.title}><span className="minimal-project-number">0{index + 1}</span><span className="minimal-project-name"><strong>{project.title}</strong><small>{project.technologies || "Project"}</small></span><span className="minimal-project-description">{project.description || "View project details"}</span><span className="minimal-project-arrow" aria-hidden="true">↗</span></Link>)}</div> : <p className="minimal-muted">Projects will appear here when published.</p>}</div></section> : null}
      {isHomeSectionVisible(pageContent, "skills") || isHomeSectionVisible(pageContent, "contact") ? <section className="minimal-footer-section"><div className="minimal-wrap minimal-footer-grid" style={{ gridTemplateColumns: `repeat(${Number(isHomeSectionVisible(pageContent, "skills")) + Number(isHomeSectionVisible(pageContent, "contact"))}, minmax(0, 1fr))` }}>
        {isHomeSectionVisible(pageContent, "skills") ? <div><span className="minimal-label">02 / MY TOOLKIT</span><div className="minimal-tags">{skills.slice(0, 10).map((skill) => <span key={skill.id || skill.name}>{skill.name}</span>)}</div></div> : null}
        {isHomeSectionVisible(pageContent, "contact") ? <div><span className="minimal-label">03 / SAY HELLO</span><h2>Have a good one in mind?</h2><Link to="/contact">Let’s talk ↗</Link></div> : null}
      </div></section> : null}
      <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
    </main>
    <Footer />
  </div>;
}

function DeveloperHome({ portfolio, pageContent }) {
  const profile = portfolio.profile || {};
  const projects = portfolio.projects || [];
  const skills = portfolio.skills || [];
  const name = profile.name || "Surya Dev Prasad Kurmi";
  const bio = (profile.bio || "I teach technology and build practical software for people.").split(/\n\s*\n/)[0];
  return <div className="developer-home">
    <Header />
    <main style={getPageAppearanceStyle(pageContent.appearance)}>
      {isHomeSectionVisible(pageContent, "hero") ? <section className="developer-hero"><div className="developer-wrap"><span className="developer-prompt">surya@portfolio:~$ whoami</span><div className="developer-hero-grid"><div><span className="developer-status"><i /> {pageContent.eyebrow || "AVAILABLE FOR GOOD PROJECTS"}</span><h1>{pageContent.title || name}<span>_</span></h1><h2>{profile.title || "Educator / Developer / Maker"}</h2><p>{pageContent.intro || bio}</p><div className="developer-actions"><Link to="/projects">./view-projects <span>↗</span></Link><Link to="/contact">./contact</Link></div></div><div className="developer-code-card"><div className="developer-window"><i /><i /><i /><span>profile.js</span></div><pre><code><span>const</span> profile = {'{'}{`\n`}  name: <b>"{name}"</b>,{`\n`}  focus: <b>"{profile.title || "education + software"}"</b>,{`\n`}  status: <b>"always learning"</b>{`\n`}{'}'};</code></pre><div className="developer-code-caption">// building things that help</div></div></div><span className="developer-scroll">SCROLL TO EXPLORE ↓</span></div></section> : null}
      {isHomeSectionVisible(pageContent, "projects") ? <section className="developer-work"><div className="developer-wrap"><div className="developer-section-head"><span>01 — PROJECTS</span><Link to="/projects">All projects ↗</Link></div><h2>Selected builds</h2>{projects.length ? <div className="developer-project-grid">{projects.slice(0, 4).map((project, index) => <article className="developer-project" key={project.id || project.title}><div className="developer-project-visual">{project.image ? <img src={mediaUrl(project.image)} alt="" loading="lazy" /> : <span>0{index + 1}</span>}<small>{project.technologies || "PROJECT"}</small></div><div className="developer-project-info"><h3>{project.title}</h3><p>{project.description || "Project details and links."}</p>{project.live_url ? <a href={project.live_url} target="_blank" rel="noreferrer">open_live_url() ↗</a> : null}</div></article>)}</div> : <p className="developer-muted">New projects will be listed here.</p>}</div></section> : null}
      {isHomeSectionVisible(pageContent, "skills") ? <section className="developer-skills"><div className="developer-wrap developer-skills-grid"><div><span className="developer-section-label">02 — STACK</span><h2>Tools in my kit</h2></div><div className="developer-skill-list">{skills.slice(0, 12).map((skill) => <span key={skill.id || skill.name}><i>›</i> {skill.name}</span>)}</div></div></section> : null}
      {isHomeSectionVisible(pageContent, "contact") ? <section className="developer-contact"><div className="developer-wrap"><span className="developer-section-label">03 — NEXT</span><h2>Have a challenge<br />worth solving?</h2><Link to="/contact">let’s_build_it() ↗</Link></div></section> : null}
      <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
    </main>
    <Footer />
  </div>;
}

function Home() {
  const pageContent = usePageContent("home");
  const [portfolio, setPortfolio] = useState({});
  const [heroVideo, setHeroVideo] = useState("");
  const [heroSlides, setHeroSlides] = useState([]);
  const [theme, setTheme] = useState("editorial");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSkillGroup, setActiveSkillGroup] = useState("All");
  const [activeEditorialSlide, setActiveEditorialSlide] = useState(0);
  const profile = portfolio.profile || {};
  const projects = portfolio.projects || [];
  const skills = portfolio.skills || [];
  const experience = portfolio.experience || [];
  const education = portfolio.education || [];
  const socialLinks = portfolio.socialLinks || [];
  const name = profile.name || "Surya Dev Prasad Kurmi";
  const shortBio = (profile.bio || "").split(/\n\s*\n/)[0];
  const exploreHref = isHomeSectionVisible(pageContent, "projects") ? "#selected-work" : "/projects";
  const scrollHref = isHomeSectionVisible(pageContent, "intro") ? "#intro" : isHomeSectionVisible(pageContent, "projects") ? "#selected-work" : "";

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [portfolioResponse, settingsResponse] = await Promise.all([
          api.get("/portfolio"),
          api.get("/settings").catch(() => ({ data: {} })),
        ]);
        if (!active) return;
        const data = portfolioResponse.data?.data || portfolioResponse.data || {};
        setPortfolio(data);
        setHeroVideo(settingsResponse.data?.settings?.hero_video || "");
        const savedSlides = settingsResponse.data?.settings?.hero_slides;
        setHeroSlides(Array.isArray(savedSlides) ? savedSlides.filter((slide) => slide?.title) : []);
        const savedTheme = settingsResponse.data?.settings?.home_theme;
        setTheme(["editorial", "cinematic", "showcase", "minimal", "developer"].includes(savedTheme) ? savedTheme : "editorial");
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || "The portfolio content could not be loaded. Please try again shortly.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const editorialSlides = heroSlides.length ? heroSlides : [
    { label: profile.title || "Computer Teacher & Software Developer", title: profile.subtitle || "Teaching through technology", description: shortBio || "Explore my teaching, projects, and work with technology." },
    { label: "Selected work", title: "Building useful digital experiences", description: projects.length ? `Browse ${projects.length} project${projects.length === 1 ? "" : "s"} from my portfolio.` : "Explore the ideas and tools I’m working on." },
    { label: "What I value", title: "Learning by making", description: "See the skills and practical work behind my portfolio." },
  ];

  useEffect(() => {
    setActiveEditorialSlide((current) => current % editorialSlides.length);
  }, [editorialSlides.length]);

  useEffect(() => {
    if (theme !== "editorial" || editorialSlides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveEditorialSlide((current) => (current + 1) % editorialSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [theme, editorialSlides.length]);

  const activeSlide = editorialSlides[activeEditorialSlide] || editorialSlides[0];
  const skillGroups = useMemo(() => ["All", ...new Set(skills.map((skill) => skill.category || "Other"))], [skills]);
  const filteredSkills = activeSkillGroup === "All" ? skills : skills.filter((skill) => (skill.category || "Other") === activeSkillGroup);
  const featuredProjects = [...projects].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 3);
  const timeline = [
    ...experience.map((item) => ({ ...item, kind: "experience", date: [item.start_date, item.end_date].filter(Boolean).join(" — "), heading: item.position, place: item.company })),
    ...education.map((item) => ({ ...item, kind: "education", date: item.year, heading: item.degree, place: item.institution })),
  ].slice(0, 3);

  if (loading) return <div className="cinematic-loading" role="status"><div className="loading-ring" /><p>Loading portfolio…</p></div>;

  if (theme === "cinematic") return <PageTransition><CinematicHome portfolio={portfolio} heroVideo={heroVideo} heroSlides={heroSlides} pageContent={pageContent} /></PageTransition>;
  if (theme === "showcase") return <PageTransition><ShowcaseHome portfolio={portfolio} heroVideo={heroVideo} pageContent={pageContent} /></PageTransition>;
  if (theme === "minimal") return <PageTransition><MinimalHome portfolio={portfolio} pageContent={pageContent} /></PageTransition>;
  if (theme === "developer") return <PageTransition><DeveloperHome portfolio={portfolio} pageContent={pageContent} /></PageTransition>;

  return (
    <PageTransition>
      <div className="home-page">
        <Header />
        <main style={getPageAppearanceStyle(pageContent.appearance)}>
          {isHomeSectionVisible(pageContent, "hero") ? <section className="home-hero" aria-labelledby="home-title">
            {heroVideo ? <video className="home-hero-video" src={mediaUrl(heroVideo)} autoPlay muted loop playsInline aria-hidden="true" /> : null}
            <div className="home-hero-shade" aria-hidden="true" />
            <div className="home-hero-grid" aria-hidden="true" />

            <div className="home-hero-inner">
              <motion.div className="home-hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
                <span className="home-hero-kicker"><i /> {activeSlide.label || "Personal portfolio"}{profile.location ? ` · ${profile.location}` : ""}</span>
                <h1 id="home-title">Hello, I’m <span>{name}</span></h1>
                <h2>{pageContent.title || activeSlide.title}</h2>
                <p>{pageContent.intro || activeSlide.description}</p>
                <div className="home-hero-actions">
                  <a className="home-primary-button" href={exploreHref}>Explore my work <span aria-hidden="true">↓</span></a>
                  <Link className="home-secondary-button" to="/contact">Start a conversation <span aria-hidden="true">↗</span></Link>
                </div>
                <div className="home-hero-socials">
                  {socialLinks.slice(0, 3).map((social) => <a href={social.url} key={social.id || social.url} target="_blank" rel="noreferrer">{social.platform} <span aria-hidden="true">↗</span></a>)}
                  {profile.email ? <a href={`mailto:${profile.email}`}>Email <span aria-hidden="true">↗</span></a> : null}
                </div>
              </motion.div>

              <motion.div className="home-hero-visual" initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .75, delay: .12 }}>
                <div className="home-portrait-frame">
                  {profile.profile_image ? <img src={mediaUrl(profile.profile_image)} alt={name} /> : <div className="home-portrait-placeholder" aria-label={name}>{name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</div>}
                  <div className="portrait-frame-caption"><span>PROFILE / 01</span><span>{profile.subtitle || "Educator · Developer"}</span></div>
                </div>
                <div className="hero-fact-card hero-fact-top"><span>Selected work</span><strong>{projects.length.toString().padStart(2, "0")}</strong><small>projects</small></div>
                <div className="hero-fact-card hero-fact-bottom"><span>Things I work with</span><strong>{skills.length.toString().padStart(2, "0")}</strong><small>skills</small></div>
                <span className="hero-visual-index">01 / PORTFOLIO</span>
              </motion.div>
            </div>

            {editorialSlides.length > 1 ? <div className="home-slider-controls" aria-label="Homepage slides">
              <button type="button" aria-label="Previous slide" onClick={() => setActiveEditorialSlide((current) => (current - 1 + editorialSlides.length) % editorialSlides.length)}>‹</button>
              <div>{editorialSlides.map((item, index) => <button type="button" key={`${item.title}-${index}`} className={index === activeEditorialSlide ? "active" : ""} aria-label={`Show slide ${index + 1}`} aria-current={index === activeEditorialSlide ? "true" : undefined} onClick={() => setActiveEditorialSlide(index)} />)}</div>
              <button type="button" aria-label="Next slide" onClick={() => setActiveEditorialSlide((current) => (current + 1) % editorialSlides.length)}>›</button>
            </div> : null}

            {scrollHref ? <a className="home-scroll-cue" href={scrollHref}><span /> Scroll to explore</a> : null}
          </section> : null}

          {error ? <div className="portfolio-error" role="alert">{error}</div> : null}

          {isHomeSectionVisible(pageContent, "intro") ? <section className="home-intro-section" id="intro">
            <div className="home-content-width home-intro-grid">
              <span className="home-eyebrow">A little about me</span>
              <div>
                <h2>{profile.subtitle || "Teaching, technology, and thoughtful work."}</h2>
                <p>{shortBio || "My work brings together education and software. I enjoy helping people understand technology and turning practical ideas into clear, useful tools."}</p>
                <Link className="home-text-link" to="/about">Read my story <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          </section> : null}

          {isHomeSectionVisible(pageContent, "projects") ? <section className="home-work-section" id="selected-work">
            <div className="home-content-width">
              <SectionHeading eyebrow="Selected work" title="Projects with a purpose" description="A few things I’ve worked on. Open a project to see more details and links." link="/projects" linkLabel="Browse all projects" />
              {featuredProjects.length ? <div className="home-project-grid">
                {featuredProjects.map((project, index) => <motion.article className="home-project-card" key={project.id || project.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ delay: index * .08 }}>
                  <Link to="/projects" className="home-project-image" aria-label={`See ${project.title}`}>
                    {project.image ? <img src={mediaUrl(project.image)} alt="" loading="lazy" /> : <span className="project-art-placeholder">{String(index + 1).padStart(2, "0")}</span>}
                    {project.featured ? <span className="home-featured-label">Featured</span> : null}
                    <span className="home-project-arrow" aria-hidden="true">↗</span>
                  </Link>
                  <div className="home-project-details">
                    <span className="home-project-tech">{project.technologies || "Project"}</span>
                    <h3>{project.title}</h3>
                    <p>{project.description || "More information about this project is available on the projects page."}</p>
                    <div className="home-project-links">{project.live_url ? <a href={project.live_url} target="_blank" rel="noreferrer">Live project ↗</a> : null}{project.github_url ? <a href={project.github_url} target="_blank" rel="noreferrer">Source ↗</a> : null}</div>
                  </div>
                </motion.article>)}
              </div> : <div className="home-empty-state"><span>01</span><div><h3>Projects are on the way</h3><p>There aren’t any published projects yet. Check back soon or get in touch to talk about my work.</p></div><Link to="/contact">Get in touch ↗</Link></div>}
            </div>
          </section> : null}

          {isHomeSectionVisible(pageContent, "skills") ? <section className="home-skills-section">
            <div className="home-content-width">
              <SectionHeading eyebrow="Tools & strengths" title="What I bring to the work" description="Explore the skills and areas I’m developing and using." link="/skills" linkLabel="See all skills" />
              {skills.length ? <>
                <div className="home-skill-filters" role="group" aria-label="Filter skills by category">
                  {skillGroups.map((group) => <button type="button" key={group} className={activeSkillGroup === group ? "active" : ""} onClick={() => setActiveSkillGroup(group)}>{group}</button>)}
                </div>
                <div className="home-skill-list">
                  {filteredSkills.slice(0, 8).map((skill) => {
                    const level = Math.max(0, Math.min(100, Number(skill.level) || 0));
                    return <article className="home-skill-item" key={skill.id || skill.name}>
                      <div className="home-skill-label"><div><span>{skill.icon || "✳"}</span><h3>{skill.name}</h3></div><span>{skill.category || "General"}</span></div>
                      <div className="home-skill-track" role="meter" aria-label={`${skill.name} proficiency`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={level}><span style={{ width: `${level}%` }} /></div>
                    </article>;
                  })}
                </div>
              </> : <p className="home-simple-empty">Skills will show here as they’re added to the portfolio.</p>}
            </div>
          </section> : null}

          {timeline.length && isHomeSectionVisible(pageContent, "journey") ? <section className="home-journey-section">
            <div className="home-content-width">
              <SectionHeading eyebrow="The journey so far" title="Learning and doing" description="A snapshot of the experience and education behind my work." />
              <div className="home-journey-list">{timeline.map((item, index) => <motion.article className="home-journey-item" key={`${item.kind}-${item.id || item.heading}`} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: index * .07 }}><span className="journey-number">0{index + 1}</span><div><span className="journey-kind">{item.kind}</span><h3>{item.heading}</h3><p>{item.place}</p></div><time>{item.date}</time></motion.article>)}</div>
              <div className="home-journey-links"><Link to="/experience">Experience ↗</Link><Link to="/education">Education ↗</Link></div>
            </div>
          </section> : null}

          {isHomeSectionVisible(pageContent, "contact") ? <section className="home-contact-section">
            <div className="home-content-width home-contact-card">
              <span className="home-eyebrow">Have something in mind?</span>
              <h2>Let’s make the next useful thing.</h2>
              <p>Questions, opportunities, and thoughtful collaborations are welcome.</p>
              <div className="home-hero-actions"><Link className="home-primary-button" to="/contact">Contact me <span aria-hidden="true">↗</span></Link>{profile.email ? <a className="home-secondary-button" href={`mailto:${profile.email}`}>{profile.email}</a> : null}</div>
            </div>
          </section> : null}
          <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
        </main>
        <Footer />
      </div>
    </PageTransition>
  );
}

export default Home;
