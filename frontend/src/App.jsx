import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, BellRing, BookOpen, CalendarDays, CheckCircle2, CircleHelp, ClipboardList, Clock3, GraduationCap, LayoutDashboard, LogOut, Menu, Moon, RefreshCw, Sparkles, Sun, Target, X, Check, ShieldCheck, Zap } from "lucide-react";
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

function AuthScreen({ onAuth, initialError = "", startMode = "login" }) {
  const [mode, setMode] = useState(startMode), [form, setForm] = useState({ full_name: "", email: "", password: "" }), [busy, setBusy] = useState(false), [error, setError] = useState(initialError);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (mode === "register") await request("/api/auth/register", "POST", form);
      const result = await request("/api/auth/login", "POST", { email: form.email, password: form.password });
      setToken(result.access_token); await onAuth();
      if (!getToken()) throw new Error("Your credentials were accepted, but PLANORA could not restore the workspace. Check the backend and try signing in again.");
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

function PublicLanding({ onStart, theme, toggleTheme }) {
  return <main className="landing-page" data-theme={theme}>
    <header className="landing-nav">
      <a className="landing-brand" href="#top"><span className="brand-mark">P</span><b>PLANORA</b></a>
      <nav aria-label="Public navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#why-planora">Why PLANORA</a></nav>
      <div className="landing-nav-actions"><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={16}/> : <Sun size={16}/>}<span>{theme === "light" ? "Dark" : "Light"}</span></button><button className="landing-login" onClick={() => onStart("login")}>Log in</button><button className="landing-cta" onClick={() => onStart("register")}>Get started <ArrowRight size={15}/></button></div>
    </header>
    <section className="landing-hero" id="top">
      <div className="landing-hero-copy"><div className="landing-kicker"><span/> YOUR STUDENT LIFE, IN SYNC</div><h1>Less chaos.<br/><em>More progress.</em></h1><p>Bring your classes, assignments, study sessions and goals into one thoughtful workspace — so you can focus on what matters next.</p><div className="landing-hero-actions"><button className="landing-cta large" onClick={() => onStart("register")}>Create your free workspace <ArrowRight size={17}/></button><button className="landing-text-link" onClick={() => document.getElementById("features")?.scrollIntoView({behavior:"smooth"})}>Explore features <span>↓</span></button></div><div className="landing-proof"><span>A focused workspace for your academic life.</span></div></div>
      <div className="landing-visual" aria-label="Preview of the PLANORA student dashboard"><div className="visual-glow"/><div className="mock-window"><div className="mock-top"><div className="mock-dots"><i/><i/><i/></div><span>PLANORA / YOUR WORKSPACE</span><span className="mock-live">ILLUSTRATIVE PREVIEW</span></div><div className="mock-body"><aside className="mock-sidebar"><div className="mock-logo">P</div><b>Workspace</b><span className="selected">▦ Overview</span><span>▤ Subjects</span><span>☷ Tasks</span><span>◷ Planner</span><span>◫ Analytics</span><div className="mock-sidebar-bottom">✦ Keep moving</div></aside><div className="mock-content"><div className="mock-welcome"><small>YOUR STUDENT WORKSPACE</small><h3>Your day, in focus.</h3><p>Here's a clear view of what's ahead.</p></div><div className="mock-metrics"><div><small>SUBJECTS</small><b>Organized</b><span>Your courses</span></div><div><small>OPEN TASKS</small><b>Prioritized</b><span>Next actions</span></div><div><small>FOCUS TIME</small><b>Planned</b><span>Study sessions</span></div></div><div className="mock-lower"><div className="mock-card"><b>Today's focus</b><div className="mock-task"><i/>Algorithms revision <small>09:00</small></div><div className="mock-task"><i/>Database assignment <small>11:30</small></div><div className="mock-task"><i/>Project work <small>14:00</small></div></div><div className="mock-card mock-progress"><b>Your momentum</b><div className="mock-ring"><span>—</span></div><small>Example progress view · based on your recorded activity.</small></div></div></div></div></div><div className="floating-note"><span><Check size={15}/></span><div><b>A plan that fits your day</b><small>Classes and focus time, together.</small></div></div></div>
    </section>
    <section className="landing-trust"><div><ShieldCheck size={18}/><span>Private student workspace</span></div><div><Zap size={18}/><span>Plan in minutes</span></div><div><Target size={18}/><span>Progress you can see</span></div></section>
    <section className="landing-section" id="features"><div className="landing-section-heading"><div className="landing-kicker">ONE WORKSPACE. CLEARER DAYS.</div><h2>Everything you need to<br/><em>stay in your flow.</em></h2><p>Less switching between tools. More energy for the work that moves you forward.</p></div><div className="landing-feature-grid">
      <article className="landing-feature feature-lavender"><div className="feature-icon"><BookOpen size={21}/></div><span>01 / ORGANIZE</span><h3>Your academics,<br/>all in one place.</h3><p>Keep subjects, syllabus topics, exams and recurring classes organized without losing the bigger picture.</p><div className="feature-art books-art"><i/><i/><i/></div></article>
      <article className="landing-feature feature-mint"><div className="feature-icon"><CalendarDays size={21}/></div><span>02 / PLAN</span><h3>Make time for<br/>focused study.</h3><p>Generate study sessions around your timetable, revision commitments and task deadlines.</p><div className="feature-art calendar-art"><b>MON</b><strong>09:00</strong><strong>11:30</strong><strong>14:00</strong></div></article>
      <article className="landing-feature feature-peach"><div className="feature-icon"><Activity size={21}/></div><span>03 / GROW</span><h3>See your effort<br/>turn into progress.</h3><p>Track completed work, weekly focus time and the goals you're steadily working towards.</p><div className="feature-art chart-art"><i/><i/><i/><i/><i/><i/><i/></div></article>
    </div></section>
    <section className="landing-how" id="how-it-works"><div><div className="landing-kicker">A SIMPLE START</div><h2>From scattered<br/>to <em>structured.</em></h2><p>Start with the information you already have. PLANORA helps turn it into a practical routine you can adjust as life changes.</p><button className="landing-cta" onClick={() => onStart("register")}>Build your workspace <ArrowRight size={16}/></button></div><div className="how-steps"><div><span>01</span><section><b>Add your academic world</b><p>Enter subjects, classes, exams and the tasks on your plate.</p></section><CheckCircle2 size={20}/></div><div><span>02</span><section><b>Generate a realistic study plan</b><p>Use your free time to create focused, manageable sessions.</p></section><CheckCircle2 size={20}/></div><div><span>03</span><section><b>Review, adapt and keep going</b><p>Update sessions and see your progress over the week.</p></section><CheckCircle2 size={20}/></div></div></section>
    <section className="landing-bottom" id="why-planora"><div className="landing-kicker">MAKE YOUR NEXT STEP CLEAR</div><h2>Your goals deserve<br/>a little <em>more focus.</em></h2><p>Give your student life one calm place to come together.</p><button className="landing-cta large" onClick={() => onStart("register")}>Get started with PLANORA <ArrowRight size={17}/></button></section>
    <footer className="landing-footer"><a className="landing-brand" href="#top"><span className="brand-mark">P</span><b>PLANORA</b></a><span>Your time. Your plan. Your progress.</span><span>© {new Date().getFullYear()} PLANORA</span></footer>
  </main>;
}

