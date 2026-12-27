import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const pageMeta = {
  "/": ["Surya Dev Prasad Kurmi | Portfolio", "Explore the teaching, software projects, skills, and experience of Surya Dev Prasad Kurmi."],
  "/about": ["About Surya Dev Prasad Kurmi", "Learn about Surya Dev Prasad Kurmi, a computer teacher and software developer."],
  "/skills": ["Skills | Surya Dev Prasad Kurmi", "Browse the teaching, technology, and software development skills of Surya Dev Prasad Kurmi."],
  "/education": ["Education | Surya Dev Prasad Kurmi", "Explore the education and learning background of Surya Dev Prasad Kurmi."],
  "/experience": ["Experience | Surya Dev Prasad Kurmi", "Explore the professional and teaching experience of Surya Dev Prasad Kurmi."],
  "/projects": ["Projects | Surya Dev Prasad Kurmi", "Browse software and creative projects by Surya Dev Prasad Kurmi."],
  "/services": ["Services | Surya Dev Prasad Kurmi", "Explore technology and development services from Surya Dev Prasad Kurmi."],
  "/contact": ["Contact | Surya Dev Prasad Kurmi", "Get in touch with Surya Dev Prasad Kurmi."],
};

function setMeta(selector, content) {
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement("meta");
    if (selector.startsWith('meta[property=')) tag.setAttribute("property", selector.match(/"([^"]+)"/)[1]);
    else tag.setAttribute("name", selector.match(/"([^"]+)"/)[1]);
    document.head.appendChild(tag);
  }
  tag.content = content;
}

export default function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const [title, description] = pageMeta[pathname] || ["Page not found | Surya Dev Prasad Kurmi", "The requested portfolio page could not be found."];
    document.title = title;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);

    const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/$/, "");
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (siteUrl) {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = `${siteUrl}${pathname}`;
    } else {
      canonical?.remove();
    }

    const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
    if (measurementId && /^G-[A-Z0-9]+$/.test(measurementId)) {
      if (!document.getElementById("google-analytics-script")) {
        const script = document.createElement("script");
        script.id = "google-analytics-script";
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
        document.head.appendChild(script);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function gtag() { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", measurementId, { send_page_view: false });
      }
      window.gtag?.("event", "page_view", { page_title: title, page_location: window.location.href, page_path: pathname });
    }
  }, [pathname]);

  useEffect(() => {
    const verification = import.meta.env.VITE_GSC_VERIFICATION;
    if (verification) setMeta('meta[name="google-site-verification"]', verification);
  }, []);

  return null;
}
