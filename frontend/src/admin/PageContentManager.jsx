import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { PAGE_CONTENT_PREVIEW_KEY } from "../pageContent";
import RichContentEditor from "./RichContentEditor";
import "./CollectionManager.css";
import "./PageContentManager.css";

const pageDefinitions = [
  { id: "home", label: "Home", sections: [["hero", "Hero / introduction"], ["intro", "About introduction"], ["projects", "Selected projects"], ["skills", "Skills"], ["journey", "Education and experience"], ["contact", "Contact callout"]] },
  { id: "about", label: "About", sections: [["hero", "Page heading"], ["profile", "Profile and biography"], ["social", "Social profiles"], ["cta", "Contact callout"]] },
  { id: "skills", label: "Skills", sections: [["hero", "Page heading"], ["content", "Skills list"]] },
  { id: "education", label: "Education", sections: [["hero", "Page heading"], ["content", "Education records"]] },
  { id: "experience", label: "Experience", sections: [["hero", "Page heading"], ["content", "Experience records"]] },
  { id: "projects", label: "Projects", sections: [["hero", "Page heading"], ["content", "Project list"]] },
  { id: "services", label: "Services", sections: [["hero", "Page heading"], ["content", "Service list"]] },
  { id: "contact", label: "Contact", sections: [["hero", "Page heading"], ["content", "Contact form"]] },
  { id: "library", label: "Library", sections: [["hero", "Page heading"], ["content", "Resource library"]] },
  { id: "gallery", label: "Gallery", sections: [["hero", "Page heading"], ["content", "Photo and video albums"]] },
];

const blankAppearance = {
  backgroundColor: "",
  textColor: "",
  fontFamily: "",
  fontSize: "",
  pageBorderColor: "",
  pageSize: "",
  pageOrientation: "portrait",
  pageMargins: "",
};
const blankPage = { eyebrow: "", title: "", intro: "", visibility: {}, appearance: blankAppearance, sections: [] };
const linkOptions = [
  ["", "Choose a page link…"],
  ["/", "Home"],
  ["/about", "About"],
  ["/skills", "Skills"],
  ["/education", "Education"],
  ["/experience", "Experience"],
  ["/projects", "Projects"],
  ["/services", "Services"],
  ["/contact", "Contact"],
  ["/library", "Library"],
  ["/gallery", "Gallery"],
];

function broadcastPageContentChange() {
  try {
    localStorage.setItem("portfolioSettingsUpdated", String(Date.now()));
  } catch (error) {
    console.warn("Could not notify other tabs that page content changed:", error);
  }
  window.dispatchEvent(new Event("portfolio-settings-updated"));
}

function normalizePage(page) {
  return {
    ...blankPage,
    ...page,
    visibility: page?.visibility || {},
    appearance: { ...blankAppearance, ...page?.appearance },
    sections: Array.isArray(page?.sections) ? page.sections : [],
  };
}

