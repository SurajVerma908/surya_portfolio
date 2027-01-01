import api, { API_ORIGIN } from "./api";

export const PAGE_CONTENT_PREVIEW_KEY = "portfolioPageContentPreview";

export function getPageAppearanceStyle(appearance = {}) {
  const style = {};
  if (/^#[0-9a-f]{6}$/i.test(appearance.backgroundColor || "")) style.backgroundColor = appearance.backgroundColor;
  if (/^#[0-9a-f]{6}$/i.test(appearance.textColor || "")) style.color = appearance.textColor;
  if (/^#[0-9a-f]{6}$/i.test(appearance.pageBorderColor || "")) style["--editable-page-border-color"] = appearance.pageBorderColor;
  if (appearance.fontFamily === "serif") style.fontFamily = "Georgia, 'Times New Roman', serif";
  if (appearance.fontFamily === "mono") style.fontFamily = "'Courier New', monospace";
  if (appearance.fontFamily === "system") style.fontFamily = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  if (["14px", "16px", "18px", "20px"].includes(appearance.fontSize)) style.fontSize = appearance.fontSize;
  const pageDimensions = {
    a4: [794, 1123],
    letter: [816, 1056],
    legal: [816, 1344],
  }[appearance.pageSize];
  let pageWidth = 0;
  let pageHeight = 0;
  if (pageDimensions) {
    const [portraitWidth, portraitHeight] = pageDimensions;
    const isLandscape = appearance.pageOrientation === "landscape";
    pageWidth = isLandscape ? portraitHeight : portraitWidth;
    pageHeight = isLandscape ? portraitWidth : portraitHeight;
    style["--editable-page-width"] = `${pageWidth}px`;
    style["--editable-page-ratio"] = `${pageWidth} / ${pageHeight}`;
    style["--editable-page-min-height"] = "0px";
  }
  const pageMargin = {
    narrow: 36,
    moderate: 54,
    normal: 72,
    wide: 108,
  }[appearance.pageMargins];
  if (pageMargin) {
    const marginValue = pageWidth ? `${(pageMargin / pageWidth * 100).toFixed(2)}%` : `${pageMargin}px`;
    style["--editable-page-margin-x"] = marginValue;
    style["--editable-page-margin-y"] = marginValue;
  }
  return style;
}

export async function getPublicPageContent() {
  const response = await api.get("/page-content");
  return response.data?.pages || {};
}

export function getPageContentPreview(pageId) {
  if (new URLSearchParams(window.location.search).get("pageContentPreview") !== "1") return null;
  try {
    const preview = JSON.parse(sessionStorage.getItem(PAGE_CONTENT_PREVIEW_KEY) || "null");
    return preview?.pageId === pageId && preview.page && typeof preview.page === "object"
      ? preview.page
      : null;
  } catch (error) {
    console.warn("Could not read the unsaved page preview:", error);
    return null;
  }
}

export function isExternalPageLink(href) {
  return /^https:\/\//i.test(href || "");
}

export function preparePageAssetUrl(url) {
  return url.startsWith("/uploads/") ? `${API_ORIGIN}${url}` : url;
}

export function storePageHtml(html) {
  return String(html || "").split(`${API_ORIGIN}/uploads/`).join("/uploads/");
}

export function preparePageHtml(html) {
  return String(html || "").replace(/\b(src|href)=(["'])\/uploads\//gi, (_, attribute, quote) => `${attribute}=${quote}${API_ORIGIN}/uploads/`);
}
