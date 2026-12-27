import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import api from "../api";

function getVisitorId() {
  const key = "portfolioVisitorId";
  let visitorId = localStorage.getItem(key);
  if (!visitorId) {
    visitorId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(key, visitorId);
  }
  return visitorId;
}

export default function VisitorTracker() {
  const { pathname } = useLocation();
  const lastTrackedPath = useRef(null);
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    const visitorId = getVisitorId();
    api.post("/analytics/visit", { visitorId }).catch(() => {});
  }, [pathname]);
  return null;
}