export default function PageContentManager() {
  const navigate = useNavigate();
  const [pageId, setPageId] = useState("home");
  const pageIdRef = useRef("home");
  const [pageDraft, setPageDraft] = useState(blankPage);
  const [savedPages, setSavedPages] = useState({});
  const [customPages, setCustomPages] = useState([]);
  const [homeTheme, setHomeTheme] = useState("editorial");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [uploadingSectionId, setUploadingSectionId] = useState("");

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    try {
      sessionStorage.removeItem(PAGE_CONTENT_PREVIEW_KEY);
    } catch (error) {
      console.warn("Could not clear the unsaved page preview:", error);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [contentResponse, siteResponse, settingsResponse] = await Promise.all([
        api.get("/page-content/admin"),
        api.get("/site-content/admin"),
        api.get("/settings"),
      ]);
      const pages = contentResponse.data.pages || {};
      setSavedPages(pages);
      setCustomPages(siteResponse.data.pages || []);
      setHomeTheme(settingsResponse.data?.settings?.home_theme || "editorial");
      setPageDraft(normalizePage(pages[pageIdRef.current]));
      setNotice({ type: "", text: "" });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not load editable page content." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!previewOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") closePreview();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closePreview, previewOpen]);

  function choosePage(nextPageId) {
    pageIdRef.current = nextPageId;
    setPageId(nextPageId);
    setPageDraft(normalizePage(savedPages[nextPageId]));
    setNotice({ type: "", text: "" });
  }

  function updateSection(sectionId, field, value) {
    setPageDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => section.id === sectionId ? { ...section, [field]: value } : section),
    }));
  }

  async function uploadSectionImage(sectionId, file) {
    const section = pageDraft.sections.find((item) => item.id === sectionId);
    if (!file || !section) return;
    if (section.body.length + file.name.length + 300 > 30000) {
      setNotice({ type: "error", text: "There is not enough room in this HTML section for another image. Remove some content first." });
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploadingSectionId(sectionId);
    setNotice({ type: "", text: "" });
    try {
      const response = await api.post("/page-content/upload-image", formData);
      setNotice({ type: "success", text: "Image uploaded. It has been added to the canvas; preview changes to check the page before saving." });
      return response.data.url;
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        throw new Error("Your admin session expired. Sign in again to upload images.");
      }
      setNotice({ type: "error", text: error.response?.data?.message || "The image could not be uploaded." });
      throw new Error(error.response?.data?.message || "The image could not be uploaded.");
    } finally {
      setUploadingSectionId("");
    }
  }

  function updateAppearance(field, value) {
    setPageDraft((page) => ({ ...page, appearance: { ...page.appearance, [field]: value } }));
  }

  function addSection() {
    if (pageDraft.sections.length >= 20) {
      setNotice({ type: "error", text: "A page can have up to 20 editable sections." });
      return;
    }
    setPageDraft((current) => ({
      ...current,
      sections: [...current.sections, {
        id: crypto.randomUUID(),
        eyebrow: "",
        title: "New section",
        body: "<p>Write your content here.</p>",
        href: "",
        linkLabel: "",
        visible: true,
      }],
    }));
  }

  async function openPreview() {
    setPreviewing(true);
    try {
      const response = await api.post("/page-content/preview", { pageId, page: pageDraft });
      sessionStorage.setItem(PAGE_CONTENT_PREVIEW_KEY, JSON.stringify({ pageId, page: response.data.page }));
      const path = pageId === "home" ? "/" : pageId.startsWith("custom:") ? `/pages/${pageId.slice("custom:".length)}` : `/${pageId}`;
      const url = new URL(path, window.location.origin);
      url.searchParams.set("pageContentPreview", "1");
      setPreviewUrl(`${url.pathname}${url.search}`);
      setPreviewOpen(true);
    } catch (error) {
      console.error("Could not prepare the unsaved page preview:", error);
      setNotice({ type: "error", text: error.response?.data?.message || "The page preview could not be opened." });
    } finally {
      setPreviewing(false);
    }
  }

  async function savePage(event) {
    event.preventDefault();
    const totalCharacters = pageDraft.eyebrow.length + pageDraft.title.length + pageDraft.intro.length +
      pageDraft.sections.reduce((total, section) => total + section.eyebrow.length + section.title.length + section.body.length + section.href.length + section.linkLabel.length, 0);
    if (totalCharacters > 120000) {
      setNotice({ type: "error", text: "Reduce the total page content to 120,000 characters or fewer before saving." });
      return;
    }
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const response = await api.put("/page-content", { pageId, page: pageDraft });
      const savedPage = response.data.page;
      setSavedPages((current) => ({ ...current, [pageId]: savedPage }));
      setPageDraft(normalizePage(savedPage));
      setNotice({ type: "success", text: "Page content saved and published. Its formatting remains on the canvas; choose Preview page to check the published layout." });
      broadcastPageContentChange();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not save page content." });
    } finally {
      setSaving(false);
    }
  }

  const selectedDefinition = pageDefinitions.find((page) => page.id === pageId);
  const isCustomPage = pageId.startsWith("custom:");
  const selectedCustomPage = customPages.find((page) => `custom:${page.slug}` === pageId);
  const pageLabel = selectedDefinition?.label || selectedCustomPage?.title || "Custom page";
  const visibilityOptions = (selectedDefinition?.sections || [["hero", "Page heading"], ["content", "Page content"]])
    .filter(([id]) => pageId !== "home" || !["intro", "journey"].includes(id) || homeTheme === "editorial");
  const availableLinks = [
    ...linkOptions,
    ...customPages.filter((page) => page.published).map((page) => [`/pages/${page.slug}`, `Custom page: ${page.title}`]),
  ];

  return <main className="collection-manager page-content-manager">
    <header className="collection-manager-header">
      <div><span>PORTFOLIO CONTENT</span><h1>Page Content</h1><p>Edit page headings, choose visible sections, and add linked content blocks.</p></div>
      <button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
    </header>
    {notice.text ? <p className={`collection-notice ${notice.type}`} role="status">{notice.text}</p> : null}
    {loading ? <p role="status">Loading page content…</p> : <div className="page-content-layout">
      <aside className="page-content-sidebar">
        <h2>Choose a page</h2>
        <label>Website page<select value={pageId} onChange={(event) => choosePage(event.target.value)}>
          {pageDefinitions.map((page) => <option key={page.id} value={page.id}>{page.label}</option>)}
          {customPages.length ? <optgroup label="Custom pages">{customPages.map((page) => <option key={page.id} value={`custom:${page.slug}`}>{page.title}{page.published ? "" : " (draft)"}</option>)}</optgroup> : null}
        </select></label>
        {isCustomPage ? <p>Custom page title and main HTML are edited in <button type="button" onClick={() => navigate("/admin/pages-menu")}>Pages & Menu</button>. This editor adds sections around that page content.</p> : <p>Structured records such as projects, skills, and profile details remain editable in their existing admin sections.</p>}
      </aside>

      <form className="page-content-form" onSubmit={savePage}>
        <div className="page-content-form-heading"><div><span>EDITING PAGE</span><h2>{pageLabel}</h2></div><div className="page-content-heading-actions"><button type="button" className="page-content-preview-button" onClick={openPreview} disabled={previewing}>{previewing ? "Preparing preview…" : "Preview page"}</button><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save page content"}</button></div></div>

        <section className="page-content-card">
          <h3>Page heading</h3>
          <p>Leave fields blank to keep the current heading and introduction.</p>
          <label>Small heading<input maxLength="100" value={pageDraft.eyebrow} onChange={(event) => setPageDraft((page) => ({ ...page, eyebrow: event.target.value }))} placeholder="Use the current heading" /></label>
          <label>Page title<input maxLength="160" value={pageDraft.title} onChange={(event) => setPageDraft((page) => ({ ...page, title: event.target.value }))} placeholder="Use the current title" /></label>
          <label>Introduction<textarea rows="3" maxLength="1200" value={pageDraft.intro} onChange={(event) => setPageDraft((page) => ({ ...page, intro: event.target.value }))} placeholder="Use the current introduction" /></label>
          {pageId === "home" ? <small>On Home, these fields override the hero label, title, and introduction across the available layouts. Profile details remain managed in Edit Profile.</small> : null}
        </section>

        <section className="page-content-card">
          <h3>Show or hide page sections</h3>
          <div className="page-content-visibility">
            {visibilityOptions.map(([id, label]) => <label className="page-content-toggle" key={id}>
              <input type="checkbox" checked={pageDraft.visibility[id] !== false} onChange={(event) => setPageDraft((page) => ({ ...page, visibility: { ...page.visibility, [id]: event.target.checked } }))} />
              <span>{label}</span>
            </label>)}
          </div>
          <small>Hidden sections stay in your admin and can be shown again at any time. Home options follow the selected homepage theme.</small>
        </section>

        <section className="page-content-card">
          <div className="page-content-section-heading"><div><h3>Page canvas appearance</h3><p>Set page-wide colors and typography here, or use the Design and Page Layout ribbon tabs in a content canvas. Content formatting is preserved in the saved page preview.</p></div><button type="button" className="page-content-reset-appearance" onClick={() => setPageDraft((page) => ({ ...page, appearance: { ...blankAppearance } }))}>Use theme defaults</button></div>
          <div className="page-content-appearance-grid">
            <label>Canvas background<input type="color" value={pageDraft.appearance.backgroundColor || "#ffffff"} onChange={(event) => updateAppearance("backgroundColor", event.target.value)} /><small>Applies behind the page and to editable content blocks.</small></label>
            <label>Default text color<input type="color" value={pageDraft.appearance.textColor || "#172033"} onChange={(event) => updateAppearance("textColor", event.target.value)} /><small>Applied to the page content area unless a block has its own formatting.</small></label>
            <label>Default font<select value={pageDraft.appearance.fontFamily} onChange={(event) => updateAppearance("fontFamily", event.target.value)}><option value="">Use the site theme</option><option value="system">System sans-serif</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label>
            <label>Default text size<select value={pageDraft.appearance.fontSize} onChange={(event) => updateAppearance("fontSize", event.target.value)}><option value="">Use the site theme</option><option value="14px">Small (14 px)</option><option value="16px">Medium (16 px)</option><option value="18px">Large (18 px)</option><option value="20px">Extra large (20 px)</option></select></label>
          </div>
        </section>

        <section className="page-content-card">
          <div className="page-content-section-heading"><div><h3>Editable content sections</h3><p>Write HTML and photos, then optionally link this block to another page.</p></div><button type="button" onClick={addSection} disabled={pageDraft.sections.length >= 20}>Add section</button></div>
          {pageDraft.sections.length ? pageDraft.sections.map((section, index) => <fieldset className="page-content-section-editor" key={section.id}>
            <legend>Section {index + 1}</legend>
            <label className="page-content-toggle"><input type="checkbox" checked={section.visible} onChange={(event) => updateSection(section.id, "visible", event.target.checked)} /><span>Show this section</span></label>
            <label>Small heading<input maxLength="100" value={section.eyebrow} onChange={(event) => updateSection(section.id, "eyebrow", event.target.value)} placeholder="Optional" /></label>
            <label>Section title<input maxLength="160" value={section.title} onChange={(event) => updateSection(section.id, "title", event.target.value)} /></label>
            <label>Content canvas</label>
            <RichContentEditor
              value={section.body}
              onChange={(value) => updateSection(section.id, "body", value)}
              onImageUpload={(file) => uploadSectionImage(section.id, file)}
              eyebrow={section.eyebrow}
              title={section.title}
              linkHref={section.href}
              linkLabel={section.linkLabel}
              appearance={pageDraft.appearance}
              onAppearanceChange={updateAppearance}
              alternate={index % 2 === 1}
              disabled={saving || Boolean(uploadingSectionId)}
            />
            <small className="page-content-editor-help">Format the text visually. Use HTML source if you need to edit the markup directly. Images are inserted at the current cursor position.</small>
            <label>Link this section to a page<select value={availableLinks.some(([href]) => href === section.href) ? section.href : ""} onChange={(event) => {
              const nextHref = event.target.value;
              updateSection(section.id, "href", nextHref);
              const label = availableLinks.find(([href]) => href === nextHref)?.[1]?.replace(/^Custom page: /, "");
              if (!section.linkLabel && nextHref) updateSection(section.id, "linkLabel", `Visit ${label || "page"}`);
            }}>{availableLinks.map(([href, label]) => <option key={href || "none"} value={href}>{label}</option>)}</select></label>
            <label>Link address<input maxLength="2048" value={section.href} onChange={(event) => updateSection(section.id, "href", event.target.value)} placeholder="/about or https://example.com" /></label>
            <label>Link text<input maxLength="80" value={section.linkLabel} onChange={(event) => updateSection(section.id, "linkLabel", event.target.value)} placeholder="Read more" /></label>
            <button type="button" className="page-content-remove" onClick={() => setPageDraft((page) => ({ ...page, sections: page.sections.filter((item) => item.id !== section.id) }))}>Remove section</button>
          </fieldset>) : <p className="collection-empty">No extra sections on this page yet.</p>}
        </section>

        <div className="page-content-save-bottom"><button type="button" className="page-content-preview-button" onClick={openPreview} disabled={previewing}>{previewing ? "Preparing preview…" : "Preview page"}</button><button type="submit" disabled={saving}>{saving ? "Saving…" : "Save page content"}</button></div>
      </form>
    </div>}
    {previewOpen ? <div className="page-content-preview-backdrop">
      <section className="page-content-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="page-content-preview-title">
        <header><div><span>PAGE PREVIEW</span><h2 id="page-content-preview-title">{pageLabel}</h2></div><button type="button" aria-label="Close preview" onClick={closePreview}>×</button></header>
        <iframe className="page-content-preview-frame" title={`${pageLabel} page preview`} src={previewUrl} />
      </section>
    </div> : null}
  </main>;
}
