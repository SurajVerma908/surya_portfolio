import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { flattenMenuTree } from "../siteContent";
import "./CollectionManager.css";
import "./PagesMenuManager.css";

const blankPage = { id: "", title: "", slug: "", body: "", published: true };
const blankMenuItem = { id: "", label: "", href: "", visible: true, parentId: "" };

function makeId() {
  return crypto.randomUUID();
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function promoteMenuChildren(menuItems, removedItems) {
  const removedById = new Map(removedItems.map((item) => [item.id, item]));
  return menuItems
    .filter((item) => !removedById.has(item.id))
    .map((item) => {
      let parentId = item.parentId || "";
      while (removedById.has(parentId)) parentId = removedById.get(parentId).parentId || "";
      return parentId === (item.parentId || "") ? item : { ...item, parentId };
    });
}

function isCustomPageHref(href, slug) {
  return href === `/pages/${slug}` || href === `/pages/${slug}/`;
}

function hasHiddenMenuAncestor(item, menuItemsById) {
  const visited = new Set([item.id]);
  let parentId = item.parentId;
  while (parentId) {
    const parent = menuItemsById.get(parentId);
    if (!parent || !parent.visible || visited.has(parent.id)) return true;
    visited.add(parent.id);
    parentId = parent.parentId;
  }
  return false;
}

function pageMenuLocation(page, menuItems, menuItemsById) {
  const link = menuItems.find((item) => isCustomPageHref(item.href, page.slug));
  if (!link) return "Not in navigation";
  if (!link.visible) return "Navigation link hidden";
  if (hasHiddenMenuAncestor(link, menuItemsById)) return "Hidden by a parent item";
  if (!link.parentId) return "In navigation · top level";
  const parent = menuItems.find((item) => item.id === link.parentId);
  return `In navigation · under ${parent?.label || "another item"}`;
}

function broadcastMenuChange() {
  try {
    localStorage.setItem("portfolioSettingsUpdated", String(Date.now()));
  } catch (error) {
    console.warn("Could not notify other tabs that the site menu changed:", error);
  }
  window.dispatchEvent(new Event("portfolio-settings-updated"));
}

export default function PagesMenuManager() {
  const navigate = useNavigate();
  const [pages, setPages] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [pageDraft, setPageDraft] = useState(blankPage);
  const [menuDraft, setMenuDraft] = useState(blankMenuItem);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/site-content/admin");
      setPages(response.data.pages || []);
      setMenuItems((response.data.menuItems || []).map((item) => ({ ...item, parentId: item.parentId || "" })));
      setNotice({ type: "", text: "" });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not load pages and menu." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function persist(nextPages, nextMenuItems, successText) {
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await api.put("/site-content", { pages: nextPages, menuItems: nextMenuItems });
      setPages(nextPages);
      setMenuItems(nextMenuItems);
      setNotice({ type: "success", text: successText });
      broadcastMenuChange();
      return true;
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not save pages and menu." });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function savePage(event) {
    event.preventDefault();
    const slug = slugify(pageDraft.slug || pageDraft.title);
    if (!slug) {
      setNotice({ type: "error", text: "Enter a page title or URL slug." });
      return;
    }
    const nextPage = { ...pageDraft, id: pageDraft.id || makeId(), slug };
    const nextPages = pageDraft.id
      ? pages.map((page) => page.id === pageDraft.id ? nextPage : page)
      : [...pages, nextPage];
    const previousPage = pages.find((page) => page.id === pageDraft.id);
    const nextMenuItems = previousPage && previousPage.slug !== slug
      ? menuItems.map((item) => isCustomPageHref(item.href, previousPage.slug) ? { ...item, href: `/pages/${slug}` } : item)
      : menuItems;
    const successText = pageDraft.id
      ? "Page updated."
      : "Page added. Add it to the navigation below, then choose its parent item if it belongs in a submenu.";
    if (await persist(nextPages, nextMenuItems, successText)) setPageDraft(blankPage);
  }

  async function deletePage(page) {
    if (!window.confirm(`Delete “${page.title}”? Menu links pointing to this page will also be removed.`)) return;
    const nextPages = pages.filter((item) => item.id !== page.id);
    const removedItems = menuItems.filter((item) => isCustomPageHref(item.href, page.slug));
    const nextMenuItems = promoteMenuChildren(menuItems, removedItems);
    if (await persist(nextPages, nextMenuItems, "Page deleted.") && pageDraft.id === page.id) setPageDraft(blankPage);
  }

  async function saveMenuItem(event) {
    event.preventDefault();
    const nextItem = { ...menuDraft, label: menuDraft.label.trim(), href: menuDraft.href.trim(), id: menuDraft.id || makeId(), parentId: menuDraft.parentId || "" };
    const nextMenuItems = menuDraft.id
      ? menuItems.map((item) => item.id === menuDraft.id ? nextItem : item)
      : [...menuItems, nextItem];
    if (await persist(pages, nextMenuItems, menuDraft.id ? "Menu item updated." : "Menu item added.")) setMenuDraft(blankMenuItem);
  }

  async function deleteMenuItem(item) {
    if (!window.confirm(`Delete the “${item.label}” menu item?`)) return;
    const nextMenuItems = promoteMenuChildren(menuItems, [item]);
    if (await persist(pages, nextMenuItems, "Menu item deleted.") && menuDraft.id === item.id) setMenuDraft(blankMenuItem);
  }

  async function moveMenuItem(item, direction) {
    const siblings = menuItems.filter((entry) => (entry.parentId || "") === (item.parentId || ""));
    const siblingIndex = siblings.findIndex((entry) => entry.id === item.id);
    const nextSibling = siblings[siblingIndex + direction];
    if (!nextSibling) return;
    const index = menuItems.findIndex((entry) => entry.id === item.id);
    const nextIndex = menuItems.findIndex((entry) => entry.id === nextSibling.id);
    const nextItems = [...menuItems];
    [nextItems[index], nextItems[nextIndex]] = [nextItems[nextIndex], nextItems[index]];
    await persist(pages, nextItems, "Menu order saved.");
  }

  async function togglePublished(page) {
    const nextPages = pages.map((item) => item.id === page.id ? { ...item, published: !item.published } : item);
    const removedItems = page.published ? menuItems.filter((item) => isCustomPageHref(item.href, page.slug)) : [];
    const nextMenuItems = promoteMenuChildren(menuItems, removedItems);
    await persist(nextPages, nextMenuItems, page.published ? "Page unpublished and removed from the menu." : "Page published.");
  }

  async function toggleMenuVisibility(item) {
    await persist(pages, menuItems.map((entry) => entry.id === item.id ? { ...entry, visible: !entry.visible } : entry), "Menu visibility updated.");
  }

  function startPageEdit(page) {
    setPageDraft({ ...page });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const orderedMenuItems = flattenMenuTree(menuItems);
  const menuItemById = new Map(menuItems.map((item) => [item.id, item]));
  const unavailableParentIds = new Set(menuDraft.id ? [menuDraft.id] : []);
  let addedDescendant = true;
  while (addedDescendant) {
    addedDescendant = false;
    menuItems.forEach((item) => {
      if (item.parentId && unavailableParentIds.has(item.parentId) && !unavailableParentIds.has(item.id)) {
        unavailableParentIds.add(item.id);
        addedDescendant = true;
      }
    });
  }
  const availableMenuParents = orderedMenuItems.filter((item) => !unavailableParentIds.has(item.id));

  return <main className="collection-manager">
    <header className="collection-manager-header">
      <div><span>PORTFOLIO CONTENT</span><h1>Pages & Menu</h1><p>Create public pages and choose which links appear in your website navigation.</p></div>
      <button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
    </header>
    {notice.text ? <p className={`collection-notice ${notice.type}`} role="status">{notice.text}</p> : null}
    {loading ? <p role="status">Loading pages and menu…</p> : <div className="pages-menu-grid">
      <section className="collection-editor">
        <h2>{pageDraft.id ? "Edit page" : "Add a page"}</h2>
        <form onSubmit={savePage}>
          <label>Page title<input required maxLength="100" value={pageDraft.title} onChange={(event) => setPageDraft((draft) => ({ ...draft, title: event.target.value, slug: draft.id ? draft.slug : slugify(event.target.value) }))} /></label>
          <label>URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength="80" value={pageDraft.slug} onChange={(event) => setPageDraft((draft) => ({ ...draft, slug: slugify(event.target.value) }))} /><small>Page address: /pages/{pageDraft.slug || "your-page"}</small></label>
          <label>Page content (HTML)<textarea rows="12" maxLength="50000" value={pageDraft.body} onChange={(event) => setPageDraft((draft) => ({ ...draft, body: event.target.value }))} placeholder={'<h2>About this page</h2>\n<p>Write your content here.</p>\n<figure><img src="/uploads/library/your-photo.jpg" alt="Describe the photo"></figure>'} /><small>HTML formatting and photos are supported. Add images with an uploaded photo URL. Scripts and unsafe markup are removed automatically.</small></label>
          <label className="pages-menu-checkbox"><input type="checkbox" checked={pageDraft.published} onChange={(event) => setPageDraft((draft) => ({ ...draft, published: event.target.checked }))} /> Publish page</label>
          <div className="collection-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : pageDraft.id ? "Save page" : "Add page"}</button>{pageDraft.id ? <button className="collection-cancel" type="button" disabled={saving} onClick={() => setPageDraft(blankPage)}>Cancel edit</button> : null}</div>
        </form>
      </section>

      <section className="collection-records">
        <h2>Pages ({pages.length})</h2>
        {pages.length ? pages.map((page) => <article className="pages-menu-record" key={page.id}>
          <div><h3>{page.title}</h3><a href={`/pages/${page.slug}`} target="_blank" rel="noreferrer">/pages/{page.slug} ↗</a><p>{page.body || "No page text yet."}</p><small>{page.published ? "Published" : "Hidden"} · {pageMenuLocation(page, menuItems, menuItemById)}</small></div>
          <div className="collection-record-actions"><button type="button" onClick={() => startPageEdit(page)}>Edit</button><button type="button" onClick={() => togglePublished(page)} disabled={saving}>{page.published ? "Hide" : "Publish"}</button><button type="button" className="danger" onClick={() => deletePage(page)} disabled={saving}>Delete</button></div>
        </article>) : <p className="collection-empty">No custom pages yet.</p>}
      </section>

      <section className="collection-editor">
        <h2>{menuDraft.id ? "Edit menu item" : "Add a menu item"}</h2>
        <form onSubmit={saveMenuItem}>
          <label>Menu label<input required maxLength="60" value={menuDraft.label} onChange={(event) => setMenuDraft((draft) => ({ ...draft, label: event.target.value }))} /></label>
          <label>Link address<input required maxLength="2048" value={menuDraft.href} onChange={(event) => setMenuDraft((draft) => ({ ...draft, href: event.target.value }))} placeholder="/about or https://example.com" /></label>
          {pages.some((page) => page.published) ? <label>Link to a custom page<select value="" onChange={(event) => {
            const page = pages.find((item) => item.slug === event.target.value);
            if (page) setMenuDraft((draft) => ({ ...draft, href: `/pages/${page.slug}`, label: draft.label || page.title }));
          }}><option value="">Choose page…</option>{pages.filter((page) => page.published).map((page) => <option key={page.id} value={page.slug}>{page.title}</option>)}</select></label> : null}
          <label>Parent navigation item<select value={menuDraft.parentId || ""} onChange={(event) => setMenuDraft((draft) => ({ ...draft, parentId: event.target.value }))}><option value="">Top-level navigation</option>{availableMenuParents.map((item) => <option key={item.id} value={item.id}>{"— ".repeat(item.depth)}{item.label}</option>)}</select><small>Choose a parent to show this link as a submenu. To categorize a custom page, select it above and choose its navigation parent here.</small></label>
          <label className="pages-menu-checkbox"><input type="checkbox" checked={menuDraft.visible} onChange={(event) => setMenuDraft((draft) => ({ ...draft, visible: event.target.checked }))} /> Show in navigation</label>
          <div className="collection-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : menuDraft.id ? "Save menu item" : "Add menu item"}</button>{menuDraft.id ? <button className="collection-cancel" type="button" disabled={saving} onClick={() => setMenuDraft(blankMenuItem)}>Cancel edit</button> : null}</div>
        </form>
      </section>

      <section className="collection-records">
        <h2>Navigation menu ({menuItems.length})</h2>
        {orderedMenuItems.length ? orderedMenuItems.map((item) => {
          const siblings = menuItems.filter((entry) => (entry.parentId || "") === (item.parentId || ""));
          const siblingIndex = siblings.findIndex((entry) => entry.id === item.id);
          const parent = item.parentId ? menuItemById.get(item.parentId) : null;
          return <article className={`pages-menu-record navigation-menu-record${item.depth === 0 ? " root-menu-record" : ""}`} style={{ marginInlineStart: `${Math.min(item.depth, 4) * 18}px` }} key={item.id}>
            <div><h3>{item.label}</h3><a href={item.href} target="_blank" rel="noreferrer">{item.href}</a>{parent ? <small>Child of {parent.label}</small> : null}<small>{item.visible ? "Visible" : "Hidden"}{hasHiddenMenuAncestor(item, menuItemById) ? " · Hidden by parent" : ""}</small></div>
            <div className="collection-record-actions"><button type="button" onClick={() => moveMenuItem(item, -1)} disabled={saving || siblingIndex === 0} aria-label={`Move ${item.label} up`}>↑</button><button type="button" onClick={() => moveMenuItem(item, 1)} disabled={saving || siblingIndex === siblings.length - 1} aria-label={`Move ${item.label} down`}>↓</button><button type="button" disabled={saving} onClick={() => setMenuDraft({ ...item, parentId: item.parentId || "" })}>Edit</button><button type="button" onClick={() => toggleMenuVisibility(item)} disabled={saving}>{item.visible ? "Hide" : "Show"}</button><button type="button" className="danger" onClick={() => deleteMenuItem(item)} disabled={saving}>Delete</button></div>
          </article>;
        }) : <p className="collection-empty">No menu items yet.</p>}
        <small>Menu changes appear in the public header and footer. Internal links start with “/”; external links must use HTTPS. Hiding a parent also hides its submenu items.</small>
      </section>
    </div>}
  </main>;
}
