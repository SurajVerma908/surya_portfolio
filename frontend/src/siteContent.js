import api from "./api";

export const DEFAULT_MENU_ITEMS = [
  { id: "home", label: "Home", href: "/", visible: true },
  { id: "about", label: "About", href: "/about", visible: true },
  { id: "skills", label: "Skills", href: "/skills", visible: true },
  { id: "education", label: "Education", href: "/education", visible: true },
  { id: "experience", label: "Experience", href: "/experience", visible: true },
  { id: "projects", label: "Projects", href: "/projects", visible: true },
  { id: "library", label: "Library", href: "/library", visible: true },
  { id: "gallery", label: "Gallery", href: "/gallery", visible: true },
  { id: "services", label: "Services", href: "/services", visible: true },
  { id: "contact", label: "Contact", href: "/contact", visible: true },
];

export async function getPublicSiteContent() {
  const response = await api.get("/site-content");
  return response.data;
}

export function isExternalSiteLink(href) {
  return /^https:\/\//i.test(href);
}

export function buildMenuTree(items) {
  const nodes = items.map((item) => ({ ...item, children: [] }));
  const nodesById = new Map(nodes.map((item) => [item.id, item]));
  const roots = [];

  nodes.forEach((item) => {
    const parent = item.parentId ? nodesById.get(item.parentId) : null;
    if (parent && parent.id !== item.id) parent.children.push(item);
    else roots.push(item);
  });

  return roots;
}

export function flattenMenuTree(items) {
  const flattened = [];
  function visit(item, depth) {
    const { children, ...menuItem } = item;
    flattened.push({ ...menuItem, depth });
    children.forEach((child) => visit(child, depth + 1));
  }

  buildMenuTree(items).forEach((item) => visit(item, 0));
  return flattened;
}