function App() {
  const [user, setUser] = useState(null), [data, setData] = useState(blank), [loading, setLoading] = useState(true), [error, setError] = useState(""), [mobileOpen, setMobileOpen] = useState(false), [authMode, setAuthMode] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("planora_theme") === "dark" ? "dark" : "light");
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("planora_theme", theme); }, [theme]);
  function toggleTheme() { setTheme(current => current === "light" ? "dark" : "light"); }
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
      return failed.length === 0;
    } catch (err) {
      const hadToken = Boolean(getToken());
      setToken(null);
      setUser(null);
      setError(hadToken ? "Could not restore your session: " + err.message : err.message);
      return false;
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
  function logout() { setToken(null); setUser(null); setData(blank); setAuthMode(null); setError(""); navigate("/"); }
  if (loading) return <div className="loading-screen" data-theme={theme}><div className="brand-mark">P</div><p>Preparing your workspace…</p></div>;
  if (!user) return authMode ? <div data-theme={theme}><button className="theme-toggle auth-theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark mode" : "Light mode"}</span></button><button className="auth-back-home" onClick={() => {setAuthMode(null);setError("");}}>← Back to PLANORA</button><AuthScreen onAuth={loadAll} initialError={error} startMode={authMode} /></div> : <PublicLanding theme={theme} toggleTheme={toggleTheme} onStart={mode => {setAuthMode(mode);setError("");}} />;
  return <div className="app-shell" data-theme={theme}><aside className={mobileOpen ? "sidebar open" : "sidebar"}><div className="side-brand"><div className="brand-mark">P</div><div><b>PLANORA</b><small>STUDENT WORKSPACE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav>{nav.map(([name,path,Icon]) => <button key={path} className={page === path ? "nav-item active" : "nav-item"} onClick={() => go(path)}><Icon size={18}/><span>{name}</span>{path === "/planner" && <span className="nav-new">AUTO</span>}</button>)}</nav><div className="side-bottom"><div className="help-box"><CircleHelp size={17}/><div><b>Stay consistent</b><small>Small sessions add up.</small></div></div><div className="user-mini"><div className="avatar">{user.full_name?.[0]?.toUpperCase() || "S"}</div><div className="user-meta"><b>{user.full_name}</b><small>{user.email}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div></aside>{mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}<main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> {nav.find(n => n[1] === page)?.[0] || "Overview"}</div><div className="top-right"><span className="live-dot"/> <span>Workspace ready</span><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>{theme === "light" ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === "light" ? "Dark" : "Light"}</span></button><button className="icon-btn top-reminder" title="Open reminders" onClick={() => go("/reminders")}><BellRing size={18}/>{data.reminders?.total > 0 && <i>{data.reminders.total > 9 ? "9+" : data.reminders.total}</i>}</button><div className="avatar small">{user.full_name?.[0]?.toUpperCase()}</div></div></header><div className="content">{error && <div className="alert">{error}</div>}<Page page={page} data={data} reload={loadAll} user={user} onSaveProfile={saveProfile} navigate={go}/></div></main></div>;
}

