import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./CollectionManager.css";

const collections = {
  education: {
    title: "Education",
    fields: [
      { name: "degree", label: "Degree or qualification", required: true },
      { name: "institution", label: "Institution", required: true },
      { name: "year", label: "Year" },
      { name: "description", label: "Description", multiline: true },
    ],
    empty: { degree: "", institution: "", year: "", description: "" },
  },
  experience: {
    title: "Experience",
    fields: [
      { name: "position", label: "Position", required: true },
      { name: "company", label: "Company or organization", required: true },
      { name: "start_date", label: "Start date" },
      { name: "end_date", label: "End date" },
      { name: "description", label: "Description", multiline: true },
    ],
    empty: { position: "", company: "", start_date: "", end_date: "", description: "" },
  },
  services: {
    title: "Services",
    fields: [
      { name: "title", label: "Service title", required: true },
      { name: "icon", label: "Icon or short label" },
      { name: "description", label: "Description", multiline: true },
    ],
    empty: { title: "", icon: "", description: "" },
  },
  "social-links": {
    title: "Social links",
    fields: [
      { name: "platform", label: "Platform", required: true },
      { name: "url", label: "Profile URL", required: true },
      { name: "icon", label: "Icon or short label" },
    ],
    empty: { platform: "", url: "", icon: "" },
  },
};

export default function CollectionManager({ collection }) {
  const navigate = useNavigate();
  const config = collections[collection] || collections.education;
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(config.empty);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/${collection}`);
      setItems(response.data?.data || []);
      setNotice({ type: "", text: "" });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || `Could not load ${config.title.toLowerCase()}.` });
    } finally {
      setLoading(false);
    }
  }, [collection, config.title]);

  useEffect(() => { loadItems(); }, [loadItems]);

  function resetForm() {
    setEditingId(null);
    setForm({ ...config.empty });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId) await api.put(`/${collection}/${editingId}`, form);
      else await api.post(`/${collection}`, form);
      setNotice({ type: "success", text: `${config.title} saved.` });
      resetForm();
      await loadItems();
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || `Could not save ${config.title.toLowerCase()}.` });
    } finally {
      setSaving(false);
    }
  }

  async function remove(item) {
    const label = item.degree || item.position || item.title || "this record";
    if (!window.confirm(`Delete “${label}”?`)) return;
    try {
      await api.delete(`/${collection}/${item.id}`);
      setNotice({ type: "success", text: "Record deleted." });
      if (editingId === item.id) resetForm();
      await loadItems();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not delete this record." });
    }
  }

  return (
    <main className="collection-manager">
      <header className="collection-manager-header">
        <div><span>PORTFOLIO CONTENT</span><h1>{config.title}</h1><p>Add and edit the information shown on your public portfolio.</p></div>
        <button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
      </header>
      {notice.text ? <p className={`collection-notice ${notice.type}`} role="status">{notice.text}</p> : null}
      <div className="collection-manager-grid">
        <form className="collection-editor" onSubmit={save}>
          <h2>{editingId ? `Edit ${config.title.toLowerCase()}` : `Add ${config.title.toLowerCase()}`}</h2>
          {config.fields.map((field) => <label key={field.name}>{field.label}
            {field.multiline ? <textarea name={field.name} value={form[field.name] || ""} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} rows="5" /> : <input name={field.name} value={form[field.name] || ""} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} required={field.required} />}
          </label>)}
          <div className="collection-form-actions"><button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add record"}</button>{editingId ? <button type="button" className="collection-cancel" onClick={resetForm}>Cancel</button> : null}</div>
        </form>
        <section className="collection-records"><h2>Saved {config.title.toLowerCase()}</h2>
          {loading ? <p className="collection-empty">Loading…</p> : items.length ? items.map((item) => <article className="collection-record" key={item.id}>
            <div><h3>{item.degree || item.position || item.title || item.platform}</h3><strong>{item.institution || item.company || item.url || item.year || ""}</strong>{item.year || item.start_date || item.end_date ? <small>{item.year || [item.start_date, item.end_date].filter(Boolean).join(" — ")}</small> : null}{item.description ? <p>{item.description}</p> : null}</div>
            <div className="collection-record-actions"><button type="button" onClick={() => { setEditingId(item.id); setForm(Object.fromEntries(Object.keys(config.empty).map((key) => [key, item[key] || ""]))); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button><button type="button" className="danger" onClick={() => remove(item)}>Delete</button></div>
          </article>) : <p className="collection-empty">Nothing added yet.</p>}
        </section>
      </div>
    </main>
  );
}
