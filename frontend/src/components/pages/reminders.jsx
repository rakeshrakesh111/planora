import React, { useState } from "react";
import { BellRing, CalendarClock, ClipboardList, GraduationCap, RefreshCw, Sparkles } from "lucide-react";

const icons = { task: ClipboardList, exam: GraduationCap, revision: RefreshCw, study: Sparkles };

export default function RemindersPage({ reminders, onRefresh, onNavigate }) {
  const items = reminders?.items || [];
  const overdue = reminders?.overdue || 0;
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    setMessage("");
    try {
      const refreshed = await onRefresh();
      setMessage(refreshed === false ? "Some workspace data could not be refreshed. Check the page alert and try again." : "Reminders refreshed.");
    } catch (error) {
      setMessage(error.message || "Could not refresh reminders.");
    } finally {
      setRefreshing(false);
    }
  }

  return <section>
    <div className="page-heading"><div><div className="eyebrow">STAY A STEP AHEAD</div><h1>Reminders</h1><p className="muted">Upcoming deadlines, exams, revision blocks, and planned study sessions.</p></div><button className="small-action reminder-refresh" onClick={refresh} disabled={refreshing}><RefreshCw size={15}/> {refreshing ? "Refreshing…" : "Refresh"}</button></div>
    {message && <p className="muted" role="status" aria-live="polite">{message}</p>}
    <div className="stat-grid reminder-stats">
      <article className="stat-card"><div className="stat-icon violet"><BellRing size={19}/></div><div><strong>{items.length}</strong><small>Upcoming reminders</small></div></article>
      <article className="stat-card"><div className="stat-icon amber"><CalendarClock size={19}/></div><div><strong>{overdue}</strong><small>Overdue tasks</small></div></article>
      <article className="stat-card"><div className="stat-icon blue"><CalendarClock size={19}/></div><div><strong>14 days</strong><small>Reminder window</small></div></article>
    </div>
    <section className="panel reminder-panel"><div className="panel-head"><div><h2>Your reminder inbox</h2><p>Sorted with overdue work first, then by date and time.</p></div><span className="count-chip">{items.length} items</span></div>
      {items.length ? <div className="reminder-list">{items.map(item => { const Icon = icons[item.kind] || BellRing; return <article className={`reminder-item ${item.state}`} key={item.id}><div className="reminder-icon"><Icon size={18}/></div><div className="reminder-copy"><div className="reminder-title-line"><b>{item.title}</b><span className={`priority-label ${item.priority}`}>{item.state === "overdue" ? "Overdue" : item.priority}</span></div><p>{item.message}</p><small>{new Date(item.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}{item.time ? " · " + item.time : ""}</small></div><button className="small-action" onClick={() => onNavigate(item.href)}>Open</button></article>; })}</div> : <div className="empty reminder-empty"><div className="empty-icon"><BellRing size={20}/></div><b>You’re all caught up</b><p>No deadlines or scheduled sessions in the next 14 days. Add tasks, exams, or study sessions and they’ll appear here.</p></div>}
    </section>
  </section>;
}
