import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, BookOpen, CalendarDays, CheckCircle2, CircleHelp, ClipboardList, Clock3, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, RefreshCw, Sparkles, Target, X } from "lucide-react";
import { request, getToken, setToken } from "./api";
import AnalyticsPage from "./components/pages/analytics";
import ProfilePage from "./components/pages/profile";
import StudyPlannerPage from "./components/pages/studyplanner";
import DashboardPage from "./components/pages/dashboard";

const nav = [
  ["Overview", "/", LayoutDashboard], ["Subjects", "/subjects", BookOpen], ["Tasks", "/tasks", ClipboardList], ["Analytics", "/analytics", Activity], ["Profile", "/profile", GraduationCap],
  ["Timetable", "/timetable", CalendarDays], ["Syllabus", "/syllabus", BookOpen], ["Exams", "/exams", GraduationCap], ["Revision", "/revision", RefreshCw], ["Study planner", "/planner", Sparkles], ["Targets", "/targets", Target]
];
const today = () => { const now = new Date(); const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 10); };
const blank = { subjects: [], tasks: [], timetable: [], syllabus: [], exams: [], revision: [], targets: [], plans: [] };
const labelDay = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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
  return <main className="auth-wrap"><div className="auth-brand"><div className="brand-mark">P</div><span>PLANORA</span></div><section className="auth-card"><div className="eyebrow">YOUR STUDENT WORKSPACE</div><h1>{mode === "login" ? "Welcome back." : "Create your space."}</h1><p className="muted">Your time. Your plan. Your progress.</p><form onSubmit={submit}>{mode === "register" && <label>Full name<input required minLength="2" value={form.full_name} onChange={e => setForm({...form, full_name:e.target.value})} placeholder="Your name" /></label>}<label>Email address<input required type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="you@example.com" /></label><label>Password<input required minLength="8" type="password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} placeholder="At least 8 characters" /></label>{error && <div className="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button></form><p className="switch-auth">{mode === "login" ? "New to PLANORA?" : "Already have an account?"} <button className="link-btn" onClick={() => {setMode(mode === "login" ? "register" : "login");setError("");}}>{mode === "login" ? "Create an account" : "Sign in"}</button></p></section><p className="auth-foot">Built for focused days and steady progress.</p></main>;
}

