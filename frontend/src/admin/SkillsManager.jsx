import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const emptySkill = {
  name: "",
  category: "",
  level: 80,
  icon: "",
};

function SkillsManager() {
  const navigate = useNavigate();

  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState(emptySkill);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadSkills = useCallback(async () => {
    try {
      const response = await api.get("/skills");
      setSkills(response.data.data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load skills.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "level" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (editingId) {
        await api.put(`/skills/${editingId}`, form);
        setMessage("Skill updated successfully.");
      } else {
        await api.post("/skills", form);
        setMessage("Skill added successfully.");
      }

      setForm(emptySkill);
      setEditingId(null);

      await loadSkills();
    } catch (err) {
      console.error(err);

      if (err.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }

      setError(
        err.response?.data?.message ||
        "Unable to save skill."
      );
    } finally {
      setSaving(false);
    }
  };

  const editSkill = (skill) => {
    setEditingId(skill.id);

    setForm({
      name: skill.name || "",
      category: skill.category || "",
      level: skill.level ?? 80,
      icon: skill.icon || "",
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const deleteSkill = async (id) => {
    if (!window.confirm("Delete this skill?")) {
      return;
    }

    try {
      await api.delete(`/skills/${id}`);

      setMessage("Skill deleted successfully.");

      if (editingId === id) {
        setEditingId(null);
        setForm(emptySkill);
      }

      await loadSkills();
    } catch (err) {
      console.error(err);

      if (err.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }

      setError(
        err.response?.data?.message ||
        "Unable to delete skill."
      );
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptySkill);
    setMessage("");
    setError("");
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("admin");
    navigate("/admin/login");
  };

  return (
    <div className="dashboard-layout">

      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <h2>Portfolio</h2>
          <span>Admin Panel</span>
        </div>

        <nav className="dashboard-menu">

          <button onClick={() => navigate("/admin/dashboard")}>
            🏠 Dashboard
          </button>

          <button onClick={() => navigate("/admin/profile")}>
            👤 Profile
          </button>

          <button onClick={() => navigate("/admin/projects")}>
            💼 Projects
          </button>

          <button className="active">
            🛠️ Skills
          </button>

          <button onClick={() => navigate("/admin/education")}>🎓 Education</button>
          <button onClick={() => navigate("/admin/experience")}>💻 Experience</button>
          <button onClick={() => navigate("/admin/services")}>⚙️ Services</button>
          <button onClick={() => navigate("/admin/messages")}>💬 Messages</button>
          <button onClick={() => navigate("/admin/social-links")}>🔗 Social Links</button>
          <button onClick={() => navigate("/admin/settings")}>⚙️ Settings</button>

        </nav>

        <button className="logout-button" onClick={logout}>
          🚪 Logout
        </button>

      </aside>


      <main className="dashboard-main">

        <header className="dashboard-header">

          <div>
            <h1>Skills</h1>
            <p>
              Manage your technical and professional skills.
            </p>
          </div>

          <div className="project-count">
            <strong>{skills.length}</strong>
            <span>Total Skills</span>
          </div>

        </header>


        {/* ADD / EDIT */}

        <section className="project-editor-card">

          <div className="editor-heading">

            <div>
              <h2>
                {editingId
                  ? "✏️ Edit Skill"
                  : "➕ Add New Skill"}
              </h2>

              <p>
                Add your skills and proficiency level.
              </p>
            </div>

            {editingId && (
              <button
                className="cancel-edit-top"
                onClick={cancelEdit}
              >
                Cancel Edit
              </button>
            )}

          </div>


          <form onSubmit={handleSubmit}>

            <div className="project-form-grid">

              <div className="form-group">

                <label>Skill Name</label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="React.js"
                  required
                />

              </div>


              <div className="form-group">

                <label>Category</label>

                <input
                  type="text"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  placeholder="Frontend Development"
                />

              </div>


              <div className="form-group">

                <label>Icon</label>

                <input
                  type="text"
                  name="icon"
                  value={form.icon}
                  onChange={handleChange}
                  placeholder="⚛️"
                />

                <small className="input-help">
                  You can use an emoji or icon name.
                </small>

              </div>


              <div className="form-group">

                <label>
                  Proficiency: {form.level}%
                </label>

                <input
                  type="range"
                  name="level"
                  min="0"
                  max="100"
                  value={form.level}
                  onChange={handleChange}
                />

                <div className="skill-range-labels">
                  <span>0%</span>
                  <strong>{form.level}%</strong>
                  <span>100%</span>
                </div>

              </div>

            </div>


            {message && (
              <div className="success-message">
                ✓ {message}
              </div>
            )}

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}


            <div className="profile-actions">

              <button
                type="submit"
                className="save-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "💾 Update Skill"
                  : "➕ Add Skill"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}

            </div>

          </form>

        </section>


        {/* SKILLS LIST */}

        <section className="dashboard-section">

          <div className="section-heading">

            <h2>All Skills</h2>

            <p>
              Your current skills and proficiency levels.
            </p>

          </div>


          {loading ? (

            <div className="dashboard-loading">
              Loading skills...
            </div>

          ) : skills.length === 0 ? (

            <div className="empty-projects">

              <div>🛠️</div>

              <h3>No skills found</h3>

              <p>
                Add your first skill above.
              </p>

            </div>

          ) : (

            <div className="skills-admin-grid">

              {skills.map((skill) => (

                <article
                  className="skill-admin-card"
                  key={skill.id}
                >

                  <div className="skill-card-header">

                    <div className="skill-icon">
                      {skill.icon || "🛠️"}
                    </div>

                    <div>

                      <h3>{skill.name}</h3>

                      <span>
                        {skill.category ||
                          "General"}
                      </span>

                    </div>

                  </div>


                  <div className="skill-progress-info">

                    <span>Proficiency</span>

                    <strong>
                      {skill.level || 0}%
                    </strong>

                  </div>


                  <div className="skill-progress">

                    <div
                      className="skill-progress-bar"
                      style={{
                        width: `${skill.level || 0}%`,
                      }}
                    />

                  </div>


                  <div className="skill-card-actions">

                    <button
                      className="edit-project-button"
                      onClick={() =>
                        editSkill(skill)
                      }
                    >
                      ✏️ Edit
                    </button>

                    <button
                      className="delete-project-button"
                      onClick={() =>
                        deleteSkill(skill.id)
                      }
                    >
                      🗑️ Delete
                    </button>

                  </div>

                </article>

              ))}

            </div>

          )}

        </section>

      </main>

    </div>
  );
}

export default SkillsManager;
