import { useEffect, useState } from "react";
import api, { API_ORIGIN } from "../api";
import Header from "../components/Header";
import Footer from "../components/Footer";
import EditableContentSections from "../components/EditableContentSections";
import usePageContent from "../usePageContent";
import { getPageAppearanceStyle } from "../pageContent";
import "./LibraryPage.css";

const ALL_LEVELS = "";
const NO_LEVEL = "__no_level__";
const ALL_CLASSES = "";
const GENERAL_CLASS = "__general_class__";
const ALL_SUBJECTS = "";
const GENERAL_SUBJECT = "__general_subject__";
const ALL_TYPES = "";
const GENERAL_TYPE = "__general_type__";

function fileUrl(file) {
  return `${API_ORIGIN}${file.url}`;
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ file }) {
  if (file.mime_type.startsWith("image/")) {
    return <img className="library-card-image" src={fileUrl(file)} alt="" loading="lazy" />;
  }
  const label = file.mime_type === "application/pdf" ? "PDF" : "NOTE";
  return <span className={`library-card-icon ${label === "PDF" ? "pdf" : "note"}`} aria-hidden="true">{label}</span>;
}

function FileReader({ file, onClose }) {
  const [preview, setPreview] = useState({ loading: true, url: "", text: "", error: "" });

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    api.get(`${API_ORIGIN}${file.url}`, { responseType: "blob" })
      .then(async (response) => {
        if (file.mime_type === "text/plain" || file.mime_type === "text/markdown") {
          const text = await response.data.text();
          if (active) setPreview({ loading: false, url: "", text, error: "" });
        } else {
          const nextUrl = URL.createObjectURL(response.data);
          if (active) {
            objectUrl = nextUrl;
            setPreview({ loading: false, url: objectUrl, text: "", error: "" });
          } else {
            URL.revokeObjectURL(nextUrl);
          }
        }
      })
      .catch((error) => {
        if (active) setPreview({ loading: false, url: "", text: "", error: error.response?.data?.message || "This file could not be opened. Please try again." });
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="library-reader-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="library-reader" role="dialog" aria-modal="true" aria-labelledby="library-reader-title">
        <header className="library-reader-header">
          <div><span>{[file.academic_level || "No academic level", file.class_name || "General", file.subject_name || "Unspecified subject", file.category || file.original_name].join(" / ")}</span><h2 id="library-reader-title">{file.title}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close file reader">×</button>
        </header>
        {file.description ? <p className="library-reader-description">{file.description}</p> : null}
        <div className="library-reader-content">
          {preview.loading ? <p role="status">Opening file…</p> : preview.error ? <p role="alert">{preview.error}</p> : file.mime_type.startsWith("image/") ? (
            <img className="library-reader-image" src={preview.url} alt={file.title} />
          ) : file.mime_type === "application/pdf" ? (
            <iframe className="library-reader-pdf" title={`Reading ${file.title}`} src={preview.url} />
          ) : (
            <pre className="library-reader-text">{preview.text}</pre>
          )}
        </div>
        <footer className="library-reader-footer">
          <span>{file.original_name} · {formatSize(file.size)}</span>
          {preview.url ? <a href={preview.url} download={file.original_name}>Download</a> : null}
        </footer>
      </section>
    </div>
  );
}

export default function LibraryPage() {
  const pageContent = usePageContent("library");
  const [files, setFiles] = useState([]);
  const [selectedLevel, setSelectedLevel] = useState(ALL_LEVELS);
  const [selectedClass, setSelectedClass] = useState(ALL_CLASSES);
  const [selectedSubject, setSelectedSubject] = useState(ALL_SUBJECTS);
  const [selectedType, setSelectedType] = useState(ALL_TYPES);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/library")
      .then((response) => { if (active) setFiles(response.data?.data || []); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "The file library could not be loaded. Check that the server is running."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const levelMatches = (file) => selectedLevel === ALL_LEVELS
    || (selectedLevel === NO_LEVEL ? !file.academic_level : file.academic_level === selectedLevel);
  const matchingLevelFiles = files.filter(levelMatches);
  const levels = [...new Set(files.map((file) => file.academic_level).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const classMatches = (file) => selectedClass === ALL_CLASSES
    || (selectedClass === GENERAL_CLASS ? !file.class_name : file.class_name === selectedClass);
  const subjectMatches = (file) => selectedSubject === ALL_SUBJECTS
    || (selectedSubject === GENERAL_SUBJECT ? !file.subject_name : file.subject_name === selectedSubject);
  const matchingClassFiles = matchingLevelFiles.filter(classMatches);
  const classes = [...new Set(matchingLevelFiles.map((file) => file.class_name).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  const subjects = [...new Set(matchingClassFiles.map((file) => file.subject_name).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const matchingSubjectFiles = matchingClassFiles.filter(subjectMatches);
  const types = [...new Set(matchingSubjectFiles.map((file) => file.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const visibleFiles = matchingSubjectFiles.filter((file) => selectedType === ALL_TYPES
    || (selectedType === GENERAL_TYPE ? !file.category : file.category === selectedType));

  function resetBranches() {
    setSelectedLevel(ALL_LEVELS);
    setSelectedClass(ALL_CLASSES);
    setSelectedSubject(ALL_SUBJECTS);
    setSelectedType(ALL_TYPES);
  }

  return (
    <div className="portfolio-public-page library-public-page" style={getPageAppearanceStyle(pageContent.appearance)}>
      <Header />
      <main>
        {pageContent.visibility?.hero !== false ? <section className="public-page-hero library-page-hero">
          <div className="public-page-hero-grid" aria-hidden="true" />
          <div className="public-page-hero-content">
            <span>{pageContent.eyebrow || "SHARED NOTES & FILES"}</span>
            <h1>{pageContent.title || "Resource Library"}</h1>
            <p>{pageContent.intro || "Browse resources by class, subject, and material type. Open a file here to read it without leaving the page."}</p>
          </div>
        </section> : null}
        {pageContent.visibility?.content !== false ? <section className="library-public-content">
          {files.length > 0 ? <div className="library-branch-filters" aria-label="Browse library branches">
            <label>Academic level
              <select value={selectedLevel} onChange={(event) => { setSelectedLevel(event.target.value); setSelectedClass(ALL_CLASSES); setSelectedSubject(ALL_SUBJECTS); setSelectedType(ALL_TYPES); }}>
                <option value={ALL_LEVELS}>All academic levels</option>
                {files.some((file) => !file.academic_level) ? <option value={NO_LEVEL}>No academic level</option> : null}
                {levels.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>Class
              <select value={selectedClass} disabled={selectedLevel === ALL_LEVELS} onChange={(event) => { setSelectedClass(event.target.value); setSelectedSubject(ALL_SUBJECTS); setSelectedType(ALL_TYPES); }}>
                <option value={ALL_CLASSES}>All classes</option>
                {matchingLevelFiles.some((file) => !file.class_name) ? <option value={GENERAL_CLASS}>General / no class</option> : null}
                {classes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>Subject
              <select value={selectedSubject} disabled={selectedLevel === ALL_LEVELS || selectedClass === ALL_CLASSES} onChange={(event) => { setSelectedSubject(event.target.value); setSelectedType(ALL_TYPES); }}>
                <option value={ALL_SUBJECTS}>All subjects</option>
                {matchingClassFiles.some((file) => !file.subject_name) ? <option value={GENERAL_SUBJECT}>Unspecified subject</option> : null}
                {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>Material type
              <select value={selectedType} disabled={selectedLevel === ALL_LEVELS || selectedClass === ALL_CLASSES || selectedSubject === ALL_SUBJECTS} onChange={(event) => setSelectedType(event.target.value)}>
                <option value={ALL_TYPES}>All types</option>
                {matchingSubjectFiles.some((file) => !file.category) ? <option value={GENERAL_TYPE}>Unspecified type</option> : null}
                {types.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div> : null}
          {loading ? <p className="library-public-state" role="status">Loading library…</p> : error ? <p className="library-public-state error" role="alert">{error}</p> : visibleFiles.length ? (
            <div className="library-file-grid">
              {visibleFiles.map((file) => (
                <article className="library-file-card" key={file.id}>
                  <div className="library-file-visual"><FileIcon file={file} /><span>{file.category || "RESOURCE"}</span></div>
                  <div className="library-file-copy">
                    <div className="library-file-branch">{[file.academic_level || "No academic level", file.class_name || "General", file.subject_name || "Unspecified subject"].join(" / ")}</div>
                    <div className="library-file-meta"><span>{file.mime_type === "application/pdf" ? "PDF DOCUMENT" : file.mime_type.startsWith("image/") ? "PHOTO" : "READING NOTE"}</span><small>{formatSize(file.size)}</small></div>
                    <h2>{file.title}</h2>
                    <p>{file.description || file.original_name}</p>
                    <button type="button" onClick={() => setSelectedFile(file)}>Open & read <span aria-hidden="true">↗</span></button>
                  </div>
                </article>
              ))}
            </div>
          ) : files.length ? (
            <div className="library-public-empty"><span aria-hidden="true">✳</span><h2>No files in this branch</h2><p>Choose another class, subject, or material type to browse the library.</p><button type="button" onClick={resetBranches}>Show all files</button></div>
          ) : <div className="library-public-empty"><span aria-hidden="true">✳</span><h2>No files shared yet</h2><p>Notes, documents, and photos will show up here when they are published.</p></div>}
        </section> : null}
        <EditableContentSections sections={pageContent.sections} appearance={pageContent.appearance} />
      </main>
      <Footer />
      {selectedFile ? <FileReader file={selectedFile} onClose={() => setSelectedFile(null)} /> : null}
    </div>
  );
}
