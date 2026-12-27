import { NavLink, Outlet, useNavigate } from "react-router-dom";
import "./AdminLayout.css";

function AdminLayout() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("adminToken");
    navigate("/admin/login");
  }

  const menuItems = [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: "📊",
    },
    {
      label: "Profile",
      path: "/admin/profile",
      icon: "👤",
    },
    {
      label: "Projects",
      path: "/admin/projects",
      icon: "💼",
    },
    {
      label: "Skills",
      path: "/admin/skills",
      icon: "⚡",
    },
    {
      label: "Messages",
      path: "/admin/messages",
      icon: "✉️",
    },
    {
      label: "Settings",
      path: "/admin/settings",
      icon: "⚙️",
    },
  ];

  return (
    <div className="admin-layout">

      {/* ==========================================
          SIDEBAR
      ========================================== */}

      <aside className="admin-sidebar">

        {/* Logo / Brand */}

        <div className="admin-brand">
          <div className="admin-brand-logo">
            SD
          </div>

          <div>
            <h2>Portfolio</h2>
            <span>Admin Panel</span>
          </div>
        </div>

        {/* Navigation */}

        <nav className="admin-navigation">

          <p className="navigation-title">
            MAIN MENU
          </p>

          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `admin-nav-link ${
                  isActive ? "active" : ""
                }`
              }
            >
              <span className="nav-icon">
                {item.icon}
              </span>

              <span>
                {item.label}
              </span>
            </NavLink>
          ))}

        </nav>

        {/* Sidebar Bottom */}

        <div className="sidebar-bottom">

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>

        </div>

      </aside>

      {/* ==========================================
          MAIN CONTENT
      ========================================== */}

      <main className="admin-main">

        <div className="admin-topbar">

          <div>
            <span className="admin-page-label">
              ADMINISTRATION
            </span>
          </div>

          <div className="admin-user">
            <div className="admin-user-avatar">
              S
            </div>

            <div>
              <strong>Administrator</strong>
              <span>Portfolio Manager</span>
            </div>
          </div>

        </div>

        <div className="admin-content">
          <Outlet />
        </div>

      </main>

    </div>
  );
}

export default AdminLayout;