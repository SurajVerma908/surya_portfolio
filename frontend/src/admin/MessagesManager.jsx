import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./CollectionManager.css";

function formatReceivedAt(value) {
  if (!value) return { date: "Date unavailable", iso: undefined };
  const date = new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return { date: value, iso: undefined };
  return {
    date: new Intl.DateTimeFormat(undefined, { weekday: "long", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date),
    iso: date.toISOString(),
  };
}

function MessageBody({ message }) {
  const [expanded, setExpanded] = useState(false);
  const needsToggle = (message || "").length > 260 || (message || "").split("\n").length > 4;
  return <>
    <p className={`message-body ${needsToggle && !expanded ? "message-body-collapsed" : ""}`}>{message}</p>
    {needsToggle ? <button type="button" className="message-read-more" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>{expanded ? "Show less" : "Read more"}<span aria-hidden="true">{expanded ? " ↑" : " ↓"}</span></button> : null}
  </>;
}

export default function MessagesManager() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingReadId, setSavingReadId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replySendingId, setReplySendingId] = useState(null);
  const [replyFeedback, setReplyFeedback] = useState({});

  const loadMessages = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get("/messages");
      const incoming = response.data?.data || [];
      setMessages((current) => incoming.map((fresh) => {
        const local = current.find((item) => item.id === fresh.id);
        return local?.status === "read" && fresh.status !== "read"
          ? { ...fresh, status: "read", read_at: local.read_at || fresh.read_at }
          : fresh;
      }));
      setError("");
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login");
        return;
      }
      setError(requestError.response?.data?.message || "Could not load messages.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadMessages();
    const refresh = window.setInterval(() => loadMessages({ silent: true }), 15000);
    return () => window.clearInterval(refresh);
  }, [loadMessages]);

  async function markRead(message) {
    const clickedAt = new Date().toISOString();
    setMessages((current) => current.map((item) => item.id === message.id ? { ...item, status: "read", read_at: item.read_at || clickedAt } : item));
    setSavingReadId(message.id);
    setError("");
    try {
      const response = await api.put(`/messages/${message.id}/read`);
      if (response.data?.success === false) throw new Error(response.data?.message || "Could not save the read status.");
      const savedMessage = response.data?.data || {};
      const readAt = savedMessage.read_at || response.data?.readAt || clickedAt;
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, ...savedMessage, status: "read", read_at: readAt } : item));
    } catch (requestError) {
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, status: message.status, read_at: message.read_at || null } : item));
      setError(requestError.response?.data?.message || requestError.message || "Could not update this message.");
    } finally {
      setSavingReadId(null);
    }
  }

  async function remove(message) {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return;
    try {
      await api.delete(`/messages/${message.id}`);
      setMessages((current) => current.filter((item) => item.id !== message.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete this message.");
    }
  }

  async function sendEmailReply(message) {
    const reply = (replyDrafts[message.id] || "").trim();
    if (!reply) return;
    setReplySendingId(message.id);
    setReplyFeedback((current) => ({ ...current, [message.id]: "" }));
    try {
      await api.post(`/messages/${message.id}/reply`, { reply });
      setReplyDrafts((current) => ({ ...current, [message.id]: "" }));
      setReplyFeedback((current) => ({ ...current, [message.id]: "Reply email sent." }));
    } catch (requestError) {
      setReplyFeedback((current) => ({ ...current, [message.id]: requestError.response?.data?.message || "Could not send this reply." }));
    } finally {
      setReplySendingId(null);
    }
  }

  return <main className="collection-manager">
    <header className="collection-manager-header"><div><span>INBOX</span><h1>Messages</h1><p>Messages sent through your portfolio contact form.</p></div><button type="button" onClick={() => navigate("/admin/dashboard")}>← Dashboard</button></header>
    {error ? <p className="collection-notice error" role="alert">{error}</p> : null}
    <section className="collection-records message-list">
      {loading ? <p className="collection-empty">Loading messages...</p> : messages.length ? messages.map((message) => {
        const received = formatReceivedAt(message.created_at);
        return <article className={`collection-record ${message.status === "unread" ? "message-unread" : ""}`} key={message.id}>
          <div className="message-content"><div className="message-heading"><h2>{message.subject || "Message"}</h2><div className="message-time-details"><span>Received</span><time dateTime={received.iso}>{received.date}</time></div></div><section className="message-sender-details" aria-label="Sender details"><div><span>Name</span><strong>{message.name}</strong></div><div><span>Email</span><a href={`mailto:${message.email}`}>{message.email}</a></div><div><span>Phone</span>{message.phone ? <a href={`tel:${message.phone}`}>{message.phone}</a> : <strong>Not provided</strong>}</div></section><MessageBody message={message.message} /><section className="message-reply-box"><label htmlFor={`message-reply-${message.id}`}>Reply to {message.name}</label><textarea id={`message-reply-${message.id}`} rows="4" value={replyDrafts[message.id] || ""} onChange={(event) => setReplyDrafts((current) => ({ ...current, [message.id]: event.target.value }))} placeholder="Write your reply..."/><div><button type="button" disabled={!(replyDrafts[message.id] || "").trim() || replySendingId === message.id} onClick={() => sendEmailReply(message)}>{replySendingId === message.id ? "Sending..." : "Send reply"}</button>{replyFeedback[message.id] ? <small role="status" className={replyFeedback[message.id] === "Reply email sent." ? "reply-success" : "reply-error"}>{replyFeedback[message.id]}</small> : null}</div></section><div className="message-reading-details"><span className={`message-status ${message.status === "unread" ? "unread" : "read"}`}>{message.status === "unread" ? "Unread" : "Read"}</span>{message.status === "read" ? <small className="message-read-at"><strong>Marked as read</strong><time dateTime={formatReceivedAt(message.read_at).iso}>{message.read_at ? formatReceivedAt(message.read_at).date : "Timestamp unavailable"}</time></small> : null}</div></div>
          <div className="collection-record-actions">{message.status !== "read" || !message.read_at ? <button type="button" disabled={savingReadId === message.id} onClick={() => markRead(message)}>{savingReadId === message.id ? "Saving..." : "Mark as read"}</button> : null}<button type="button" className="danger" onClick={() => remove(message)}>Delete</button></div>
        </article>;
      }) : <p className="collection-empty">No messages yet.</p>}
    </section>
  </main>;
}
