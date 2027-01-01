import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { API_ORIGIN } from "../api";
import "./GalleryManager.css";

const acceptedMedia = ".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov";

function mediaUrl(media) {
  return `${API_ORIGIN}${media.url}`;
}

export default function GalleryManager() {
  const navigate = useNavigate();
  const [albums, setAlbums] = useState([]);
  const [albumForm, setAlbumForm] = useState({ title: "", description: "" });
  const [activeAlbumId, setActiveAlbumId] = useState("");
  const [caption, setCaption] = useState("");
  const [captionDrafts, setCaptionDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const loadAlbums = useCallback(async () => {
    try {
      const response = await api.get("/gallery/admin");
      const nextAlbums = response.data?.albums || [];
      setAlbums(nextAlbums);
      setActiveAlbumId((current) => nextAlbums.some((album) => String(album.id) === String(current)) ? current : (nextAlbums[0] ? String(nextAlbums[0].id) : ""));
      setNotice({ type: "", text: "" });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Gallery albums could not be loaded." });
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    api.get("/gallery/admin")
      .then((response) => {
        if (!active) return;
        const nextAlbums = response.data?.albums || [];
        setAlbums(nextAlbums);
        setActiveAlbumId(nextAlbums[0] ? String(nextAlbums[0].id) : "");
      })
      .catch((error) => {
        if (!active) return;
        setNotice({ type: "error", text: error.response?.data?.message || "Gallery albums could not be loaded." });
        if (error.response?.status === 401) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("admin");
          navigate("/admin/login");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);

  function showError(error, fallback) {
    if (error.response?.status === 401) {
      localStorage.removeItem("adminToken");
      localStorage.removeItem("admin");
      navigate("/admin/login");
      return;
    }
    setNotice({ type: "error", text: error.response?.data?.message || fallback });
  }

  async function createAlbum(event) {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const response = await api.post("/gallery/albums", albumForm);
      setAlbumForm({ title: "", description: "" });
      await loadAlbums();
      setActiveAlbumId(String(response.data.album.id));
      setNotice({ type: "success", text: response.data.message || "Album created." });
    } catch (error) {
      showError(error, "The album could not be created.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadMedia(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const selectedFiles = Array.from(formElement.elements.files.files || []);
    if (!activeAlbumId || !selectedFiles.length) {
      setNotice({ type: "error", text: "Choose an album and at least one photo or video." });
      return;
    }
    if (selectedFiles.length > 10) {
      setNotice({ type: "error", text: "Upload no more than 10 files at a time." });
      return;
    }
    const data = new FormData();
    selectedFiles.forEach((file) => data.append("files", file));
    data.append("caption", caption);
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const response = await api.post(`/gallery/albums/${activeAlbumId}/media`, data);
      formElement.reset();
      setCaption("");
      await loadAlbums();
      setActiveAlbumId(String(activeAlbumId));
      setNotice({ type: "success", text: response.data.message || "Media added to album." });
    } catch (error) {
      showError(error, "Photos or videos could not be uploaded.");
    } finally {
      setSaving(false);
    }
  }

  async function saveAlbum(event, album) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = {
      title: formData.get("title"),
      description: formData.get("description"),
      published: formData.get("published") === "on",
    };
    setSaving(true);
    try {
      const response = await api.put(`/gallery/albums/${album.id}`, values);
      await loadAlbums();
      setNotice({ type: "success", text: response.data.message || "Album updated." });
    } catch (error) {
      showError(error, "The album could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  async function removeAlbum(album) {
    if (!window.confirm(`Delete “${album.title}” and all of its photos and videos?`)) return;
    setSaving(true);
    try {
      await api.delete(`/gallery/albums/${album.id}`);
      await loadAlbums();
      setNotice({ type: "success", text: "Album and its media were deleted." });
    } catch (error) {
      showError(error, "The album could not be deleted.");
    } finally {
      setSaving(false);
    }
  }

  async function saveCaption(media) {
    setSaving(true);
    try {
      await api.put(`/gallery/media/${media.id}`, { caption: captionDrafts[media.id] ?? media.caption });
      await loadAlbums();
      setNotice({ type: "success", text: "Media caption updated." });
    } catch (error) {
      showError(error, "The caption could not be updated.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMedia(media) {
    if (!window.confirm(`Delete “${media.caption || media.original_name}” from this album?`)) return;
    setSaving(true);
    try {
      await api.delete(`/gallery/media/${media.id}`);
      await loadAlbums();
      setNotice({ type: "success", text: "Media deleted." });
    } catch (error) {
      showError(error, "The media could not be deleted.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="gallery-manager">
      <header className="gallery-manager-header">
        <div><span>PORTFOLIO CONTENT</span><h1>Photo & video gallery</h1><p>Create public albums, add photos or videos, and decide which albums visitors can see.</p></div>
        <button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      </header>
      {notice.text ? <p className={`gallery-manager-notice ${notice.type}`} role="status">{notice.text}</p> : null}
      <div className="gallery-manager-layout">
        <div className="gallery-manager-tools">
          <form className="gallery-glass-card" onSubmit={createAlbum}>
            <span>NEW ALBUM</span><h2>Create a collection</h2>
            <label>Album name<input value={albumForm.title} onChange={(event) => setAlbumForm((current) => ({ ...current, title: event.target.value }))} maxLength={120} required placeholder="For example: School events" /></label>
            <label>Description<textarea value={albumForm.description} onChange={(event) => setAlbumForm((current) => ({ ...current, description: event.target.value }))} maxLength={1200} rows="3" placeholder="What are these photos or videos about?" /></label>
            <button type="submit" disabled={saving}>{saving ? "Saving…" : "Create album"}<span aria-hidden="true">↗</span></button>
          </form>

          <form className="gallery-glass-card" onSubmit={uploadMedia}>
            <span>ADD PHOTOS OR VIDEOS</span><h2>Fill an album</h2>
            <label>Choose album<select value={activeAlbumId} onChange={(event) => setActiveAlbumId(event.target.value)} required>
              <option value="">Select an album</option>
              {albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
            </select></label>
            <label>Caption for these files <small>(optional; can be edited per item below)</small><input value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={180} placeholder="A short description" /></label>
            <label className="gallery-file-input">Select files<input name="files" type="file" accept={acceptedMedia} multiple required /><small>Up to 10 files at a time. JPEG, PNG, WebP, GIF photos (15 MB max) and MP4, WebM, MOV videos (50 MB max).</small></label>
            <button type="submit" disabled={saving || !albums.length}>{saving ? "Uploading…" : "Upload selected files"}<span aria-hidden="true">↗</span></button>
          </form>
        </div>

        <section className="gallery-admin-collection">
          <header><div><span>YOUR COLLECTION</span><h2>Albums and media</h2></div><strong>{albums.length}</strong></header>
          {loading ? <p className="gallery-admin-empty" role="status">Loading albums…</p> : albums.length ? (
            <div className="gallery-admin-albums">
              {albums.map((album) => (
                <article className="gallery-admin-album" key={album.id}>
                  <details>
                    <summary><span><strong>{album.title}</strong><small>{album.media.length} {album.media.length === 1 ? "item" : "items"} · {album.published ? "Public" : "Hidden"}</small></span><span className="gallery-summary-indicator" aria-hidden="true">⌄</span></summary>
                    <form className="gallery-album-settings" onSubmit={(event) => saveAlbum(event, album)}>
                      <label>Album name<input name="title" defaultValue={album.title} maxLength={120} required /></label>
                      <label>Description<textarea name="description" defaultValue={album.description} maxLength={1200} rows="2" /></label>
                      <label className="gallery-publish-toggle"><input name="published" type="checkbox" defaultChecked={Boolean(album.published)} /><span>Show this album publicly</span></label>
                      <div><button type="submit" disabled={saving}>Save album</button><button type="button" className="gallery-danger-button" onClick={() => removeAlbum(album)} disabled={saving}>Delete album</button></div>
                    </form>
                  </details>
                  {album.media.length ? <div className="gallery-admin-media">
                    {album.media.map((media) => (
                      <article className="gallery-admin-media-item" key={media.id}>
                        {media.kind === "image" ? <img src={mediaUrl(media)} alt="" loading="lazy" /> : <video src={mediaUrl(media)} muted preload="metadata" />}
                        <div><label className="gallery-caption-label">Caption<input value={captionDrafts[media.id] ?? media.caption} onChange={(event) => setCaptionDrafts((current) => ({ ...current, [media.id]: event.target.value }))} maxLength={180} /></label>
                          <div className="gallery-media-actions"><button type="button" onClick={() => saveCaption(media)} disabled={saving}>Save caption</button><button type="button" className="gallery-danger-button" onClick={() => removeMedia(media)} disabled={saving}>Delete</button></div>
                        </div>
                      </article>
                    ))}
                  </div> : <p className="gallery-admin-empty">No media in this album yet.</p>}
                </article>
              ))}
            </div>
          ) : <p className="gallery-admin-empty">No albums yet. Create an album to start adding photos and videos.</p>}
        </section>
      </div>
    </main>
  );
}
