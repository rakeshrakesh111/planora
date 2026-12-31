import React, { useEffect, useState } from "react";

export default function ProfilePage({ user, onSave, busy: parentBusy = false }) {
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    institution: user?.profile?.institution || "",
    course: user?.profile?.course || "",
    semester: user?.profile?.semester ?? "",
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = parentBusy || saving;

  useEffect(() => {
    setForm({
      full_name: user?.full_name || "",
      institution: user?.profile?.institution || "",
      course: user?.profile?.course || "",
      semester: user?.profile?.semester ?? "",
    });
  }, [user]);

  function change(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setSaving(true);
    try {
      await onSave({ ...form, semester: form.semester === "" ? null : Number(form.semester) });
      setMessage("Profile saved successfully.");
    } catch (error) {
      setMessage(error.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="panel profile-panel">
    <div className="eyebrow">ACCOUNT</div><h1>Student profile</h1>
    <p className="muted">Manage the academic details connected to your PLANORA account.</p>
    <form className="form-grid" onSubmit={submit}>
      <label>Full name<input name="full_name" value={form.full_name} onChange={change} minLength="2" maxLength="120" required /></label>
      <label>Email<input value={user?.email || ""} readOnly disabled /></label>
      <label>Institution<input name="institution" value={form.institution} onChange={change} maxLength="160" placeholder="Your college or university" /></label>
      <label>Course<input name="course" value={form.course} onChange={change} maxLength="120" placeholder="Your degree and specialization" /></label>
      <label>Current semester<input name="semester" type="number" value={form.semester} onChange={change} min="1" max="12" placeholder="Semester" /></label>
      <div className="form-actions"><button className="primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div>
    </form>
    {message && <p className="muted" role="status" aria-live="polite">{message}</p>}
  </section>;
}
