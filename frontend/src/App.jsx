import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { Component, lazy, Suspense } from "react";

import { AnimatePresence } from "framer-motion";
import ProtectedRoute from "./admin/ProtectedRoute";
import VisitorTracker from "./components/VisitorTracker";
import Seo from "./components/Seo";
import "./SiteStates.css";

const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Project = lazy(() => import("./pages/Project"));
const PortfolioPage = lazy(() => import("./pages/PortfolioPage"));
const Login = lazy(() => import("./admin/Login"));
const PasswordReset = lazy(() => import("./admin/PasswordReset"));
const Dashboard = lazy(() => import("./admin/Dashboard"));
const ProfileManager = lazy(() => import("./admin/ProfileManager"));
const ProjectManager = lazy(() => import("./admin/ProjectManager"));
const SkillsManager = lazy(() => import("./admin/SkillsManager"));
const CollectionManager = lazy(() => import("./admin/CollectionManager"));
const MessagesManager = lazy(() => import("./admin/MessagesManager"));
const SettingsManager = lazy(() => import("./admin/SettingsManager"));
const AccountSettings = lazy(() => import("./admin/AccountSettings"));
const LibraryManager = lazy(() => import("./admin/LibraryManager"));
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const GalleryPage = lazy(() => import("./pages/GalleryPage"));
const GalleryManager = lazy(() => import("./admin/GalleryManager"));
const CustomPage = lazy(() => import("./pages/CustomPage"));
const PagesMenuManager = lazy(() => import("./admin/PagesMenuManager"));
const PageContentManager = lazy(() => import("./admin/PageContentManager"));
const NotFound = lazy(() => import("./pages/NotFound"));

class RouteErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <main className="route-error" role="alert"><p>Something went wrong while opening this page.</p><button type="button" onClick={() => window.location.reload()}>Reload page</button></main>;
    }
    return this.props.children;
  }
}

function RouteLoading() {
  return <div className="cinematic-loading" role="status"><div className="loading-ring" /><p>Loading page…</p></div>;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <RouteErrorBoundary>
    <Suspense fallback={<RouteLoading />}>
      <AnimatePresence mode="wait">
        <Routes
          location={location}
          key={location.pathname}
        >
        {/* Public Portfolio */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/pages/:slug" element={<CustomPage />} />
        
        {/* Admin */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="/admin/login"
          element={<Login />}
        />
        <Route path="/admin/reset-password" element={<PasswordReset />} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute>
              <ProfileManager />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/projects"
          element={
            <ProtectedRoute>
              <ProjectManager />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/skills"
          element={
            <ProtectedRoute>
              <SkillsManager />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/education" element={<ProtectedRoute><CollectionManager collection="education" /></ProtectedRoute>} />
        <Route path="/admin/experience" element={<ProtectedRoute><CollectionManager collection="experience" /></ProtectedRoute>} />
        <Route path="/admin/services" element={<ProtectedRoute><CollectionManager collection="services" /></ProtectedRoute>} />
        <Route path="/admin/social-links" element={<ProtectedRoute><CollectionManager collection="social-links" /></ProtectedRoute>} />
        <Route path="/admin/messages" element={<ProtectedRoute><MessagesManager /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute><SettingsManager /></ProtectedRoute>} />
        <Route path="/admin/pages-menu" element={<ProtectedRoute><PagesMenuManager /></ProtectedRoute>} />
        <Route path="/admin/page-content" element={<ProtectedRoute><PageContentManager /></ProtectedRoute>} />
        <Route path="/admin/account" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />
        <Route path="/admin/library" element={<ProtectedRoute><LibraryManager /></ProtectedRoute>} />
        <Route path="/admin/gallery" element={<ProtectedRoute><GalleryManager /></ProtectedRoute>} />

        {/* Public portfolio sections */}
        <Route path="/skills" element={<PortfolioPage section="skills" />} />
        <Route path="/education" element={<PortfolioPage section="education" />} />
        <Route path="/experience" element={<PortfolioPage section="experience" />} />
        <Route path="/projects" element={<Project />} />
        <Route path="/services" element={<PortfolioPage section="services" />} />
        <Route path="/contact" element={<PortfolioPage section="contact" />} />
        <Route path="*" element={<NotFound />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
    </RouteErrorBoundary>
  );
}

function App() {
  return (
    <BrowserRouter>
      <VisitorTracker />
      <Seo />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
