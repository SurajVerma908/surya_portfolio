import { useEffect, useState } from "react";
import api, { API_ORIGIN } from "../api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./GalleryPage.css";

function mediaUrl(media) {
  return `${API_ORIGIN}${media.url}`;
}

function formatCount(count) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

function GalleryImageViewer({ media, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="gallery-viewer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="gallery-viewer" role="dialog" aria-modal="true" aria-label={media.caption || media.original_name}>
        <button type="button" className="gallery-viewer-close" onClick={onClose} aria-label="Close photo">×</button>
        <img src={mediaUrl(media)} alt={media.caption || media.original_name} />
        {media.caption ? <p>{media.caption}</p> : null}
      </section>
    </div>
  );
}

export default function GalleryPage() {
  const pageContent = usePageContent("gallery");
  const [albums, setAlbums] = useState([]);
  const [activeAlbumId, setActiveAlbumId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/gallery")
      .then((response) => { if (active) setAlbums(response.data?.albums || []); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "The photo and video gallery could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const activeAlbum = albums.find((album) => album.id === activeAlbumId);

  return (
    <div className="portfolio-public-page gallery-public-page" style={getPageAppearanceStyle(pageContent.appearance)}>
      <Header />
      <main>
        {pageContent.visibility?.hero !== false ? <section className="public-page-hero gallery-page-hero">
          <div className="public-page-hero-grid" aria-hidden="true" />
          <div className="public-page-hero-content">
            <span>{pageContent.eyebrow || "MOMENTS & STORIES"}</span>
            <h1>{pageContent.title || "Photo & Video Gallery"}</h1>
            <p>{pageContent.intro || "Explore shared photo albums and watch videos from the moments worth remembering."}</p>
          </div>
        </section> : null}
        {pageContent.visibility?.content !== false ? <section className="gallery-public-content" aria-live="polite">
          {loading ? <p className="gallery-state" role="status">Loading gallery…</p> : error ? <p className="gallery-state error" role="alert">{error}</p> : activeAlbum ? (
            <div className="gallery-album-view">
              <button type="button" className="gallery-back-button" onClick={() => setActiveAlbumId(null)}>← All albums</button>
              <div className="gallery-album-heading">
                <span>{formatCount(activeAlbum.media.length)}</span>
                <h2>{activeAlbum.title}</h2>
                {activeAlbum.description ? <p>{activeAlbum.description}</p> : null}
              </div>
              {activeAlbum.media.length ? <div className="gallery-media-grid">
                {activeAlbum.media.map((media) => (
                  <article className={`gallery-media-card ${media.kind}`} key={media.id}>
                    {media.kind === "video" ? (
                      <video controls preload="metadata" playsInline>
                        <source src={mediaUrl(media)} type={media.mime_type} />
                        Your browser does not support this video format.
                      </video>
                    ) : (
                      <button type="button" className="gallery-photo-button" onClick={() => setSelectedImage(media)} aria-label={`View ${media.caption || media.original_name}`}>
                        <img src={mediaUrl(media)} alt={media.caption || media.original_name} loading="lazy" />
                        <span className="gallery-zoom-icon" aria-hidden="true">↗</span>
                      </button>
                    )}
                    {media.caption ? <p>{media.caption}</p> : null}
                  </article>
                ))}
              </div> : <p className="gallery-state">This album does not have any photos or videos yet.</p>}
            </div>
          ) : albums.length ? (
            <div className="gallery-album-grid">
              {albums.map((album) => {
                const cover = album.media.find((media) => media.kind === "image") || album.media[0];
                return (
                  <button type="button" className="gallery-album-card" key={album.id} onClick={() => setActiveAlbumId(album.id)}>
                    <span className="gallery-album-cover">
                      {cover?.kind === "image" ? <img src={mediaUrl(cover)} alt="" loading="lazy" /> : cover?.kind === "video" ? <video src={mediaUrl(cover)} muted preload="metadata" aria-hidden="true" /> : <span className="gallery-empty-cover" aria-hidden="true">✦</span>}
                      <span className="gallery-album-count">{formatCount(album.media.length)}</span>
                    </span>
                    <span className="gallery-album-copy">
                      <strong>{album.title}</strong>
                      <span>{album.description || "Open album"}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : <div className="gallery-empty-state"><span aria-hidden="true">✦</span><h2>No albums published yet</h2><p>New photo albums and videos will appear here.</p></div>}
        </section> : null}
        <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
      </main>
      <Footer />
      {selectedImage ? <GalleryImageViewer media={selectedImage} onClose={() => setSelectedImage(null)} /> : null}
    </div>
  );
}
