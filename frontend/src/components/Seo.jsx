import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import api from "../api";

const pageMeta = {
  "/": ["Surya Dev Prasad Kurmi | Portfolio", "Explore the teaching, software projects, skills, and experience of Surya Dev Prasad Kurmi."],
  "/about": ["About Surya Dev Prasad Kurmi", "Learn about Surya Dev Prasad Kurmi, a computer teacher and software developer."],
  "/skills": ["Skills | Surya Dev Prasad Kurmi", "Browse the teaching, technology, and software development skills of Surya Dev Prasad Kurmi."],
  "/education": ["Education | Surya Dev Prasad Kurmi", "Explore the education and learning background of Surya Dev Prasad Kurmi."],
  "/experience": ["Experience | Surya Dev Prasad Kurmi", "Explore the professional and teaching experience of Surya Dev Prasad Kurmi."],
  "/projects": ["Projects | Surya Dev Prasad Kurmi", "Browse software and creative projects by Surya Dev Prasad Kurmi."],
  "/services": ["Services | Surya Dev Prasad Kurmi", "Explore technology and development services from Surya Dev Prasad Kurmi."],
  "/contact": ["Contact | Surya Dev Prasad Kurmi", "Get in touch with Surya Dev Prasad Kurmi."],
  "/library": ["Resource Library | Surya Dev Prasad Kurmi", "Browse shared notes, files, and photos by class, subject, and material type."],
  "/gallery": ["Photo & Video Gallery | Surya Dev Prasad Kurmi", "Browse published photo albums and watch shared videos."],
  "/admin/login": ["Admin Login | Surya Dev Prasad Kurmi", "Sign in to manage the Surya Dev Prasad Kurmi portfolio."],
  "/admin/reset-password": ["Reset Admin Password | Surya Dev Prasad Kurmi", "Reset access to the Surya Dev Prasad Kurmi portfolio admin account."],
  "/admin/dashboard": ["Dashboard | Portfolio Admin", "Manage portfolio content and review site activity."],
  "/admin/profile": ["Profile | Portfolio Admin", "Manage portfolio profile information."],
  "/admin/projects": ["Projects | Portfolio Admin", "Manage portfolio projects."],
  "/admin/skills": ["Skills | Portfolio Admin", "Manage portfolio skills."],
  "/admin/education": ["Education | Portfolio Admin", "Manage portfolio education records."],
  "/admin/experience": ["Experience | Portfolio Admin", "Manage portfolio experience records."],
  "/admin/services": ["Services | Portfolio Admin", "Manage portfolio services."],
  "/admin/social-links": ["Social Links | Portfolio Admin", "Manage portfolio social links."],
  "/admin/messages": ["Messages | Portfolio Admin", "Review messages submitted through the portfolio."],
  "/admin/settings": ["Settings | Portfolio Admin", "Manage portfolio site settings."],
  "/admin/account": ["Account Settings | Portfolio Admin", "Manage the portfolio administrator account."],
  "/admin/library": ["File Library | Portfolio Admin", "Manage files published in the portfolio resource library."],
  "/admin/gallery": ["Photo & Video Gallery | Portfolio Admin", "Create albums and manage published photos and videos."],
  "/admin/pages-menu": ["Pages & Menu | Portfolio Admin", "Create public pages and manage the website navigation."],
  "/admin/page-content": ["Page Content | Portfolio Admin", "Edit page headings, content sections, and homepage visibility."],
};

const editablePageIds = {
  "/": "home",
  "/about": "about",
  "/skills": "skills",
  "/education": "education",
  "/experience": "experience",
  "/projects": "projects",
  "/services": "services",
  "/contact": "contact",
  "/library": "library",
  "/gallery": "gallery",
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
    const pagePath = pathname.replace(/\/+$/, "").toLowerCase() || "/";
    let active = true;
    const setPageMeta = (title, description) => {
      if (!active) return;
      document.title = title;
      setMeta('meta[name="description"]', description);
      setMeta('meta[property="og:title"]', title);
      setMeta('meta[property="og:description"]', description);
      setMeta('meta[name="twitter:title"]', title);
      setMeta('meta[name="twitter:description"]', description);
    };
    const applyMeta = async () => {
      if (pageMeta[pagePath]) {
        const [defaultTitle, defaultDescription] = pageMeta[pagePath];
        const pageId = editablePageIds[pagePath];
        if (!pageId) {
          setPageMeta(defaultTitle, defaultDescription);
          return;
        }
        try {
          const response = await api.get("/page-content");
          const content = response.data.pages?.[pageId] || {};
          setPageMeta(
            content.title ? `${content.title} | Surya Dev Prasad Kurmi` : defaultTitle,
            content.intro || defaultDescription
          );
        } catch (error) {
          console.error("Could not load editable page metadata:", error);
          setPageMeta(defaultTitle, defaultDescription);
        }
        return;
      }
      const customPage = pagePath.match(/^\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
      if (customPage) {
        try {
          const response = await api.get("/site-content");
          const page = response.data.pages?.find((item) => item.slug === customPage[1]);
          if (page) {
            let content = {};
            try {
              const contentResponse = await api.get("/page-content");
              content = contentResponse.data.pages?.[`custom:${customPage[1]}`] || {};
            } catch (error) {
              console.error("Could not load editable custom page metadata:", error);
            }
            const title = content.title || page.title;
            setPageMeta(`${title} | Surya Dev Prasad Kurmi`, content.intro || page.body.slice(0, 160) || title);
            return;
          }
        } catch (error) {
          console.error("Could not load custom page metadata:", error);
        }
      }
      setPageMeta("Page not found | Surya Dev Prasad Kurmi", "The requested portfolio page could not be found.");
    };
    applyMeta();
    const handlePageContentChange = () => applyMeta();
    window.addEventListener("portfolio-settings-updated", handlePageContentChange);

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
      window.gtag?.("event", "page_view", { page_location: window.location.href, page_path: pathname });
    }
    return () => {
      active = false;
      window.removeEventListener("portfolio-settings-updated", handlePageContentChange);
    };
  }, [pathname]);

  useEffect(() => {
    const verification = import.meta.env.VITE_GSC_VERIFICATION;
    if (verification) setMeta('meta[name="google-site-verification"]', verification);
  }, []);

  return null;
}
