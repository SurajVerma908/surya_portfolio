import { useEffect, useState } from "react";
import { getPageContentPreview, getPublicPageContent } from "./pageContent";

export default function usePageContent(pageId) {
  const [page, setPage] = useState({});

  useEffect(() => {
    if (getPageContentPreview(pageId)) return undefined;

    let active = true;
    async function load() {
      try {
        const pages = await getPublicPageContent();
        if (active) setPage(pages[pageId] || {});
      } catch (error) {
        console.error(`Could not load editable content for ${pageId}:`, error);
        if (active) setPage({});
      }
    }

    load();
    window.addEventListener("portfolio-settings-updated", load);
    return () => {
      active = false;
      window.removeEventListener("portfolio-settings-updated", load);
    };
  }, [pageId]);

  return getPageContentPreview(pageId) || page;
}
