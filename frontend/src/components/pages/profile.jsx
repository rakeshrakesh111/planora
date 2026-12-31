import React, { useEffect, useState } from "react";
import { UserRound } from "lucide-react";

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

  return <section className="profile-page">
    <header className="page-heading"><div><div className="eyebrow">ACCOUNT SETTINGS</div><h1>Student profile</h1><p className="muted">Manage the academic details connected to your PLANORA account.</p></div></header>
    <section className="panel profile-panel profile-card">
      <div className="profile-card-heading"><div className="profile-avatar">{user?.full_name?.trim()?.[0]?.toUpperCase() || <UserRound size={20} />}</div><div><span className="eyebrow">YOUR DETAILS</span><h2>Personal information</h2><p className="muted">Keep your workspace details up to date.</p></div></div>
      <form className="profile-form" onSubmit={submit}>
        <div className="profile-form-section"><div className="profile-section-label">ACCOUNT</div>
          <div className="profile-fields">
            <label>Full name<input name="full_name" value={form.full_name} onChange={change} minLength="2" maxLength="120" required /></label>
            <label>Email address<input value={user?.email || ""} readOnly disabled /></label>
          </div>
        </div>
        <div className="profile-form-section"><div className="profile-section-label">ACADEMIC DETAILS</div>
          <div className="profile-fields">
            <label>Institution<input name="institution" value={form.institution} onChange={change} maxLength="160" placeholder="Your college or university" /></label>
            <label>Course<input name="course" value={form.course} onChange={change} maxLength="120" placeholder="Your degree and specialization" /></label>
            <label>Current semester<input name="semester" type="number" value={form.semester} onChange={change} min="1" max="12" placeholder="Semester" /></label>
          </div>
        </div>
        <div className="profile-form-actions"><button className="profile-save-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>{message && <p className="profile-message" role="status" aria-live="polite">{message}</p>}</div>
      </form>
    </section>
  </section>;
}
