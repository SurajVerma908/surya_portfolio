import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import PasswordField from "../components/PasswordField";
import "./CollectionManager.css";

export default function AccountSettings() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    api.get("/auth/account")
      .then((response) => {
        if (active) setEmail(response.data?.admin?.email || "");
      })
      .catch((error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem("adminToken");
          localStorage.removeItem("admin");
          navigate("/admin/login", { replace: true });
          return;
        }
        if (active) setNotice({ type: "error", text: error.response?.data?.message || "Could not load your admin account." });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [navigate]);

  async function saveAccount(event) {
    event.preventDefault();
    setNotice({ type: "", text: "" });
    if (newPassword && newPassword !== confirmPassword) {
      setNotice({ type: "error", text: "The new passwords do not match." });
      return;
    }

    setSaving(true);
    try {
      const response = await api.put("/auth/account", { email, currentPassword, newPassword });
      localStorage.setItem("adminToken", response.data.token);
      localStorage.setItem("admin", JSON.stringify(response.data.admin));
      setEmail(response.data.admin.email);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice({ type: "success", text: response.data.message || "Admin account updated." });
    } catch (error) {
      if (error.response?.status === 401 && error.response?.data?.message === "Invalid or expired token") {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login", { replace: true });
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || "Could not update your admin account." });
    } finally {
      setSaving(false);
    }
  }

  return <main className="collection-manager admin-account-page">
    <header className="collection-manager-header"><div><span>ADMIN ACCESS</span><h1>Account settings</h1><p>Update the email and password used to sign in.</p></div><button type="button" onClick={() => navigate("/admin/dashboard")}>Back to dashboard</button></header>
    {notice.text ? <p className={`collection-notice ${notice.type}`} role="status">{notice.text}</p> : null}
    <form className="collection-editor admin-account-form" onSubmit={saveAccount}>
      <h2>Login details</h2>
      {loading ? <p className="collection-empty" role="status">Loading account…</p> : <>
        <label>Admin email<input type="email" name="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Current password<PasswordField name="current-password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
        <p className="admin-account-help">Enter your current password to save your email or reset your password.</p>
        <label>New password <span>(leave blank to keep the current password)</span><PasswordField name="new-password" autoComplete="new-password" minLength="8" maxLength="128" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
        <label>Confirm new password<PasswordField name="confirm-password" autoComplete="new-password" minLength="8" maxLength="128" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required={Boolean(newPassword)} /></label>
        <div className="collection-form-actions"><button type="submit" disabled={saving || loading}>{saving ? "Saving…" : "Save account changes"}</button></div>
      </>}
    </form>
  </main>;
}
