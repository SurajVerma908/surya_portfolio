import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import PasswordField from "../components/PasswordField";

export default function PasswordReset() {
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  async function resetPassword(event) {
    event.preventDefault();
    setNotice({ type: "", text: "" });
    if (newPassword !== confirmPassword) {
      setNotice({ type: "error", text: "The new passwords do not match." });
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/password-reset", { email, resetToken, newPassword });
      setNotice({ type: "success", text: response.data.message || "Password reset. You can sign in now." });
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Could not reset the password." });
    } finally {
      setLoading(false);
    }
  }

  return <div className="login-page">
    <main className="login-card">
      <div className="login-header"><h1>Reset admin password</h1><p>Use your backend recovery key to set a new password.</p></div>
      <form onSubmit={resetPassword}>
        <div className="form-group"><label htmlFor="reset-email">Admin email</label><input id="reset-email" type="email" name="username" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
        <div className="form-group"><label htmlFor="reset-key">Recovery key</label><PasswordField id="reset-key" name="recovery-key" autoComplete="off" value={resetToken} onChange={(event) => setResetToken(event.target.value)} required /></div>
        <div className="form-group"><label htmlFor="new-password">New password</label><PasswordField id="new-password" name="new-password" autoComplete="new-password" minLength="8" maxLength="128" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></div>
        <div className="form-group"><label htmlFor="confirm-password">Confirm new password</label><PasswordField id="confirm-password" name="confirm-password" autoComplete="new-password" minLength="8" maxLength="128" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></div>
        {notice.text ? <p className={`login-reset-notice ${notice.type}`} role="status">{notice.text}</p> : null}
        <button type="submit" className="login-button" disabled={loading}>{loading ? "Resetting…" : "Reset password"}</button>
      </form>
      <div className="login-footer"><Link to="/admin/login">Back to admin login</Link></div>
    </main>
  </div>;
}
