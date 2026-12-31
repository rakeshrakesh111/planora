import React, { useState } from "react";
import { Clock3, Sparkles } from "lucide-react";
import { request } from "../../api";

const today = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const addDays = (value, days) => {
  const date = new Date(value + "T12:00:00");
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

function PlannerEmpty({ title, text }) {
  return <div className="empty"><div className="empty-icon"><Clock3 size={20}/></div><b>{title}</b><p>{text}</p></div>;
}

export default function StudyPlannerPage({ data, reload }) {
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(today());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [busySession, setBusySession] = useState(null);
  const minimum = today();
  const maximum = addDays(start, 30);
  const invalidRange = start < minimum || end < start || end > maximum;

  function changeStart(value) {
    setStart(value);
    if (end < value) setEnd(value);
    if (end > addDays(value, 30)) setEnd(addDays(value, 30));
  }

  async function generate() {
    if (invalidRange) {
      setMessage("Choose a future date range of no more than 31 days.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await request("/api/planner/generate", "POST", {
        start_date: start,
        end_date: end,
        day_start: "08:00",
        day_end: "21:00",
        max_session_minutes: 60,
        break_minutes: 10,
      });
      setMessage(`Created plan with ${result.session_count} sessions (${result.scheduled_minutes} minutes scheduled).`);
      await reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function status(id, value) {
    setBusySession(id);
    try {
      await request(`/api/planner/sessions/${id}/status`, "PATCH", { status: value });
      await reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusySession(null);
    }
  }

  async function reschedule(id) {
    setBusySession(id);
    try {
      await request(`/api/planner/sessions/${id}/reschedule`, "POST", {});
      setMessage("Missed session rescheduled.");
      await reload();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusySession(null);
    }
  }

  const plans = data.plans;
  const sessions = plans.flatMap(plan => (plan.sessions || []).map(session => ({ ...session, planStart: plan.start_date })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));

  return <section className="study-planner-page">
    <div className="page-heading planner-heading">
      <div><div className="eyebrow">PLAN WITH PURPOSE</div><h1>Smart study planner</h1><p className="muted">Build sessions around classes, revisions, and your pending tasks.</p></div>
      <span className="ai-pill"><Sparkles size={15}/> SMART PLANNER</span>
    </div>
    <section className="panel planner-hero planner-generator">
      <div><div className="eyebrow">GENERATE A PLAN</div><h2>Turn open time into focused progress.</h2><p>PLANORA uses your timetable, revision commitments, task priorities, and due dates.</p></div>
      <div className="planner-controls">
        <label>From<input type="date" min={minimum} value={start} onChange={event => changeStart(event.target.value)}/></label>
        <label>Until<input type="date" min={start} max={maximum} value={end} onChange={event => setEnd(event.target.value)}/></label>
        <button className="primary" disabled={busy || invalidRange} onClick={generate}><Sparkles size={17}/>{busy ? "Planning…" : "Generate study plan"}</button>
      </div>
      <div className="planner-message" role="status" aria-live="polite">{message || "Choose up to 31 days. Plans can start today or later."}</div>
    </section>
    <section className="panel list-panel planner-sessions">
      <div className="panel-head"><div><h2>Saved sessions</h2><p>Mark progress or reschedule a missed session.</p></div><span className="count-chip">{sessions.length} sessions</span></div>
      {sessions.length ? sessions.map(session => <div className={`item-row planner-session ${session.status}`} key={session.id}>
        <div className="planner-session-date"><b>{new Date(session.date + "T12:00:00").toLocaleDateString(undefined,{weekday:"short"})}</b><span>{new Date(session.date + "T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span></div><div className="item-main"><b>{session.title}</b><small>{session.start_time}–{session.end_time} · {session.duration_minutes} min · {session.priority || "standard"} priority</small></div>
        <div className="item-actions">
          <span className={`status ${session.status}`}>{session.status.replace("_"," ")}</span>
          {session.status === "planned" && <><button className="small-action" disabled={busySession === session.id} onClick={() => status(session.id, "completed")}>{busySession === session.id ? "Saving…" : "Complete"}</button><button className="delete-btn" disabled={busySession === session.id} onClick={() => status(session.id, "missed")}>Missed</button></>}
          {session.status === "missed" && <button className="small-action" disabled={busySession === session.id} onClick={() => reschedule(session.id)}>{busySession === session.id ? "Rescheduling…" : "Reschedule"}</button>}
        </div>
      </div>) : <PlannerEmpty title="Your plan is waiting" text="Add tasks and timetable entries, then generate your first plan."/>}
    </section>
  </section>;
}
