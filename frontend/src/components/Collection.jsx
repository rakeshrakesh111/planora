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
  const [actionId, setActionId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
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
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const body = { ...form };
      for (const [key, , type] of fields) {
        if (body[key] === "" && nullableFields.has(key)) body[key] = null;
        if (type === "number" && body[key] !== undefined && body[key] !== "") body[key] = Number(body[key]);
      }
      if (taskMode) {
        body.estimated_minutes = Number(body.estimated_minutes || 30);
        body.priority = body.priority || "medium";
      }
      if (body.subject_id !== undefined && body.subject_id !== null && body.subject_id !== "") body.subject_id = Number(body.subject_id);
      if (body.duration_minutes !== undefined && body.duration_minutes !== "") body.duration_minutes = Number(body.duration_minutes);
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
      setMessage(err.message || "Could not save this item.");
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
    if (busy || actionId !== null || !window.confirm("Delete this item?")) return;
    setActionId(id);
    setMessage("");
    try {
      await request(`${endpoint}/${id}`, "DELETE");
      await reload();
      setMessage("Item deleted successfully.");
    } catch (err) {
      setMessage(err.message || "Could not delete this item.");
    } finally {
      setActionId(null);
    }
  }

  async function toggleTask(item) {
    if (busy || actionId !== null) return;
    setActionId(item.id);
    setMessage("");
    try {
      await request(`${endpoint}/${item.id}`, "PATCH", {
        status: item.status === "completed" ? "pending" : "completed",
      });
      await reload();
      setMessage(item.status === "completed" ? "Task reopened." : "Task marked completed.");
    } catch (err) {
      setMessage(err.message || "Could not update task.");
    } finally {
      setActionId(null);
    }
  }

  async function refresh() {
    if (refreshing || busy || actionId !== null) return;
    setRefreshing(true);
    setMessage("");
    try {
      const refreshed = await reload();
      if (refreshed === false) throw new Error("Some workspace data could not be loaded. Check the connection and try again.");
      setMessage("List refreshed.");
    } catch (err) {
      setMessage(err.message || "Could not refresh this list.");
    } finally {
      setRefreshing(false);
    }
  }

  return <section className={`collection-page ${taskMode ? "tasks-page" : title === "Subjects" ? "subjects-page" : title === "Syllabus" ? "syllabus-page" : title === "Revision" ? "revision-page" : title === "Exams" ? "exams-page" : title === "Targets" ? "targets-page" : ""}`}>
    <div className="page-heading collection-heading">
      <div><div className="eyebrow">YOUR WORKSPACE</div><h1>{title}</h1><p className="muted">{subtitle}</p></div>
      <span className="count-chip">{data.length} {data.length === 1 ? "item" : "items"} saved</span>
    </div>
    <div className="manage-layout">
      <section className="panel form-panel collection-editor">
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
            <button className="primary" disabled={busy || actionId !== null}>{busy ? "Saving…" : editId ? "Update " + singular : "Save " + singular}</button>
            {editId && <button type="button" className="small-action" disabled={busy} onClick={cancelEdit}>Cancel edit</button>}
          </div>
          {message && <div className={message.toLowerCase().includes("successfully") || message.endsWith("refreshed.") || message.endsWith("completed.") || message.endsWith("reopened.") ? "success-text" : "alert"} role="status" aria-live="polite">{message}</div>}
        </form>
      </section>
      <section className="panel list-panel collection-list">
        <div className="panel-head"><div><h2>Saved {title.toLowerCase()}</h2><p>Your data, stored in your account</p></div><button className="icon-btn" onClick={refresh} disabled={refreshing || busy || actionId !== null} title="Refresh" aria-label={`Refresh ${title.toLowerCase()}`}><RefreshCw size={17}/></button></div>
        <div className="collection-tools"><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}…`} aria-label={`Search ${title.toLowerCase()}`}/>{taskMode && <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter tasks by status"><option value="all">All statuses</option><option value="pending">Pending</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>}<span aria-live="polite">{visibleData.length} shown</span></div>
        {visibleData.length ? visibleData.map(item => <div className={`item-row collection-item ${taskMode ? "task-item" : "subject-item"} ${item.status || ""}`} key={item.id}>
          <div className="item-main">
            <b>{item.title || item.name || "Class"}</b>
            <small>{item.subject_id && subjects.find(subject => subject.id === item.subject_id) ? subjects.find(subject => subject.id === item.subject_id).name + " · " : ""}{item.due_date ? `Due ${item.due_date}` : item.exam_date ? `Exam ${item.exam_date}` : item.target_date ? `Target ${item.target_date}` : item.scheduled_for || item.location || item.code || (item.day_of_week !== undefined ? labelDay[(item.day_of_week + 1) % 7] : "")}{item.start_time ? ` · ${item.start_time}–${item.end_time}` : ""}{item.estimated_minutes ? ` · ${item.estimated_minutes} min` : ""}{item.duration_minutes ? ` · ${item.duration_minutes} min` : ""}{item.exam_type ? ` · ${item.exam_type}` : ""}{item.status && !taskMode ? ` · ${item.status.replaceAll("_"," ")}` : ""}{item.priority ? ` · ${item.priority} priority` : ""}{item.progress !== undefined && item.progress !== null ? ` · ${item.progress}% complete` : ""}</small>
          </div>
          <div className="item-actions">
            <button className="small-action" disabled={busy || actionId !== null} onClick={() => edit(item)} aria-label={`Edit ${item.title || item.name || "item"}`}>Edit</button>
            {taskMode && <button className={item.status === "completed" ? "status completed" : "small-action"} disabled={busy || actionId !== null} onClick={() => toggleTask(item)}>{actionId === item.id ? "Updating…" : item.status === "completed" ? "Completed" : "Mark done"}</button>}
            <button className="delete-btn" disabled={busy || actionId !== null} onClick={() => remove(item.id)} aria-label={`Delete ${item.title || item.name || "item"}`}>{actionId === item.id ? "Working…" : "Delete"}</button>
          </div>
        </div>) : <Empty title={data.length ? "No matching items" : `No ${title.toLowerCase()} yet`} text={data.length ? "Try another search or status filter." : "Use the form to add your first one."}/>}
      </section>
    </div>
  </section>;
}
