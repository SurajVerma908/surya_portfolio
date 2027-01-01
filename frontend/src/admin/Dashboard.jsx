import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

function Dashboard() {
  const navigate = useNavigate();

  const [admin] = useState(() => {
    const savedAdmin = localStorage.getItem("admin");
    return savedAdmin ? JSON.parse(savedAdmin) : null;
  });

  const [stats, setStats] = useState({
    projects: 0,
    messages: 0,
    unreadMessages: 0,
    skills: 0,
    education: 0,
    experience: 0,
    services: 0,
    socialLinks: 0,
    visitors: 0,
    pageViews: 0,
  });

  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia("(max-width: 850px)").matches);
  const [sidebarOpen, setSidebarOpen] = useState(() => !window.matchMedia("(max-width: 850px)").matches);
  const [newMessageAlert, setNewMessageAlert] = useState(0);
  const previousUnread = useRef(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 850px)");
    const handleViewportChange = (event) => {
      setIsMobile(event.matches);
      setSidebarOpen(!event.matches);
    };
    media.addEventListener("change", handleViewportChange);
    return () => media.removeEventListener("change", handleViewportChange);
  }, []);

  useEffect(() => {
    if (!isMobile || !sidebarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, sidebarOpen]);

  const logout = useCallback(() => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("admin");
    navigate("/admin/login");
  }, [navigate]);

  const loadStats = useCallback(async () => {
    try {
      const response = await api.get("/dashboard/stats");

      if (response.data.success) {
        const nextStats = response.data.data;
        if (previousUnread.current !== null && nextStats.unreadMessages > previousUnread.current) {
          setNewMessageAlert(nextStats.unreadMessages - previousUnread.current);
          window.setTimeout(() => setNewMessageAlert(0), 7000);
        }
        previousUnread.current = nextStats.unreadMessages;
        setStats(nextStats);
      }
    } catch (error) {
      console.error("Dashboard error:", error);

      if (error.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    loadStats();
    const poll = window.setInterval(loadStats, 15000);
    return () => window.clearInterval(poll);
  }, [loadStats]);

  return (
    <div className={`dashboard-layout ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

      {isMobile && sidebarOpen ? <button type="button" className="dashboard-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setSidebarOpen(false)} /> : null}

      {/* SIDEBAR */}
      <aside className="dashboard-sidebar" id="admin-sidebar" aria-hidden={isMobile && !sidebarOpen} inert={isMobile && !sidebarOpen}>

        <div className="dashboard-logo">
          <h2>Portfolio</h2>
          <span>Admin Panel</span>
        </div>

        <nav className="dashboard-menu">

          <button
            className="active"
            onClick={() => navigate("/admin/dashboard")}
          >
            🏠 Dashboard
          </button>

          <button
            onClick={() => navigate("/admin/profile")}
          >
            👤 Profile
          </button>

          <button
            onClick={() => navigate("/admin/projects")}
          >
            💼 Projects
          </button>

          <button onClick={() => navigate("/admin/skills")}>
            🛠️ Skills
          </button>

          <button onClick={() => navigate("/admin/education")}>
            🎓 Education
          </button>

          <button onClick={() => navigate("/admin/experience")}>
            💻 Experience
          </button>

          <button onClick={() => navigate("/admin/library")}>
            📚 File Library
          </button>

          <button onClick={() => navigate("/admin/gallery")}>
            🖼️ Photo & Video Gallery
          </button>

          <button onClick={() => navigate("/admin/services")}>
            ⚙️ Services
          </button>

          <button
            onClick={() => navigate("/admin/messages")}
          >
            💬 Messages
          </button>

          <button onClick={() => navigate("/admin/social-links")}>
            🔗 Social Links
          </button>

          <button onClick={() => navigate("/admin/settings")}>
            ⚙️ Settings
          </button>

          <button onClick={() => navigate("/admin/pages-menu")}>
            🧭 Pages & Menu
          </button>

          <button onClick={() => navigate("/admin/page-content")}>
            ✏️ Page Content
          </button>

          <button onClick={() => navigate("/admin/account")}>
            🔐 Account & Password
          </button>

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

        <button
          type="button"
          className="dashboard-sidebar-toggle"
          aria-label={sidebarOpen ? "Collapse admin navigation" : "Open admin navigation"}
          aria-controls="admin-sidebar"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((current) => !current)}
        >
          <span aria-hidden="true">{sidebarOpen && !isMobile ? "‹" : "☰"}</span>
          <span className="dashboard-toggle-label">{sidebarOpen ? "Collapse menu" : "Open menu"}</span>
        </button>

        {/* HEADER */}
        <header className="dashboard-header">

          <div>
            <h1>Dashboard</h1>

            <p>
              Welcome back,{" "}
              <strong>
                {admin?.name || "Admin"}
              </strong>
            </p>
          </div>

          <div className="admin-info">

            <div className="admin-avatar">
              {admin?.name
                ? admin.name.charAt(0).toUpperCase()
                : "A"}
            </div>

            <div>
              <strong>
                {admin?.name || "Administrator"}
              </strong>

              <small>
                {admin?.email || ""}
              </small>
            </div>

          </div>

        </header>


        {/* LOADING */}
        {loading ? (

          <div className="dashboard-loading">
            Loading dashboard...
          </div>

        ) : (

          <>
            {newMessageAlert > 0 ? <button type="button" className="dashboard-new-message-alert" onClick={() => { setNewMessageAlert(0); navigate("/admin/messages"); }} role="status">New message received · {newMessageAlert} unread <span aria-hidden="true">→</span></button> : null}

            {/* STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon">💼</div>
                <div>
                  <span>Projects</span>
                  <h2>{stats.projects}</h2>
                </div>
              </div>


              <div className="stat-card">
                <div className="stat-icon">💬</div>
                <div>
                  <span>Messages</span>
                  <h2>{stats.messages}</h2>

                  {stats.unreadMessages > 0 && (
                    <small>
                      <span className="dashboard-asterisk-alert" aria-hidden="true">✱</span> {stats.unreadMessages} unread
                    </small>
                  )}
                </div>
              </div>


              <div className="stat-card">
                <div className="stat-icon">🛠️</div>
                <div>
                  <span>Skills</span>
                  <h2>{stats.skills}</h2>
                </div>
              </div>


              <div className="stat-card">
                <div className="stat-icon">🎓</div>
                <div>
                  <span>Education</span>
                  <h2>{stats.education}</h2>
                </div>
              </div>


              <div className="stat-card">
                <div className="stat-icon">💻</div>
                <div>
                  <span>Experience</span>
                  <h2>{stats.experience}</h2>
                </div>
              </div>


              <div className="stat-card">
                <div className="stat-icon">⚙️</div>
                <div>
                  <span>Services</span>
                  <h2>{stats.services}</h2>
                </div>
              </div>

              <div className="stat-card visitor-stat-card">
                <div className="stat-icon">↗</div>
                <div>
                  <span>Website visitors</span>
                  <h2>{Number(stats.visitors || 0).toLocaleString()}</h2>
                  <small>{Number(stats.pageViews || 0).toLocaleString()} page views</small>
                </div>
              </div>

            </section>


            {/* QUICK ACTIONS */}
            <section className="dashboard-section">

              <div className="section-heading">
                <h2>Quick Actions</h2>
                <p>
                  Manage your portfolio
                </p>
              </div>

              <div className="quick-actions">

                <button
                  onClick={() =>
                    navigate("/admin/profile")
                  }
                >
                  <span>👤</span>
                  <strong>Edit Profile</strong>
                  <small>
                    Update your personal information
                  </small>
                </button>


                <button
                  onClick={() =>
                    navigate("/admin/projects")
                  }
                >
                  <span>💼</span>
                  <strong>Manage Projects</strong>
                  <small>
                    Add or edit portfolio projects
                  </small>
                </button>

                <button onClick={() => navigate("/admin/library")}>
                  <span>📚</span>
                  <strong>Manage file library</strong>
                  <small>Upload notes, documents, and photos for visitors</small>
                </button>

                <button onClick={() => navigate("/admin/gallery")}>
                  <span>🖼️</span>
                  <strong>Manage photo & video gallery</strong>
                  <small>Create albums and publish photos or videos</small>
                </button>

                <button onClick={() => navigate("/admin/pages-menu")}>
                  <span>🧭</span>
                  <strong>Manage pages & menu</strong>
                  <small>Add or remove public pages and navigation links</small>
                </button>

                <button onClick={() => navigate("/admin/page-content")}>
                  <span>✏️</span>
                  <strong>Edit page sections</strong>
                  <small>Update headings, linked content, and section visibility</small>
                </button>

                <button
                  onClick={() =>
                    navigate("/admin/messages")
                  }
                >
                  <span>💬</span>
                  <strong>View Messages</strong>
                  <small>
                    {stats.unreadMessages} unread messages
                  </small>
                </button>

                <button onClick={() => navigate("/admin/account")}>
                  <span>🔐</span>
                  <strong>Account settings</strong>
                  <small>Change your admin email or reset your password</small>
                </button>

              </div>

            </section>


            {/* DATABASE STATUS */}
            <section className="dashboard-section">

              <div className="section-heading">
                <h2>Database Overview</h2>
                <p>
                  Current portfolio data
                </p>
              </div>

              <div className="system-status">

                <div>
                  <span className="status-dot"></span>
                  SQLite Database
                  <strong>Connected</strong>
                </div>

                <div>
                  <span className="status-dot"></span>
                  Projects
                  <strong>{stats.projects}</strong>
                </div>

                <div>
                  <span className="status-dot"></span>
                  Messages
                  <strong>{stats.messages}</strong>
                </div>

                <div>
                  <span className="status-dot"></span>
                  Social Links
                  <strong>{stats.socialLinks}</strong>
                </div>

              </div>

            </section>

          </>
        )}

      </main>

    </div>
  );
}

export default Dashboard;
