import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./LibraryManager.css";

const acceptedFiles = ".pdf,.jpg,.jpeg,.png,.webp,.gif,.txt,.md";

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function fetchLibraryFiles() {
  const response = await api.get("/library");
  return response.data?.data || [];
}

export default function LibraryManager() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", academic_level: "", class_name: "", subject_name: "", category: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const classSuggestions = [...new Set(files.map((file) => file.class_name).filter(Boolean))];
  const subjectSuggestions = [...new Set(files.map((file) => file.subject_name).filter(Boolean))];

  const loadFiles = useCallback(async () => {
    try {
      setFiles(await fetchLibraryFiles());
      setNotice({ type: "", text: "" });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "The file library could not be loaded." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchLibraryFiles()
      .then((data) => { if (active) setFiles(data); })
      .catch((error) => {
        if (active) setNotice({ type: "error", text: error.response?.data?.message || "The file library could not be loaded." });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function upload(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!selectedFile) {
      setNotice({ type: "error", text: "Choose a file before uploading." });
      return;
    }

    const data = new FormData();
    data.append("file", selectedFile);
    data.append("title", form.title);
    data.append("description", form.description);
    data.append("academic_level", form.academic_level);
    data.append("class_name", form.class_name);
    data.append("subject_name", form.subject_name);
    data.append("category", form.category);
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await api.post("/library", data);
      setForm({ title: "", description: "", academic_level: "", class_name: "", subject_name: "", category: "" });
      setSelectedFile(null);
      formElement.reset();
      await loadFiles();
      setNotice({ type: "success", text: "Your file is now in the public library." });
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || "The file could not be uploaded." });
    } finally {
      setSaving(false);
    }
  }

  async function remove(file) {
    if (!window.confirm(`Remove “${file.title}” from the public library?`)) return;
    try {
      await api.delete(`/library/${file.id}`);
      await loadFiles();
      setNotice({ type: "success", text: "The file was removed from the library." });
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || "The file could not be deleted." });
    }
  }

  async function moveFile(index, offset) {
    const nextFiles = [...files];
    const targetIndex = index + offset;
    [nextFiles[index], nextFiles[targetIndex]] = [nextFiles[targetIndex], nextFiles[index]];
    setOrdering(true);
    try {
      const response = await api.put("/library/order", { ids: nextFiles.map((file) => file.id) });
      setFiles(response.data?.data || nextFiles);
      setNotice({ type: "success", text: "Published file order saved." });
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || "The file order could not be saved." });
    } finally {
      setOrdering(false);
    }
  }

  return (
    <main className="library-manager">
      <header className="library-manager-header">
        <div>
          <span>PORTFOLIO CONTENT</span>
          <h1>File library</h1>
          <p>Organize uploads by class, subject, and material type. Visitors browse the same branches on the public library page.</p>
        </div>
        <button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      </header>

      {notice.text ? <p className={`library-notice ${notice.type}`} role="status">{notice.text}</p> : null}

      <div className="library-manager-grid">
        <form className="library-glass-bubble" onSubmit={upload}>
          <span className="library-form-kicker">ADD TO YOUR LIBRARY</span>
          <h2>Share something useful</h2>
          <p className="library-form-intro">Add branch details so visitors can find each resource by class, subject, and material type.</p>
          <label>
            File title
            <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={120} required />
          </label>
          <label>
            Description
            <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={1200} rows="4" placeholder="What is this file about?" />
          </label>
          <label>
            Academic level
            <select value={form.academic_level} onChange={(event) => setForm({ ...form, academic_level: event.target.value })} required>
              <option value="">Choose an academic level</option>
              {["School level", "Higher secondary", "Bachelor", "Other"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Class / grade <span className="library-optional">(optional)</span>
            <input list="library-class-suggestions" value={form.class_name} onChange={(event) => setForm({ ...form, class_name: event.target.value })} maxLength={80} placeholder="For example: Class 10" />
            <datalist id="library-class-suggestions">{classSuggestions.map((item) => <option key={item} value={item} />)}</datalist>
            <small>Choose an existing branch or type a new class.</small>
          </label>
          <label>
            Subject <span className="library-optional">(optional)</span>
            <input list="library-subject-suggestions" value={form.subject_name} onChange={(event) => setForm({ ...form, subject_name: event.target.value })} maxLength={80} placeholder="For example: Science" />
            <datalist id="library-subject-suggestions">{subjectSuggestions.map((item) => <option key={item} value={item} />)}</datalist>
            <small>Subjects can be specific to each class.</small>
          </label>
          <label>
            Material type <span className="library-optional">(optional)</span>
            <input list="library-material-types" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} maxLength={60} placeholder="Book, Notes, Assignment…" />
            <datalist id="library-material-types">
              {["Book", "Notes", "Assignment", "Question paper", "Syllabus", "Photo", "Other"].map((item) => <option key={item} value={item} />)}
            </datalist>
            <small>Suggested types can be replaced with your own.</small>
          </label>
          <label className="library-file-picker">
            Choose a file
            <input type="file" accept={acceptedFiles} onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} required />
            <small>{selectedFile ? selectedFile.name : "PDF, image, TXT, or Markdown · up to 25 MB (text up to 2 MB)"}</small>
          </label>
          <button className="library-upload-button" type="submit" disabled={saving || ordering}>{saving ? "Uploading…" : "Upload to library"}<span aria-hidden="true">↗</span></button>
        </form>

        <section className="library-admin-list" aria-labelledby="library-admin-list-heading">
          <div className="library-admin-list-heading">
            <div><span>YOUR COLLECTION</span><h2 id="library-admin-list-heading">Published files</h2><p>Move files to change their order on the public library page.</p></div>
            <strong>{files.length}</strong>
          </div>
          {loading ? <p className="library-admin-empty">Loading files…</p> : files.length ? (
            <div className="library-admin-items">
              {files.map((file, index) => (
                <article className="library-admin-item" key={file.id}>
                  {file.mime_type.startsWith("image/") ? <img src={file.url} alt="" loading="lazy" /> : <span className="library-admin-file-icon" aria-hidden="true">{file.mime_type === "application/pdf" ? "PDF" : "TXT"}</span>}
                  <div className="library-admin-item-copy">
                    <h3>{file.title}</h3>
                    <p>{[file.academic_level || "No academic level", file.class_name || "General", file.subject_name || "Unspecified subject"].join(" / ")}</p>
                    <small>{file.category || file.original_name} · {formatSize(file.size)}</small>
                  </div>
                  <div className="library-admin-actions">
                    <div className="library-order-actions">
                      <button type="button" onClick={() => moveFile(index, -1)} disabled={ordering || saving || index === 0} aria-label={`Move ${file.title} up`}>↑</button>
                      <button type="button" onClick={() => moveFile(index, 1)} disabled={ordering || saving || index === files.length - 1} aria-label={`Move ${file.title} down`}>↓</button>
                    </div>
                    <button type="button" className="library-delete-button" onClick={() => remove(file)} disabled={ordering || saving} aria-label={`Delete ${file.title}`}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="library-admin-empty">No files yet. Your uploads will appear here.</p>}
        </section>
      </div>
    </main>
  );
}
