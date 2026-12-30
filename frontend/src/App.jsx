import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, BellRing, BookOpen, CalendarDays, CheckCircle2, CircleHelp, ClipboardList, Clock3, GraduationCap, LayoutDashboard, LogOut, Menu, Moon, Plus, RefreshCw, Sparkles, Sun, Target, X } from "lucide-react";
import { request, getToken, setToken } from "./api";
import AnalyticsPage from "./components/pages/analytics";
import ProfilePage from "./components/pages/profile";
import StudyPlannerPage from "./components/pages/studyplanner";
import DashboardPage from "./components/pages/dashboard";
import Collection from "./components/Collection";
import RemindersPage from "./components/pages/reminders";

const nav = [
  ["Overview", "/", LayoutDashboard], ["Subjects", "/subjects", BookOpen], ["Tasks", "/tasks", ClipboardList], ["Analytics", "/analytics", Activity], ["Profile", "/profile", GraduationCap],
  ["Timetable", "/timetable", CalendarDays], ["Syllabus", "/syllabus", BookOpen], ["Exams", "/exams", GraduationCap], ["Revision", "/revision", RefreshCw], ["Study planner", "/planner", Sparkles], ["Targets", "/targets", Target], ["Reminders", "/reminders", BellRing]
];
const today = () => { const now = new Date(); const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 10); };
const blank = { subjects: [], tasks: [], timetable: [], syllabus: [], exams: [], revision: [], targets: [], plans: [], weekly: null, reminders: null };

function AuthScreen({ onAuth, initialError = "" }) {
  const [mode, setMode] = useState("login"), [form, setForm] = useState({ full_name: "", email: "", password: "" }), [busy, setBusy] = useState(false), [error, setError] = useState(initialError);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (mode === "register") await request("/api/auth/register", "POST", form);
      const result = await request("/api/auth/login", "POST", { email: form.email, password: form.password });
      setToken(result.access_token); await onAuth();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <main className="auth-wrap auth-premium">
    <section className="auth-story">
      <div className="auth-brand"><div className="brand-mark">P</div><span>PLANORA</span></div>
      <div className="auth-story-copy"><div className="eyebrow">A CLEARER WAY TO MOVE FORWARD</div><h1>Make room for<br/><span>your next big thing.</span></h1><p>One calm workspace for classes, assignments, exams and the goals you’re working towards.</p>
        <div className="auth-feature-list"><div><span>01</span><b>Know what matters today</b></div><div><span>02</span><b>Build a plan around real life</b></div><div><span>03</span><b>See your progress take shape</b></div></div>
      </div>
      <div className="auth-story-foot">YOUR TIME. YOUR PLAN. YOUR PROGRESS.</div>
    </section>
    <section className="auth-card auth-form-card"><div className="eyebrow">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</div><h1>{mode === "login" ? "Sign in to PLANORA" : "Create your account"}</h1><p className="muted">{mode === "login" ? "Pick up where you left off." : "Your student workspace starts here."}</p>
      <form onSubmit={submit}>{mode === "register" && <label>Full name<input required minLength="2" value={form.full_name} onChange={e => setForm({...form, full_name:e.target.value})} placeholder="Your name" autoComplete="name" /></label>}<label>Email address<input required type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="you@example.com" autoComplete="email" /></label><label>Password<input required minLength="8" type="password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>{error && <div className="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in to workspace" : "Create my workspace"}</button></form>
      <p className="switch-auth">{mode === "login" ? "New to PLANORA?" : "Already have an account?"} <button className="link-btn" onClick={() => {setMode(mode === "login" ? "register" : "login");setError("");}}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
      <div className="auth-security-note"><span/> Your workspace is private to your account.</div>
    </section>
  </main>;
}

