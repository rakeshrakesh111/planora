import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, BookOpen, CalendarDays, CheckCircle2, CircleHelp, ClipboardList, Clock3, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, RefreshCw, Sparkles, Target, X } from "lucide-react";
import { request, getToken, setToken } from "./api";
import AnalyticsPage from "./components/pages/analytics";
import ProfilePage from "./components/pages/profile";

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
  return <div className="app-shell"><aside className={mobileOpen ? "sidebar open" : "sidebar"}><div className="side-brand"><div className="brand-mark">P</div><div><b>PLANORA</b><small>STUDENT WORKSPACE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav>{nav.map(([name,path,Icon]) => <button key={path} className={page === path ? "nav-item active" : "nav-item"} onClick={() => go(path)}><Icon size={18}/><span>{name}</span>{path === "/planner" && <span className="nav-new">AI</span>}</button>)}</nav><div className="side-bottom"><div className="help-box"><CircleHelp size={17}/><div><b>Stay consistent</b><small>Small sessions add up.</small></div></div><div className="user-mini"><div className="avatar">{user.full_name?.[0]?.toUpperCase() || "S"}</div><div className="user-meta"><b>{user.full_name}</b><small>{user.email}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div></aside>{mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}<main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> {nav.find(n => n[1] === page)?.[0] || "Overview"}</div><div className="top-right"><span className="live-dot"/> <span>Workspace synced</span><div className="avatar small">{user.full_name?.[0]?.toUpperCase()}</div></div></header><div className="content">{error && <div className="alert">{error}</div>}<Page page={page} data={data} reload={loadAll} user={user}/></div></main></div>;
}