function App() {
  const [user, setUser] = useState(null), [data, setData] = useState(blank), [loading, setLoading] = useState(true), [error, setError] = useState(""), [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const page = location.pathname;
  async function loadAll() {
    setError("");
    try {
      const me = await request("/api/auth/me");
      setUser(me);
      const paths = ["/api/subjects","/api/tasks","/api/timetable","/api/syllabus","/api/exams","/api/revision-plans","/api/targets","/api/planner/plans"];
      const results = await Promise.allSettled(paths.map(p => request(p)));
      const values = results.map(result => result.status === "fulfilled" && Array.isArray(result.value) ? result.value : []);
      setData({subjects:values[0],tasks:values[1],timetable:values[2],syllabus:values[3],exams:values[4],revision:values[5],targets:values[6],plans:values[7]});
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
  if (loading) return <div className="loading-screen"><div className="brand-mark">P</div><p>Preparing your workspace…</p></div>;
  if (!user) return <AuthScreen onAuth={loadAll} initialError={error} />;
  return <div className="app-shell"><aside className={mobileOpen ? "sidebar open" : "sidebar"}><div className="side-brand"><div className="brand-mark">P</div><div><b>PLANORA</b><small>STUDENT WORKSPACE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav>{nav.map(([name,path,Icon]) => <button key={path} className={page === path ? "nav-item active" : "nav-item"} onClick={() => go(path)}><Icon size={18}/><span>{name}</span>{path === "/planner" && <span className="nav-new">AI</span>}</button>)}</nav><div className="side-bottom"><div className="help-box"><CircleHelp size={17}/><div><b>Stay consistent</b><small>Small sessions add up.</small></div></div><div className="user-mini"><div className="avatar">{user.full_name?.[0]?.toUpperCase() || "S"}</div><div className="user-meta"><b>{user.full_name}</b><small>{user.email}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div></aside>{mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}<main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> {nav.find(n => n[1] === page)?.[0] || "Overview"}</div><div className="top-right"><span className="live-dot"/> <span>Workspace synced</span><div className="avatar small">{user.full_name?.[0]?.toUpperCase()}</div></div></header><div className="content">{error && <div className="alert">{error}</div>}<Page page={page} data={data} reload={loadAll} user={user} onSaveProfile={saveProfile}/></div></main></div>;
}

function Page({page,data,reload,user,onSaveProfile}) {
  if (page === "/") return <DashboardPage data={data} user={user}/>;
  if (page === "/analytics") return <AnalyticsPage tasks={data.tasks} syllabus={data.syllabus} sessions={data.plans.flatMap(plan => plan.sessions || [])}/>;
  if (page === "/profile") return <ProfilePage user={user} onSave={onSaveProfile}/>;
  if (page === "/subjects") return <Collection title="Subjects" subtitle="Keep your courses and learning areas organized." endpoint="/api/subjects" data={data.subjects} fields={[["name","Subject name","text"],["code","Course code","text"]]} reload={reload} />;
  if (page === "/tasks") return <Collection title="Tasks" subtitle="Capture assignments and decide what deserves attention." endpoint="/api/tasks" data={data.tasks} fields={[["title","Task title","text"],["due_date","Due date","date"],["estimated_minutes","Estimated minutes","number"],["priority","Priority","priority"]]} reload={reload} taskMode />;
  if (page === "/timetable") return <Collection title="Timetable" subtitle="Add recurring classes so the planner can find free time." endpoint="/api/timetable" data={data.timetable} fields={[["day_of_week","Day","day"],["start_time","Start time","time"],["end_time","End time","time"],["location","Location","text"]]} reload={reload} timetableMode />;
  if (page === "/syllabus") return <Collection title="Syllabus" subtitle="Break every subject into topics and track your progress." endpoint="/api/syllabus" data={data.syllabus} fields={[["subject_id","Subject","subject"],["title","Topic title","text"],["description","Description","text"],["priority","Priority","priority"],["status","Progress","topicStatus"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/revision") return <Collection title="Revision" subtitle="Schedule revision sessions and keep track of what you have reviewed." endpoint="/api/revision-plans" data={data.revision} fields={[["subject_id","Subject","subjectOptional"],["title","Revision topic","text"],["scheduled_for","Date and time","datetime-local"],["duration_minutes","Duration in minutes","number"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/exams") return <Collection title="Exams" subtitle="Keep important academic dates in one place." endpoint="/api/exams" data={data.exams} fields={[["title","Exam name","text"],["exam_date","Exam date","date"],["exam_type","Type","text"]]} reload={reload}/>;
  if (page === "/targets") return <Collection title="Targets" subtitle="Turn longer ambitions into clear milestones." endpoint="/api/targets" data={data.targets} fields={[["title","Target","text"],["target_date","Target date","date"],["description","Notes","text"]]} reload={reload}/>;
  return <StudyPlannerPage data={data} reload={reload}/>;
}


function Collection({title,subtitle,endpoint,data,fields,reload,taskMode,timetableMode,subjects=[]}) {
  const [form,setForm]=useState({}),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  async function add(e) { e.preventDefault(); setBusy(true);setMessage("");try { const body={...form}; if(taskMode){body.estimated_minutes=Number(body.estimated_minutes||30);body.priority=body.priority||"medium";} if(body.subject_id==="")delete body.subject_id;else if(body.subject_id!==undefined)body.subject_id=Number(body.subject_id); if(body.duration_minutes!==undefined)body.duration_minutes=Number(body.duration_minutes); if(timetableMode){body.day_of_week=Number(body.day_of_week);if(!body.start_time||!body.end_time)throw new Error("Enter both class times.");} await request(endpoint,"POST",body);setForm({});setMessage("Saved successfully.");await reload();}catch(err){setMessage(err.message);}finally{setBusy(false);} }
  async function remove(id) { if(!window.confirm("Delete this item?"))return;try{await request(`${endpoint}/${id}`,"DELETE");await reload();}catch(err){setMessage(err.message);} }
  async function toggleTask(item) { try{await request(`${endpoint}/${item.id}`,"PATCH",{status:item.status==="completed"?"pending":"completed"});await reload();}catch(err){setMessage(err.message);} }
  return <><div className="page-heading"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>{title}</h1><p className="muted">{subtitle}</p></div><span className="count-chip">{data.length} saved</span></div><div className="manage-layout"><section className="panel form-panel"><h2><Plus size={18}/> Add {title.slice(0,-1)}</h2><form onSubmit={add} className="stack-form">{fields.map(([key,label,type])=><label key={key}>{label}{type==="day"?<select required value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Choose day</option>{labelDay.map((d,i)=><option value={(i + 6) % 7} key={d}>{d}</option>)}</select>:type==="subject"||type==="subjectOptional"?<select required={type==="subject"} value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Choose subject{type==="subjectOptional"?" (optional)":""}</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>:type==="topicStatus"?<select value={form[key]||"not_started"} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select>:type==="priority"?<select value={form[key]||"medium"} onChange={e=>setForm({...form,[key]:e.target.value})}><option>low</option><option>medium</option><option>high</option><option>urgent</option></select>:<input required={key==="title"||key==="name"||key==="start_time"||key==="end_time"} type={type} min={type==="number"?1:undefined} value={form[key]??(key==="estimated_minutes"?60:"")} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>)}<button className="primary" disabled={busy}>{busy?"Saving…":"Save "+title.slice(0,-1)}</button>{message && <div className={message==="Saved successfully."?"success-text":"alert"}>{message}</div>}</form></section><section className="panel list-panel"><div className="panel-head"><div><h2>Saved {title.toLowerCase()}</h2><p>Your data, stored in your account</p></div><button className="icon-btn" onClick={reload} title="Refresh"><RefreshCw size={17}/></button></div>{data.length?data.map(item=><div className="item-row" key={item.id}><div className="item-main"><b>{item.title||item.name||"Class"}</b><small>{item.due_date||item.exam_date||item.target_date||item.scheduled_for||item.location||item.code||item.status|| (item.day_of_week!==undefined?labelDay[(item.day_of_week + 1) % 7]:"")}{item.start_time? ` · ${item.start_time}–${item.end_time}`:""}{item.estimated_minutes? ` · ${item.estimated_minutes} min`:""}</small></div><div className="item-actions">{taskMode&&<button className={item.status==="completed"?"status completed":"small-action"} onClick={()=>toggleTask(item)}>{item.status==="completed"?"Completed":"Mark done"}</button>}<button className="delete-btn" onClick={()=>remove(item.id)}>Delete</button></div></div>):<Empty title={`No ${title.toLowerCase()} yet`} text="Use the form to add your first one."/>}</section></div></>;
}


export default App;