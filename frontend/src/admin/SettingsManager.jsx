import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_ORIGIN } from "../api";
import "./CollectionManager.css";

const defaultSlides = [
  { label: "Welcome", title: "Teaching through technology", description: "Explore my teaching, projects, and work with technology." },
  { label: "Selected work", title: "Building useful digital experiences", description: "Browse the projects and ideas behind my work." },
  { label: "What I value", title: "Learning by making", description: "See the skills and practical work behind my portfolio." },
];

function broadcastSettingsChange() {
  try {
    localStorage.setItem("portfolioSettingsUpdated", String(Date.now()));
  } catch {
    // The local event still updates headers in this tab if storage is unavailable.
  }
  window.dispatchEvent(new Event("portfolio-settings-updated"));
}

export default function SettingsManager() {
  const navigate = useNavigate();
  const [siteName, setSiteName] = useState("");
  const [homeTheme, setHomeTheme] = useState("editorial");
  const [heroSlides, setHeroSlides] = useState(defaultSlides);
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [seoCheck, setSeoCheck] = useState(null);

  const load = useCallback(async () => {
    try {
      const response = await api.get("/settings");
      const data = response.data?.settings || {};
      setSettings(data);
      setSiteName(data.site_name || "SURYA");
      setHomeTheme(["editorial", "cinematic", "showcase", "minimal", "developer"].includes(data.home_theme) ? data.home_theme : "editorial");
      setHeroSlides(Array.isArray(data.hero_slides) && data.hero_slides.length ? data.hero_slides : defaultSlides);
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not load settings." });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function saveName(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.put("/settings", { site_name: siteName, home_theme: homeTheme, hero_slides: heroSlides });
      broadcastSettingsChange();
      const themeName = { editorial: "Editorial", cinematic: "Cinematic", showcase: "Studio", minimal: "Minimal", developer: "Developer" }[homeTheme];
      setNotice({ type: "success", text: `${themeName} homepage layout saved. Open the homepage to preview it.` });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not save settings." });
    } finally {
      setSaving(false);
    }
  }

  async function selectTheme(nextTheme) {
    if (nextTheme === homeTheme || saving) return;
    const previousTheme = homeTheme;
    setHomeTheme(nextTheme);
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await api.put("/settings", { home_theme: nextTheme });
      broadcastSettingsChange();
      const themeName = { editorial: "Editorial", cinematic: "Cinematic", showcase: "Studio", minimal: "Minimal", developer: "Developer" }[nextTheme];
      setNotice({ type: "success", text: `${themeName} homepage theme saved. Refresh the homepage to preview it.` });
    } catch (error) {
      setHomeTheme(previousTheme);
      setNotice({ type: "error", text: error.response?.data?.message || "Could not save the homepage theme." });
    } finally {
      setSaving(false);
    }
  }

  function updateSlide(index, field, value) {
    setHeroSlides((current) => current.map((slide, slideIndex) => slideIndex === index ? { ...slide, [field]: value } : slide));
  }

  async function saveSlides(nextSlides, previousSlides) {
    setHeroSlides(nextSlides);
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await api.put("/settings", { hero_slides: nextSlides });
      broadcastSettingsChange();
      setNotice({ type: "success", text: "Homepage slides saved." });
    } catch (error) {
      setHeroSlides(previousSlides);
      setNotice({ type: "error", text: error.response?.data?.message || "Could not save homepage slides." });
    } finally {
      setSaving(false);
    }
  }

  function addSlide() {
    if (heroSlides.length >= 10 || saving) return;
    const nextSlides = [...heroSlides, { label: "New slide", title: "New slide title", description: "Add a short description." }];
    saveSlides(nextSlides, heroSlides);
  }

  function removeSlide(index) {
    if (heroSlides.length <= 1 || saving) return;
    const nextSlides = heroSlides.filter((_, slideIndex) => slideIndex !== index);
    saveSlides(nextSlides, heroSlides);
  }

  async function upload(kind, file) {
    if (!file) return;
    const body = new FormData();
    body.append(kind === "logo" ? "logo" : "video", file);
    setSaving(true);
    try {
      await api.post(`/settings/${kind}`, body);
      broadcastSettingsChange();
      setNotice({ type: "success", text: `${kind === "logo" ? "Logo" : "Hero video"} uploaded.` });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || `Could not upload ${kind}.` });
    } finally {
      setSaving(false);
    }
  }

  function fileUrl(value) {
    if (!value) return "";
    return /^https?:\/\//i.test(value) ? value : `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
  }

  async function checkSeoSetup() {
    setSeoCheck({ busy: true, results: [] });
    const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/$/, "");
    const results = [];
    let parsedSiteUrl;
    try {
      parsedSiteUrl = new URL(siteUrl);
      results.push({ label: "Public site URL", ok: parsedSiteUrl.protocol === "https:", detail: parsedSiteUrl.protocol === "https:" ? parsedSiteUrl.origin : "Use the https:// public site URL." });
    } catch {
      results.push({ label: "Public site URL", ok: false, detail: "Set VITE_SITE_URL to the public https:// address and rebuild." });
    }

    if (parsedSiteUrl && parsedSiteUrl.protocol === "https:") {
      try {
        const response = await fetch(`${parsedSiteUrl.origin}/sitemap.xml`, { cache: "no-store" });
        const xml = await response.text();
        const valid = response.ok && xml.includes("<urlset") && xml.includes("<loc>");
        results.push({ label: "Sitemap", ok: valid, detail: valid ? "sitemap.xml is reachable and has URLs." : `Sitemap check returned HTTP ${response.status} or no URL entries.` });
      } catch {
        results.push({ label: "Sitemap", ok: false, detail: "Could not reach sitemap.xml at the public site URL." });
      }
    } else {
      results.push({ label: "Sitemap", ok: false, detail: "Cannot check until the public site URL is configured." });
    }

    const verification = import.meta.env.VITE_GSC_VERIFICATION;
    results.push({ label: "Search Console", ok: Boolean(verification && document.querySelector('meta[name="google-site-verification"]')?.content === verification), detail: verification ? "Verification tag is present in this page." : "Set VITE_GSC_VERIFICATION, rebuild, then verify the site in Search Console." });

    const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
    const analyticsConfigured = Boolean(measurementId && /^G-[A-Z0-9]+$/.test(measurementId));
    results.push({ label: "Google Analytics", ok: analyticsConfigured && Boolean(window.gtag), detail: analyticsConfigured ? (window.gtag ? "GA4 is initialized in this page." : "GA4 is configured but its script has not initialized yet.") : "Set a GA4 VITE_GA_MEASUREMENT_ID (G-...) and rebuild." });
    setSeoCheck({ busy: false, results });
  }

  return <main className="collection-manager">
    <header className="collection-manager-header"><div><span>PORTFOLIO CONTENT</span><h1>Settings</h1><p>Update your site brand and homepage media.</p></div><button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button></header>
    {notice.text ? <p className={`collection-notice ${notice.type}`} role="status">{notice.text}</p> : null}
    <div className="settings-manager-grid">
      <form className="collection-editor" onSubmit={saveName}>
        <h2>Site identity and homepage theme</h2>
        <label>Site name<input value={siteName} onChange={(event) => setSiteName(event.target.value)} maxLength="80" required /></label>
        <fieldset className="theme-picker">
          <legend>Choose your homepage layout</legend>
          <div className="theme-picker-options">
            <label className={`theme-choice ${homeTheme === "editorial" ? "selected" : ""}`}>
              <input type="radio" name="home-theme" value="editorial" checked={homeTheme === "editorial"} disabled={saving} onChange={() => selectTheme("editorial")} />
              <span className="theme-preview theme-preview-editorial"><i /><i /><i /></span>
              <strong>Editorial</strong>
              <small>Light, calm layout with profile, projects, skills, and timeline.</small>
            </label>
            <label className={`theme-choice ${homeTheme === "cinematic" ? "selected" : ""}`}>
              <input type="radio" name="home-theme" value="cinematic" checked={homeTheme === "cinematic"} disabled={saving} onChange={() => selectTheme("cinematic")} />
              <span className="theme-preview theme-preview-cinematic"><i /><i /><i /></span>
              <strong>Cinematic</strong>
              <small>Dark, animated layout with a hero carousel, projects, and skills.</small>
            </label>
            <label className={`theme-choice ${homeTheme === "showcase" ? "selected" : ""}`}>
              <input type="radio" name="home-theme" value="showcase" checked={homeTheme === "showcase"} disabled={saving} onChange={() => selectTheme("showcase")} />
              <span className="theme-preview theme-preview-showcase"><i /><i /><i /></span>
              <strong>Studio</strong>
              <small>Warm, light portfolio with a large profile introduction and project gallery.</small>
            </label>
            <label className={`theme-choice ${homeTheme === "minimal" ? "selected" : ""}`}>
              <input type="radio" name="home-theme" value="minimal" checked={homeTheme === "minimal"} disabled={saving} onChange={() => selectTheme("minimal")} />
              <span className="theme-preview theme-preview-minimal"><i /><i /><i /></span>
              <strong>Minimal</strong>
              <small>Clean, quiet layout with a numbered project list and simple typography.</small>
            </label>
            <label className={`theme-choice ${homeTheme === "developer" ? "selected" : ""}`}>
              <input type="radio" name="home-theme" value="developer" checked={homeTheme === "developer"} disabled={saving} onChange={() => selectTheme("developer")} />
              <span className="theme-preview theme-preview-developer"><i /><i /><i /></span>
              <strong>Developer</strong>
              <small>Code inspired dark layout with a profile panel, builds, and toolkit.</small>
            </label>
          </div>
        </fieldset>
        <section className="hero-slides-editor" aria-labelledby="hero-slides-heading">
          <div className="hero-slides-heading">
            <div><h2 id="hero-slides-heading">Homepage slides</h2><p>Edit the rotating introduction shown in the Cinematic layout.</p></div>
            <button type="button" onClick={addSlide} disabled={saving || heroSlides.length >= 10}>Add slide</button>
          </div>
          {heroSlides.map((slide, index) => <fieldset className="hero-slide-editor" key={`hero-slide-${index}`}>
            <legend>Slide {index + 1}</legend>
            <label>Small label<input value={slide.label || ""} maxLength="100" onChange={(event) => updateSlide(index, "label", event.target.value)} /></label>
            <label>Title<input value={slide.title || ""} maxLength="160" required onChange={(event) => updateSlide(index, "title", event.target.value)} /></label>
            <label>Description<textarea value={slide.description || ""} maxLength="600" rows="3" onChange={(event) => updateSlide(index, "description", event.target.value)} /></label>
            <button type="button" className="hero-slide-remove" onClick={() => removeSlide(index)} disabled={saving || heroSlides.length <= 1}>Remove slide</button>
          </fieldset>)}
          <small>Save site settings to publish slide changes. Add up to 10 slides.</small>
        </section>
        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save site settings"}</button>
        <a className="settings-preview-link" href="/" target="_blank" rel="noreferrer">Open homepage preview ↗</a>
      </form>
      <section className="collection-editor"><h2>Logo</h2>{settings.logo ? <img className="settings-logo-preview" src={fileUrl(settings.logo)} alt="Current site logo" /> : <p className="collection-empty">No logo uploaded.</p>}<label>Upload logo<input type="file" accept="image/*" disabled={saving} onChange={(event) => upload("logo", event.target.files?.[0])} /></label><small>PNG, JPG, or SVG image up to 5 MB.</small></section>
      <section className="collection-editor"><h2>Homepage video</h2>{settings.hero_video ? <video className="settings-video-preview" src={fileUrl(settings.hero_video)} controls /> : <p className="collection-empty">No homepage video uploaded.</p>}<label>Upload video<input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={saving} onChange={(event) => upload("video", event.target.files?.[0])} /></label><small>MP4, WebM, or MOV up to 200 MB.</small></section>
      <section className="collection-editor" aria-labelledby="seo-setup-heading"><h2 id="seo-setup-heading">Search and analytics setup</h2><p>Check the public sitemap, Search Console verification tag, and GA4 setup for this build.</p><button type="button" onClick={checkSeoSetup} disabled={seoCheck?.busy}>{seoCheck?.busy ? "Checking…" : "Test SEO and analytics setup"}</button>{seoCheck?.results?.length ? <ul className="seo-check-results">{seoCheck.results.map((result) => <li key={result.label} role="status"><strong>{result.ok ? "Ready" : "Needs setup"} · {result.label}</strong><span>{result.detail}</span></li>)}</ul> : null}<small>Configure VITE_SITE_URL, VITE_GSC_VERIFICATION, and VITE_GA_MEASUREMENT_ID in the frontend environment, then rebuild and deploy.</small></section>
    </div>
  </main>;
}