function Page({page,data,reload,user}) {
  if (page === "/") return <Dashboard data={data} user={user}/>;
  if (page === "/analytics") return <AnalyticsPage tasks={data.tasks} syllabus={data.syllabus} sessions={data.plans.flatMap(plan => plan.sessions || [])}/>;
  if (page === "/profile") return <ProfilePage user={user} onSave={saveProfile}/>;
  if (page === "/subjects") return <Collection title="Subjects" subtitle="Keep your courses and learning areas organized." endpoint="/api/subjects" data={data.subjects} fields={[["name","Subject name","text"],["code","Course code","text"]]} reload={reload} />;
  if (page === "/tasks") return <Collection title="Tasks" subtitle="Capture assignments and decide what deserves attention." endpoint="/api/tasks" data={data.tasks} fields={[["title","Task title","text"],["due_date","Due date","date"],["estimated_minutes","Estimated minutes","number"],["priority","Priority","priority"]]} reload={reload} taskMode />;
  if (page === "/timetable") return <Collection title="Timetable" subtitle="Add recurring classes so the planner can find free time." endpoint="/api/timetable" data={data.timetable} fields={[["day_of_week","Day","day"],["start_time","Start time","time"],["end_time","End time","time"],["location","Location","text"]]} reload={reload} timetableMode />;
  if (page === "/syllabus") return <Collection title="Syllabus" subtitle="Break every subject into topics and track your progress." endpoint="/api/syllabus" data={data.syllabus} fields={[["subject_id","Subject","subject"],["title","Topic title","text"],["description","Description","text"],["priority","Priority","priority"],["status","Progress","topicStatus"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/revision") return <Collection title="Revision" subtitle="Schedule revision sessions and keep track of what you have reviewed." endpoint="/api/revision-plans" data={data.revision} fields={[["subject_id","Subject","subjectOptional"],["title","Revision topic","text"],["scheduled_for","Date and time","datetime-local"],["duration_minutes","Duration in minutes","number"]]} reload={reload} subjects={data.subjects}/>;
  if (page === "/exams") return <Collection title="Exams" subtitle="Keep important academic dates in one place." endpoint="/api/exams" data={data.exams} fields={[["title","Exam name","text"],["exam_date","Exam date","date"],["exam_type","Type","text"]]} reload={reload}/>;
  if (page === "/targets") return <Collection title="Targets" subtitle="Turn longer ambitions into clear milestones." endpoint="/api/targets" data={data.targets} fields={[["title","Target","text"],["target_date","Target date","date"],["description","Notes","text"]]} reload={reload}/>;
  return <Planner data={data} reload={reload}/>;
}

function Dashboard({data,user}) {
  const navigate = useNavigate();
  const pending = data.tasks.filter(t => !["completed","cancelled"].includes(t.status));
  const completed = data.tasks.filter(t => t.status === "completed").length;
  const completion = data.tasks.length ? Math.round(completed / data.tasks.length * 100) : 0;
  const upcoming = [...data.exams].sort((a,b) => a.exam_date.localeCompare(b.exam_date)).filter(e => e.exam_date >= today()).slice(0,3);
  const sessions = data.plans.flatMap(p => p.sessions || []).filter(s => s.date === today()).sort((a,b)=>a.start_time.localeCompare(b.start_time));
  const doneSessions = sessions.filter(s => s.status === "completed").length;
  const focusMinutes = sessions.filter(s => s.status === "completed").reduce((sum,s)=>sum + (s.duration_minutes || 0),0);
  const nextTasks = [...pending].sort((a,b) => (a.due_date || "9999").localeCompare(b.due_date || "9999")).slice(0,4);
  const nextSession = sessions.find(s => s.status === "planned");
  const dateLabel = new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
  return <>
    <section className="dash-hero"><div className="dash-hero-copy"><div className="eyebrow">YOUR PERSONAL STUDY COMMAND CENTRE</div><h1>Make today<br/><span>count, {(user.full_name || "student").split(" ")[0]}.</span></h1><p>One clear next step is better than a perfect plan you never start.</p><div className="hero-actions"><button className="hero-primary" onClick={()=>navigate("/planner")}><Sparkles size={16}/> Build my study plan</button><span className="hero-date"><CalendarDays size={15}/>{dateLabel}</span></div></div><div className="hero-orbit" aria-hidden="true"><div className="orbit-ring orbit-one"/><div className="orbit-ring orbit-two"/><div className="orbit-core"><GraduationCap size={38}/><b>PLANORA</b><small>STUDY WITH INTENT</small></div><span className="orbit-star star-a">✦</span><span className="orbit-star star-b">✧</span></div></section>
    <div className="dash-section-title"><div><span className="eyebrow">THE BIG PICTURE</span><h2>Your progress at a glance</h2></div><span className="dash-subtle">Keep showing up. It adds up.</span></div>
    <div className="stat-grid"><Stat icon={BookOpen} label="Subjects you are learning" value={data.subjects.length} tone="violet"/><Stat icon={ClipboardList} label="Tasks to work through" value={pending.length} tone="blue"/><Stat icon={CheckCircle2} label="Tasks completed" value={completed} tone="green"/><Stat icon={Target} label="Active targets" value={data.targets.filter(t=>t.status==="active").length} tone="amber"/></div>
    <div className="dash-work-grid"><section className="panel today-panel"><div className="panel-head"><div><div className="eyebrow">TODAY’S MOMENTUM</div><h2>Your focus plan</h2><p>A simple view of your scheduled sessions.</p></div><span className="count-chip">{doneSessions}/{sessions.length} done</span></div><div className="focus-summary"><div className="focus-number"><strong>{focusMinutes}</strong><span>focus minutes</span></div><div className="focus-progress"><div className="focus-track"><span style={{width:(sessions.length?doneSessions/sessions.length*100:0)+"%"}}/></div><small>{sessions.length ? Math.round(doneSessions/sessions.length*100)+"% of today’s sessions completed" : "Your first session starts with a plan."}</small></div></div>{sessions.length ? sessions.map(s=><div className="session-row" key={s.id}><div className="time-block">{s.start_time}<small>{s.end_time}</small></div><div className="session-info"><b>{s.title}</b><small>{s.duration_minutes} minutes · {s.priority} priority</small></div><span className={"status "+s.status}>{s.status}</span></div>) : <Empty title="Your day is still open" text="Add tasks and generate a plan to turn free time into focused sessions."/>}{nextSession && <div className="next-up"><span className="next-up-dot"/><div><small>NEXT UP</small><b>{nextSession.title} · {nextSession.start_time}</b></div></div>}</section>
    <section className="panel tasks-panel"><div className="panel-head"><div><div className="eyebrow">STAY ON TRACK</div><h2>Next tasks</h2><p>Keep the important things moving.</p></div><span className="count-chip">{pending.length} open</span></div>{nextTasks.length ? nextTasks.map(t=><div className="task-preview" key={t.id}><div className={"task-priority "+(t.priority||"medium")}/><div className="task-preview-main"><b>{t.title}</b><small>{t.due_date ? "Due "+t.due_date : "No due date"} · {t.estimated_minutes || 30} min</small></div><span className="priority-label">{t.priority || "medium"}</span></div>) : <Empty title="Nothing waiting in your task list" text="Add an assignment or personal task when something needs your attention."/>}</section></div>
    <div className="dash-bottom-grid"><section className="panel progress-panel"><div className="panel-head"><div><div className="eyebrow">CONSISTENCY OVER PERFECTION</div><h2>Task completion</h2></div><strong className="completion-value">{completion}%</strong></div><div className="completion-track"><span style={{width:completion+"%"}}/></div><p>{data.tasks.length ? completed+" of "+data.tasks.length+" tasks completed so far." : "Your progress will appear here as you complete tasks."}</p></section>
    <section className="panel exams-panel"><div className="panel-head"><div><div className="eyebrow">LOOK AHEAD</div><h2>Upcoming exams</h2></div><span className="count-chip">{upcoming.length} coming up</span></div>{upcoming.length ? upcoming.map(e=><div className="exam-row" key={e.id}><div className="exam-date">{new Date(e.exam_date+"T00:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"})}</div><div><b>{e.title}</b><small>{e.exam_type || "Exam"}</small></div></div>) : <Empty title="No upcoming exams" text="Add an exam date to keep it in view."/>}</section></div>
  </>;
}
function Stat({icon:Icon,label,value,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><strong>{value}</strong><small>{label}</small></div></div>; }
function Empty({title,text}) { return <div className="empty"><div className="empty-icon"><Clock3 size={20}/></div><b>{title}</b><p>{text}</p></div>; }

function Collection({title,subtitle,endpoint,data,fields,reload,taskMode,timetableMode,subjects=[]}) {
  const [form,setForm]=useState({}),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  async function add(e) { e.preventDefault(); setBusy(true);setMessage("");try { const body={...form}; if(taskMode){body.estimated_minutes=Number(body.estimated_minutes||30);body.priority=body.priority||"medium";} if(body.subject_id==="")delete body.subject_id;else if(body.subject_id!==undefined)body.subject_id=Number(body.subject_id); if(body.duration_minutes!==undefined)body.duration_minutes=Number(body.duration_minutes); if(timetableMode){body.day_of_week=Number(body.day_of_week);if(!body.start_time||!body.end_time)throw new Error("Enter both class times.");} await request(endpoint,"POST",body);setForm({});setMessage("Saved successfully.");await reload();}catch(err){setMessage(err.message);}finally{setBusy(false);} }
  async function remove(id) { if(!window.confirm("Delete this item?"))return;try{await request(`${endpoint}/${id}`,"DELETE");await reload();}catch(err){setMessage(err.message);} }
  async function toggleTask(item) { try{await request(`${endpoint}/${item.id}`,"PATCH",{status:item.status==="completed"?"pending":"completed"});await reload();}catch(err){setMessage(err.message);} }
  return <><div className="page-heading"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>{title}</h1><p className="muted">{subtitle}</p></div><span className="count-chip">{data.length} saved</span></div><div className="manage-layout"><section className="panel form-panel"><h2><Plus size={18}/> Add {title.slice(0,-1)}</h2><form onSubmit={add} className="stack-form">{fields.map(([key,label,type])=><label key={key}>{label}{type==="day"?<select required value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Choose day</option>{labelDay.map((d,i)=><option value={(i + 6) % 7} key={d}>{d}</option>)}</select>:type==="subject"||type==="subjectOptional"?<select required={type==="subject"} value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">Choose subject{type==="subjectOptional"?" (optional)":""}</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>:type==="topicStatus"?<select value={form[key]||"not_started"} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select>:type==="priority"?<select value={form[key]||"medium"} onChange={e=>setForm({...form,[key]:e.target.value})}><option>low</option><option>medium</option><option>high</option><option>urgent</option></select>:<input required={key==="title"||key==="name"||key==="start_time"||key==="end_time"} type={type} min={type==="number"?1:undefined} value={form[key]??(key==="estimated_minutes"?60:"")} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>)}<button className="primary" disabled={busy}>{busy?"Saving…":"Save "+title.slice(0,-1)}</button>{message && <div className={message==="Saved successfully."?"success-text":"alert"}>{message}</div>}</form></section><section className="panel list-panel"><div className="panel-head"><div><h2>Saved {title.toLowerCase()}</h2><p>Your data, stored in your account</p></div><button className="icon-btn" onClick={reload} title="Refresh"><RefreshCw size={17}/></button></div>{data.length?data.map(item=><div className="item-row" key={item.id}><div className="item-main"><b>{item.title||item.name||"Class"}</b><small>{item.due_date||item.exam_date||item.target_date||item.scheduled_for||item.location||item.code||item.status|| (item.day_of_week!==undefined?labelDay[(item.day_of_week + 1) % 7]:"")}{item.start_time? ` · ${item.start_time}–${item.end_time}`:""}{item.estimated_minutes? ` · ${item.estimated_minutes} min`:""}</small></div><div className="item-actions">{taskMode&&<button className={item.status==="completed"?"status completed":"small-action"} onClick={()=>toggleTask(item)}>{item.status==="completed"?"Completed":"Mark done"}</button>}<button className="delete-btn" onClick={()=>remove(item.id)}>Delete</button></div></div>):<Empty title={`No ${title.toLowerCase()} yet`} text="Use the form to add your first one."/>}</section></div></>;
}

function Planner({data,reload}) {
 const [start,setStart]=useState(today()),[end,setEnd]=useState(today()),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const plans=data.plans, sessions=plans.flatMap(p=>(p.sessions||[]).map(s=>({...s,planStart:p.start_date}))).sort((a,b)=>a.date.localeCompare(b.date)||a.start_time.localeCompare(b.start_time));
 async function generate(){setBusy(true);setMessage("");try{const r=await request("/api/planner/generate","POST",{start_date:start,end_date:end,day_start:"08:00",day_end:"21:00",max_session_minutes:60,break_minutes:10});setMessage(`Created plan with ${r.session_count} sessions (${r.scheduled_minutes} minutes scheduled).`);await reload();}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 async function status(id,value){try{await request(`/api/planner/sessions/${id}/status`,"PATCH",{status:value});await reload();}catch(e){setMessage(e.message);}}
 async function reschedule(id){try{await request(`/api/planner/sessions/${id}/reschedule`,"POST",{});setMessage("Missed session rescheduled.");await reload();}catch(e){setMessage(e.message);}}
 return <><div className="page-heading"><div><div className="eyebrow">PLAN WITH PURPOSE</div><h1>Smart study planner</h1><p className="muted">Build sessions around classes, revisions, and your pending tasks.</p></div><span className="ai-pill"><Sparkles size={15}/> SMART PLANNER</span></div><section className="panel planner-hero"><div><div className="eyebrow">GENERATE A PLAN</div><h2>Turn open time into focused progress.</h2><p>PLANORA uses your timetable, revision commitments, task priorities, and due dates.</p></div><div className="planner-controls"><label>From<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><label>Until<input type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label><button className="primary" disabled={busy||end<start} onClick={generate}><Sparkles size={17}/>{busy?"Planning…":"Generate study plan"}</button></div>{message&&<div className="planner-message">{message}</div>}</section><section className="panel list-panel"><div className="panel-head"><div><h2>Saved sessions</h2><p>Mark progress or reschedule a missed session.</p></div><span className="count-chip">{sessions.length} sessions</span></div>{sessions.length?sessions.map(s=><div className="item-row" key={s.id}><div className="item-main"><b>{s.title}</b><small>{s.date} · {s.start_time}–{s.end_time} · {s.duration_minutes} min</small></div><div className="item-actions"><span className={`status ${s.status}`}>{s.status}</span>{s.status==="planned"&&<><button className="small-action" onClick={()=>status(s.id,"completed")}>Complete</button><button className="delete-btn" onClick={()=>status(s.id,"missed")}>Missed</button></>}{s.status==="missed"&&<button className="small-action" onClick={()=>reschedule(s.id)}>Reschedule</button>}</div></div>):<Empty title="Your plan is waiting" text="Add tasks and timetable entries, then generate your first plan."/>}</section></>;
}
export default App;