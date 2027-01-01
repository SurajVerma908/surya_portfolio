import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

const emptyProject = {
  title: "",
  description: "",
  image: "",
  technologies: "",
  github_url: "",
  live_url: "",
  featured: false,
};

function ProjectManager() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyProject);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    try {
      const response = await api.get("/projects");

      setProjects(response.data.data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (editingId) {
        await api.put(
          `/projects/${editingId}`,
          form
        );

        setMessage(
          "Project updated successfully."
        );
      } else {
        await api.post(
          "/projects",
          form
        );

        setMessage(
          "Project added successfully."
        );
      }

      setForm(emptyProject);
      setEditingId(null);

      await loadProjects();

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
        "Unable to save project."
      );
    } finally {
      setSaving(false);
    }
  };

  const editProject = (project) => {
    setEditingId(project.id);

    setForm({
      title: project.title || "",
      description:
        project.description || "",
      image: project.image || "",
      technologies:
        project.technologies || "",
      github_url:
        project.github_url || "",
      live_url:
        project.live_url || "",
      featured:
        Boolean(project.featured),
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const deleteProject = async (id) => {
    const confirmed = window.confirm(
      "Delete this project permanently?"
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `/projects/${id}`
      );

      setMessage(
        "Project deleted successfully."
      );

      await loadProjects();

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
        "Unable to delete project."
      );
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyProject);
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

      {/* SIDEBAR */}

      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <h2>Portfolio</h2>
          <span>Admin Panel</span>
        </div>

        <nav className="dashboard-menu">

          <button
            onClick={() =>
              navigate("/admin/dashboard")
            }
          >
            🏠 Dashboard
          </button>

          <button
            onClick={() =>
              navigate("/admin/profile")
            }
          >
            👤 Profile
          </button>

          <button className="active">
            💼 Projects
          </button>

          <button onClick={() => navigate("/admin/skills")}>
            🛠️ Skills
            </button>

          <button onClick={() => navigate("/admin/education")}>🎓 Education</button>

          <button onClick={() => navigate("/admin/experience")}>💻 Experience</button>

          <button onClick={() => navigate("/admin/services")}>⚙️ Services</button>

          <button onClick={() => navigate("/admin/messages")}>💬 Messages</button>

          <button onClick={() => navigate("/admin/social-links")}>🔗 Social Links</button>

          <button onClick={() => navigate("/admin/settings")}>⚙️ Settings</button>

        </nav>

        <button
          className="logout-button"
          onClick={logout}
        >
          🚪 Logout
        </button>

      </aside>


      {/* MAIN */}

      <main className="dashboard-main">

        <header className="dashboard-header">

          <div>
            <h1>
              {editingId
                ? "Edit Project"
                : "Projects"}
            </h1>

            <p>
              Manage the projects displayed
              on your portfolio.
            </p>
          </div>

          <div className="project-count">

            <strong>
              {projects.length}
            </strong>

            <span>
              Total Projects
            </span>

          </div>

        </header>


        {/* PROJECT FORM */}

        <section className="project-editor-card">

          <div className="editor-heading">

            <div>

              <h2>
                {editingId
                  ? "✏️ Edit Project"
                  : "➕ Add New Project"}
              </h2>

              <p>
                Add project details,
                technologies and links.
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

                <label>
                  Project Title
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Portfolio Website"
                  required
                />

              </div>


              <div className="form-group">

                <label>
                  Project Image URL
                </label>

                <input
                  type="url"
                  name="image"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://..."
                />

              </div>


              <div className="form-group">

                <label>
                  Technologies
                </label>

                <input
                  type="text"
                  name="technologies"
                  value={form.technologies}
                  onChange={handleChange}
                  placeholder="React, Node.js, SQLite"
                />

                <small className="input-help">
                  Separate technologies with commas.
                </small>

              </div>


              <div className="form-group">

                <label>
                  GitHub URL
                </label>

                <input
                  type="url"
                  name="github_url"
                  value={form.github_url}
                  onChange={handleChange}
                  placeholder="https://github.com/username/project"
                />

              </div>


              <div className="form-group">

                <label>
                  Live Project URL
                </label>

                <input
                  type="url"
                  name="live_url"
                  value={form.live_url}
                  onChange={handleChange}
                  placeholder="https://example.com"
                />

              </div>


              <div className="form-group featured-control">

                <label>
                  Project Status
                </label>

                <label className="featured-toggle">

                  <input
                    type="checkbox"
                    name="featured"
                    checked={form.featured}
                    onChange={handleChange}
                  />

                  <span>
                    ⭐ Featured Project
                  </span>

                </label>

              </div>

            </div>


            <div className="form-group">

              <label>
                Project Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="6"
                placeholder="Describe what you built, the problem it solves and the technologies used..."
              />

            </div>


            {/* IMAGE PREVIEW */}

            {form.image && (

              <div className="project-form-preview">

                <span>
                  Image Preview
                </span>

                <img
                  src={form.image}
                  alt="Project preview"
                  onError={(e) => {
                    e.currentTarget.style.display =
                      "none";
                  }}
                />

              </div>

            )}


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
                  ? "💾 Update Project"
                  : "➕ Add Project"}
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


        {/* PROJECTS */}

        <section className="dashboard-section">

          <div className="section-heading">

            <h2>
              All Projects
            </h2>

            <p>
              Manage your portfolio projects.
            </p>

          </div>


          {loading ? (

            <div className="dashboard-loading">
              Loading projects...
            </div>

          ) : projects.length === 0 ? (

            <div className="empty-projects">

              <div>💼</div>

              <h3>
                No projects found
              </h3>

              <p>
                Add your first project above.
              </p>

            </div>

          ) : (

            <div className="project-admin-grid">

              {projects.map((project) => (

                <article
                  className="admin-project-card"
                  key={project.id}
                >

                  <div className="admin-project-image-wrapper">

                    {project.image ? (

                      <img
                        src={project.image}
                        alt={project.title}
                        className="admin-project-image"
                      />

                    ) : (

                      <div className="admin-project-placeholder">
                        💼
                      </div>

                    )}

                    {project.featured === 1 && (
                      <span className="project-featured-overlay">
                        ⭐ Featured
                      </span>
                    )}

                  </div>


                  <div className="admin-project-content">

                    <h3>
                      {project.title}
                    </h3>

                    <p>
                      {project.description ||
                        "No description added."}
                    </p>


                    {project.technologies && (

                      <div className="technology-list">

                        {project.technologies
                          .split(",")
                          .map(
                            (technology, index) => (

                              <span key={index}>
                                {technology.trim()}
                              </span>

                            )
                          )}

                      </div>

                    )}


                    <div className="project-links">

                      {project.github_url && (
                        <a
                          href={
                            project.github_url
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          GitHub ↗
                        </a>
                      )}

                      {project.live_url && (
                        <a
                          href={
                            project.live_url
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live Site ↗
                        </a>
                      )}

                    </div>


                    <div className="project-admin-actions">

                      <button
                        className="edit-project-button"
                        onClick={() =>
                          editProject(project)
                        }
                      >
                        ✏️ Edit
                      </button>

                      <button
                        className="delete-project-button"
                        onClick={() =>
                          deleteProject(
                            project.id
                          )
                        }
                      >
                        🗑️ Delete
                      </button>

                    </div>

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

export default ProjectManager;
