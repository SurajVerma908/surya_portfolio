import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import PasswordField from "../components/PasswordField";

function Login() {
  const navigate = useNavigate();
  const loginFormRef = useRef(null);

  const [email, setEmail] = useState(() => localStorage.getItem("adminRememberedEmail") || "");
  const [rememberEmail, setRememberEmail] = useState(() => localStorage.getItem("adminRememberLogin") === "true" || Boolean(localStorage.getItem("adminRememberedEmail")));
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadSavedCredential() {
      if (localStorage.getItem("adminRememberLogin") !== "true" || !navigator.credentials?.get) return;
      try {
        const credential = await navigator.credentials.get({ password: true, mediation: "optional" });
        if (active && credential && typeof credential.password === "string") {
          setEmail(credential.id || localStorage.getItem("adminRememberedEmail") || "");
          setPassword(credential.password);
          setRememberEmail(true);
        }
      } catch {
        // Browser-managed autofill can still fill the form when this API is unavailable.
      }
    }
    loadSavedCredential();
    return () => { active = false; };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      if (response.data.success) {
        if (rememberEmail) {
          localStorage.setItem("adminRememberedEmail", email.trim());
          localStorage.setItem("adminRememberLogin", "true");
        } else {
          localStorage.removeItem("adminRememberedEmail");
          localStorage.removeItem("adminRememberLogin");
        }

        if (rememberEmail && window.PasswordCredential && navigator.credentials?.store && loginFormRef.current) {
          try {
            let credential;
            try {
              credential = new window.PasswordCredential(loginFormRef.current);
            } catch {
              credential = new window.PasswordCredential({
                id: email.trim(),
                name: response.data.admin?.name || email.trim(),
                password,
              });
            }
            await navigator.credentials.store(credential);
          } catch {
            // The browser password manager may be unavailable or the user may dismiss its prompt.
          }
        }

        localStorage.setItem(
          "adminToken",
          response.data.token
        );

        localStorage.setItem(
          "admin",
          JSON.stringify(response.data.admin)
        );

        navigate("/admin/dashboard");
      }
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-card">

        <div className="login-header">
          <h1>Admin Login</h1>
          <p>Sign in to manage your portfolio</p>
        </div>

        <form id="admin-login-form" ref={loginFormRef} onSubmit={handleLogin} autoComplete="on">

          <div className="form-group">
            <label htmlFor="admin-email">Email</label>

            <input
              type="email"
              id="admin-email"
              name="id"
              autoComplete="username"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Password</label>

            <PasswordField
              id="admin-password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              showToggleOnManualEntry
              required
            />
          </div>

          <p className="login-password-manager-hint">Uses your browser’s password manager; support depends on your browser.</p>

          <label className="login-remember-email" htmlFor="remember-admin-email">
            <input id="remember-admin-email" type="checkbox" checked={rememberEmail} onChange={(event) => setRememberEmail(event.target.checked)} />
            Remember my email and password
          </label>

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Login"}
          </button>

        </form>

        <div className="login-footer login-footer-links">
          <Link to="/admin/reset-password">Forgot password?</Link>
          <Link to="/">
            ← Back to Portfolio
          </Link>
        </div>

      </div>

    </div>
  );
}

export default Login;
