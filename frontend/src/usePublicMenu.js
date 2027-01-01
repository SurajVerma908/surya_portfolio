import { useCallback, useEffect, useState } from "react";
import { buildMenuTree, DEFAULT_MENU_ITEMS, getPublicSiteContent } from "./siteContent";

export default function usePublicMenu() {
  const [menuItems, setMenuItems] = useState(() => buildMenuTree(DEFAULT_MENU_ITEMS));

  const loadMenu = useCallback(async () => {
    try {
      const content = await getPublicSiteContent();
      setMenuItems(buildMenuTree(Array.isArray(content.menuItems) ? content.menuItems : []));
    } catch (error) {
      console.error("Could not load the public navigation menu:", error);
    }
  }, []);

  useEffect(() => {
    loadMenu();
    window.addEventListener("portfolio-settings-updated", loadMenu);
    const handleStorage = (event) => {
      if (event.key === "portfolioSettingsUpdated") loadMenu();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("portfolio-settings-updated", loadMenu);
      window.removeEventListener("storage", handleStorage);
    };
  }, [loadMenu]);

  return menuItems;
}