function App() {
  const [user, setUser] = useState(null), [data, setData] = useState(blank), [loading, setLoading] = useState(true), [error, setError] = useState(""), [mobileOpen, setMobileOpen] = useState(false);\n  const [theme, setTheme] = useState(() => localStorage.getItem("planora_theme") === "dark" ? "dark" : "light");\n  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("planora_theme", theme); }, [theme]);\n  function toggleTheme() { setTheme(current => current === "light" ? "dark" : "light"); }
  const navigate = useNavigate();
  const location = useLocation();
  const page = location.pathname;
  async function loadAll() {
    setError("");
    try {
      const me = await request("/api/auth/me");
      setUser(me);
      const paths = ["/api/subjects","/api/tasks","/api/timetable","/api/syllabus","/api/exams","/api/revision-plans","/api/targets","/api/planner/plans","/api/analytics/weekly","/api/reminders"];
      const results = await Promise.allSettled(paths.map(p => request(p)));
      const values = results.map(result => result.status === "fulfilled" && Array.isArray(result.value) ? result.value : []);
      setData({subjects:values[0],tasks:values[1],timetable:values[2],syllabus:values[3],exams:values[4],revision:values[5],targets:values[6],plans:values[7],weekly:results[8]?.status === "fulfilled" ? results[8].value : null,reminders:results[9]?.status === "fulfilled" ? results[9].value : null});
      const failed = results.filter(result => result.status === "rejected");
      if (failed.length) setError(failed.length + " workspace section(s) could not be loaded. Refresh the page or check the backend API.");
    } catch (err) {
      const hadToken = Boolean(getToken());
      setToken(null);
      setUser(null);
      setError(hadToken ? "Could not restore your session: " + err.message : err.message);
    }
    finally { setLoading(false); }
  }
  useEffect(() => { if (getToken()) loadAll(); else setLoading(false); }, []);
  function go(path) { navigate(path); setMobileOpen(false); }
  async function saveProfile(values) {
    const updated = await request("/api/auth/me", "PATCH", values);
    setUser(updated);
    return updated;
  }
  function logout() { setToken(null); setUser(null); setData(blank); navigate("/"); }
  if (loading) return <div className="loading-screen" data-theme={theme}><div className="brand-mark">P</div><p>Preparing your workspace…</p></div>;
  if (!user) return <div data-theme={theme}><button className="theme-toggle auth-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><AuthScreen onAuth={loadAll} initialError={error} /></div>;
  return <div className="app-shell" data-theme={theme}><aside className={mobileOpen ? "sidebar open" : "sidebar"}><div className="side-brand"><div className="brand-mark">P</div><div><b>PLANORA</b><small>STUDENT WORKSPACE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav>{nav.map(([name,path,Icon]) => <button key={path} className={page === path ? "nav-item active" : "nav-item"} onClick={() => go(path)}><Icon size={18}/><span>{name}</span>{path === "/planner" && <span className="nav-new">AI</span>}</button>)}</nav><div className="side-bottom"><div className="help-box"><CircleHelp size={17}/><div><b>Stay consistent</b><small>Small sessions add up.</small></div></div><div className="user-mini"><div className="avatar">{user.full_name?.[0]?.toUpperCase() || "S"}</div><div className="user-meta"><b>{user.full_name}</b><small>{user.email}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div></aside>{mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}<main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> {nav.find(n => n[1] === page)?.[0] || "Overview"}</div><div className="top-right"><span className="live-dot"/> <span>Workspace synced</span><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark" : "Light"}</span></button><button className="icon-btn top-reminder" title="Open reminders" onClick={() => go("/reminders")}><BellRing size={18}/>{data.reminders?.total > 0 && <i>{data.reminders.total > 9 ? "9+" : data.reminders.total}</i>}</button><div className="avatar small">{user.full_name?.[0]?.toUpperCase()}</div></div></header><div className="content">{error && <div className="alert">{error}</div>}<Page page={page} data={data} reload={loadAll} user={user} onSaveProfile={saveProfile} navigate={go}/></div></main></div>;
}

function Page({page,data,reload,user,onSaveProfile,navigate}) {
  if (page === "/") return <DashboardPage data={data} user={user}/>;
  if (page === "/analytics") return <AnalyticsPage tasks={data.tasks} syllabus={data.syllabus} sessions={data.plans.flatMap(plan => plan.sessions || [])} weekly={data.weekly}/>;
  if (page === "/profile") return <ProfilePage user={user} onSave={onSaveProfile}/>;
  if (page === "/reminders") return <RemindersPage reminders={data.reminders} onRefresh={reload} onNavigate={navigate}/>;
  if (page === "/subjects") return <Collection title="Subjects" subtitle="Keep your courses and learning areas organized." endpoint="/api/subjects" data={data.subjects} fields={[["name","Subject name","text"],["code","Course code","text"]]} reload={reload} />;
  if (page === "/tasks") return <Collection title="Tasks" subtitle="Capture assignments and decide what deserves attention." endpoint="/api/tasks" data={data.tasks} fields={[["title","Task title","text"],["due_date","Due date","date"],["estimated_minutes","Estimated minutes","number"],["priority","Priority","priority"]]} reload={reload} taskMode />;
  if (page === "/timetable") return <Collection title="Timetable" subtitle="Add recurring classes so the planner can find free time." endpoint="/api/timetable" data={data.timetable} fields={[["day_of_week","Day","day"],["start_time","Start time","time"],["end_time","End time","time"],["location","Location","text"]]} reload={reload} timetableMode />;
  if (page === "/syllabus") return <Collection title="Syllabus" subtitle="Break every subject into topics and track your progress." endpoint="/api/syllabus" data={data.syllabus} fields={[["subject_id","Subject","subject"],["title","Topic title","text"],["description","Description","text"],["priority","Priority","priority"],["status","Progress","topicStatus"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/revision") return <Collection title="Revision" subtitle="Schedule revision sessions and keep track of what you have reviewed." endpoint="/api/revision-plans" data={data.revision} fields={[["subject_id","Subject","subjectOptional"],["title","Revision topic","text"],["scheduled_for","Date and time","datetime-local"],["duration_minutes","Duration in minutes","number"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/exams") return <Collection title="Exams" subtitle="Keep important academic dates in one place." endpoint="/api/exams" data={data.exams} fields={[["title","Exam name","text"],["exam_date","Exam date","date"],["exam_type","Type","text"]]} reload={reload}/>;
  if (page === "/targets") return <Collection title="Targets" subtitle="Turn longer ambitions into clear milestones." endpoint="/api/targets" data={data.targets} fields={[["title","Target","text"],["target_date","Target date","date"],["description","Notes","text"]]} reload={reload}/>;
  return <StudyPlannerPage data={data} reload={reload}/>;
}



export default App;