function Page({page,data,reload,user,onSaveProfile,navigate}) {
  if (page === "/") return <DashboardPage data={data} user={user}/>;
  if (page === "/analytics") return <AnalyticsPage tasks={data.tasks} syllabus={data.syllabus} sessions={data.plans.flatMap(plan => plan.sessions || [])} weekly={data.weekly}/>;
  if (page === "/profile") return <ProfilePage user={user} onSave={onSaveProfile}/>;
  if (page === "/reminders") return <RemindersPage reminders={data.reminders} onRefresh={reload} onNavigate={navigate}/>;
  if (page === "/subjects") return <Collection title="Subjects" subtitle="Keep your courses and learning areas organized." endpoint="/api/subjects" data={data.subjects} fields={[["name","Subject name","text"],["code","Course code","text"]]} reload={reload} />;
  if (page === "/tasks") return <Collection title="Tasks" subtitle="Capture assignments and decide what deserves attention." endpoint="/api/tasks" data={data.tasks} fields={[["title","Task title","text"],["due_date","Due date","date"],["estimated_minutes","Estimated minutes","number"],["priority","Priority","priority"]]} reload={reload} taskMode />;
  if (page === "/timetable") return <Collection title="Timetable" subtitle="Add recurring classes so the planner can find free time." endpoint="/api/timetable" data={data.timetable} fields={[["subject_id","Subject","subjectOptional"],["day_of_week","Day","day"],["start_time","Start time","time"],["end_time","End time","time"],["location","Location","text"]]} reload={reload} timetableMode subjects={data.subjects} />;
  if (page === "/syllabus") return <Collection title="Syllabus" subtitle="Break every subject into topics and track your progress." endpoint="/api/syllabus" data={data.syllabus} fields={[["subject_id","Subject","subject"],["title","Topic title","text"],["description","Description","text"],["priority","Priority","priority"],["status","Progress","topicStatus"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/revision") return <Collection title="Revision" subtitle="Schedule revision sessions and keep track of what you have reviewed." endpoint="/api/revision-plans" data={data.revision} fields={[["subject_id","Subject","subjectOptional"],["title","Revision topic","text"],["scheduled_for","Date and time","datetime-local"],["duration_minutes","Duration in minutes","number"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/exams") return <Collection title="Exams" subtitle="Keep important academic dates in one place." endpoint="/api/exams" data={data.exams} fields={[["title","Exam name","text"],["exam_date","Exam date","date"],["exam_type","Type","text"]]} reload={reload}/>;
  if (page === "/targets") return <Collection title="Targets" subtitle="Turn longer ambitions into clear milestones." endpoint="/api/targets" data={data.targets} fields={[["title","Target","text"],["target_date","Target date","date"],["description","Notes","text"]]} reload={reload}/>;
  return <StudyPlannerPage data={data} reload={reload}/>;
}

export default App;