import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPublicSiteContent } from "../siteContent";
import { preparePageHtml } from "../pageContent";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./PortfolioPage.css";
import "./CustomPage.css";

export default function CustomPage() {
  const { slug } = useParams();
  const editablePage = usePageContent(`custom:${slug}`);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getPublicSiteContent()
      .then((content) => {
        if (!active) return;
        const foundPage = content.pages?.find((item) => item.slug === slug);
        setPage(foundPage || null);
      })
      .catch(() => {
        if (active) setError("This page could not be loaded. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    document.title = page ? `${editablePage.title || page.title} | Surya Dev Prasad Kurmi` : "Page | Surya Dev Prasad Kurmi";
    return () => { document.title = "Surya Dev Prasad Kurmi | Portfolio"; };
  }, [page, editablePage.title]);

  return <div className="portfolio-public-page custom-public-page" style={getPageAppearanceStyle(editablePage.appearance)}>
    <Header />
    {editablePage.visibility?.hero !== false ? <section className="public-page-hero">
      <div className="public-page-hero-grid" />
      <div className="public-page-hero-content"><span>{editablePage.eyebrow || "PORTFOLIO"}</span><h1>{editablePage.title || page?.title || (loading ? "Loading page" : "Page unavailable")}</h1>{editablePage.intro ? <p>{editablePage.intro}</p> : null}</div>
    </section> : null}
    <main className="public-page-content custom-page-content">
      {editablePage.visibility?.content === false ? null : loading ? <p role="status">Loading page…</p> : error ? <p role="alert">{error}</p> : page ? <article dangerouslySetInnerHTML={{ __html: preparePageHtml(page.body || " ") }} /> : <p role="status">This page does not exist or is unpublished.</p>}
      <EditableContentSections sections={editablePage.sections} appearance={editablePage.appearance} />
    </main>
    <Footer />
  </div>;
}
