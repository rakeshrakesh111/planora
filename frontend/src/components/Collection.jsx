import React, { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { request } from "../api";

const labelDay = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const nullableFields = new Set(["code", "location", "description", "due_date", "target_date", "subject_id"]);
const singularLabels = { Subjects: "Subject", Tasks: "Task", Timetable: "Class", Syllabus: "Topic", Revision: "Revision plan", Exams: "Exam", Targets: "Target" };

function Empty({ title, text }) {
  return <div className="empty"><b>{title}</b><p>{text}</p></div>;
}

export default function Collection({ title, subtitle, endpoint, data, fields, reload, taskMode, timetableMode, subjects = [] }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const singular = singularLabels[title] || title.replace(/s$/, "");
  const visibleData = data.filter(item => {
    const text = [item.title, item.name, item.code, item.description, item.status, item.priority].filter(Boolean).join(" ").toLowerCase();
    return text.includes(search.trim().toLowerCase()) && (!taskMode || statusFilter === "all" || item.status === statusFilter);
  });

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const body = { ...form };

      for (const [key, , type] of fields) {
        if (body[key] === "" && nullableFields.has(key)) body[key] = null;
        if (type === "number" && body[key] !== undefined && body[key] !== "") {
          body[key] = Number(body[key]);
        }
      }

      if (taskMode) {
        body.estimated_minutes = Number(body.estimated_minutes || 30);
        body.priority = body.priority || "medium";
      }
      if (body.subject_id !== undefined && body.subject_id !== null && body.subject_id !== "") {
        body.subject_id = Number(body.subject_id);
      }
      if (body.duration_minutes !== undefined && body.duration_minutes !== "") {
        body.duration_minutes = Number(body.duration_minutes);
      }
      if (timetableMode) {
        body.day_of_week = Number(body.day_of_week);
        if (!body.start_time || !body.end_time) throw new Error("Enter both class times.");
      }

      await request(editId ? `${endpoint}/${editId}` : endpoint, editId ? "PATCH" : "POST", body);
      setForm({});
      setEditId(null);
      setMessage(editId ? "Changes updated successfully." : "Saved successfully.");
      await reload();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  function edit(item) {
    const values = {};
    fields.forEach(([key]) => { values[key] = item[key] ?? ""; });
    setForm(values);
    setEditId(item.id);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setForm({});
    setEditId(null);
    setMessage("");
  }

  async function remove(id) {
    if (!window.confirm("Delete this item?")) return;
    try {
      await request(`${endpoint}/${id}`, "DELETE");
      await reload();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function toggleTask(item) {
    try {
      await request(`${endpoint}/${item.id}`, "PATCH", {
        status: item.status === "completed" ? "pending" : "completed",
      });
      await reload();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">YOUR WORKSPACE</div><h1>{title}</h1><p className="muted">{subtitle}</p></div>
      <span className="count-chip">{data.length} saved</span>
    </div>
    <div className="manage-layout">
      <section className="panel form-panel">
        <h2><Plus size={18}/> {editId ? "Edit" : "Add"} {singular}</h2>
        <form onSubmit={add} className="stack-form">
          {fields.map(([key, label, type]) => <label key={key}>{label}
            {type === "day" ? <select required value={form[key] ?? ""} onChange={e => setForm({ ...form, [key]: e.target.value })}>
              <option value="">Choose day</option>
              {labelDay.map((day, i) => <option value={(i + 6) % 7} key={day}>{day}</option>)}
            </select> : type === "subject" || type === "subjectOptional" ? <select required={type === "subject"} value={form[key] ?? ""} onChange={e => setForm({ ...form, [key]: e.target.value })}>
              <option value="">Choose subject{type === "subjectOptional" ? " (optional)" : ""}</option>
              {subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select> : type === "topicStatus" ? <select value={form[key] || "not_started"} onChange={e => setForm({ ...form, [key]: e.target.value })}>
              <option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
            </select> : type === "priority" ? <select value={form[key] || "medium"} onChange={e => setForm({ ...form, [key]: e.target.value })}>
              <option>low</option><option>medium</option><option>high</option><option>urgent</option>
            </select> : <input
              required={["title", "name", "start_time", "end_time", "exam_date", "scheduled_for"].includes(key)}
              type={type}
              min={type === "number" ? 1 : undefined}
              value={form[key] ?? (key === "estimated_minutes" ? 60 : "")}
              onChange={e => setForm({ ...form, [key]: e.target.value })}
            />}
          </label>)}
          <div className="collection-form-actions">
            <button className="primary" disabled={busy}>{busy ? "Saving…" : editId ? "Update " + singular : "Save " + singular}</button>
            {editId && <button type="button" className="small-action" onClick={cancelEdit}>Cancel edit</button>}
          </div>
          {message && <div className={message.includes("successfully") ? "success-text" : "alert"} role="status">{message}</div>}
        </form>
      </section>
      <section className="panel list-panel">
        <div className="panel-head"><div><h2>Saved {title.toLowerCase()}</h2><p>Your data, stored in your account</p></div><button className="icon-btn" onClick={reload} title="Refresh"><RefreshCw size={17}/></button></div>
        <div className="collection-tools"><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}…`} aria-label={`Search ${title.toLowerCase()}`}/>{taskMode && <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter tasks by status"><option value="all">All statuses</option><option value="pending">Pending</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>}<span aria-live="polite">{visibleData.length} shown</span></div>
        {visibleData.length ? visibleData.map(item => <div className="item-row" key={item.id}>
          <div className="item-main">
            <b>{item.title || item.name || "Class"}</b>
            <small>{item.due_date || item.exam_date || item.target_date || item.scheduled_for || item.location || item.code || item.status || (item.day_of_week !== undefined ? labelDay[(item.day_of_week + 1) % 7] : "")}{item.start_time ? ` · ${item.start_time}–${item.end_time}` : ""}{item.estimated_minutes ? ` · ${item.estimated_minutes} min` : ""}</small>
          </div>
          <div className="item-actions">
            <button className="small-action" onClick={() => edit(item)} aria-label={`Edit ${item.title || item.name || "item"}`}>Edit</button>
            {taskMode && <button className={item.status === "completed" ? "status completed" : "small-action"} onClick={() => toggleTask(item)}>{item.status === "completed" ? "Completed" : "Mark done"}</button>}
            <button className="delete-btn" onClick={() => remove(item.id)} aria-label={`Delete ${item.title || item.name || "item"}`}>Delete</button>
          </div>
        </div>) : <Empty title={data.length ? "No matching items" : `No ${title.toLowerCase()} yet`} text={data.length ? "Try another search or status filter." : "Use the form to add your first one."}/>}
      </section>
    </div>
  </>;
}
