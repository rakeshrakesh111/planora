import React from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, GraduationCap, Sparkles, Target } from "lucide-react";

const today = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function DashboardPage({ data, user }) {
  const navigate = useNavigate();
  const pending = data.tasks.filter(task => !["completed", "cancelled"].includes(task.status));
  const completed = data.tasks.filter(task => task.status === "completed").length;
  const completion = data.tasks.length ? Math.round(completed / data.tasks.length * 100) : 0;
  const upcoming = [...data.exams].sort((a, b) => a.exam_date.localeCompare(b.exam_date)).filter(exam => exam.exam_date >= today()).slice(0, 3);
  const sessions = data.plans.flatMap(plan => plan.sessions || []).filter(session => session.date === today()).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const doneSessions = sessions.filter(session => session.status === "completed").length;
  const focusMinutes = sessions.filter(session => session.status === "completed").reduce((sum, session) => sum + (session.duration_minutes || 0), 0);
  const nextTasks = [...pending].sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999")).slice(0, 4);
  const nextSession = sessions.find(session => session.status === "planned");
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const firstName = (user?.full_name || "student").trim().split(/\s+/)[0];

  return <section className="overview-page">
    <header className="overview-command">
      <div>
        <div className="eyebrow">YOUR WORKSPACE · {dateLabel.toUpperCase()}</div>
        <h1>Make today count, {firstName}.</h1>
        <p>Your academic priorities, study sessions and deadlines — in one clear view.</p>
      </div>
      <div className="overview-command-actions">
        <span className="overview-date"><CalendarDays size={15} />{dateLabel}</span>
        <button className="overview-primary" onClick={() => navigate("/planner")}><Sparkles size={16} />Build my study plan</button>
      </div>
    </header>

    <div className="overview-section-label"><div><span className="eyebrow">THE BIG PICTURE</span><h2>Your progress at a glance</h2></div><span>A practical view of what needs your attention.</span></div>
    <div className="overview-stats">
      <Metric icon={BookOpen} value={data.subjects.length} label="Subjects in your workspace" />
      <Metric icon={ClipboardList} value={pending.length} label="Tasks still in progress" />
      <Metric icon={CheckCircle2} value={completed} label="Tasks completed" />
      <Metric icon={Target} value={data.targets.filter(target => target.status === "active").length} label="Active targets" />
    </div>

    <div className="overview-main-grid">
      <section className="panel overview-focus">
        <div className="overview-card-head">
          <div><span className="eyebrow">TODAY’S MOMENTUM</span><h2>Focus plan</h2><p>A snapshot of the sessions planned for today.</p></div>
          <span className="overview-count">{doneSessions}/{sessions.length} complete</span>
        </div>
        <div className="overview-focus-summary">
          <div><strong>{focusMinutes}</strong><span>focus minutes</span></div>
          <div className="overview-progress-wrap"><div className="overview-progress"><span style={{ width: (sessions.length ? doneSessions / sessions.length * 100 : 0) + "%" }} /></div><small>{sessions.length ? Math.round(doneSessions / sessions.length * 100) + "% of today’s sessions completed" : "Your next focused session starts with a plan."}</small></div>
        </div>
        {sessions.length ? <div className="overview-session-list">{sessions.map(session => <div className="overview-session" key={session.id}>
          <div className="overview-time">{session.start_time}<small>{session.end_time}</small></div>
          <div className="overview-session-copy"><b>{session.title}</b><small>{session.duration_minutes} min · {session.priority} priority</small></div>
          <span className={"overview-status " + session.status}>{session.status}</span>
        </div>)}</div> : <Empty title="Your day is still open" text="Add tasks and build a study plan to turn free time into focused sessions." />}
        {nextSession && <div className="overview-next"><span className="overview-live-dot" /><div><small>NEXT UP</small><b>{nextSession.title} · {nextSession.start_time}</b></div></div>}
        <button className="overview-inline-link" onClick={() => navigate("/planner")}>Open study planner <ArrowUpRight size={15} /></button>
      </section>

      <section className="panel overview-tasks">
        <div className="overview-card-head">
          <div><span className="eyebrow">STAY ON TRACK</span><h2>Next tasks</h2><p>A short list of what is coming up.</p></div>
          <span className="overview-count">{pending.length} open</span>
        </div>
        {nextTasks.length ? <div className="overview-task-list">{nextTasks.map(task => <div className="overview-task" key={task.id}>
          <span className={"overview-priority " + (task.priority || "medium")} />
          <div><b>{task.title}</b><small>{task.due_date ? "Due " + task.due_date : "No due date"} · {task.estimated_minutes || 30} min</small></div>
          <span className="overview-task-priority">{task.priority || "medium"}</span>
        </div>)}</div> : <Empty title="Nothing waiting in your task list" text="Add an assignment or personal task when something needs your attention." />}
        <button className="overview-inline-link" onClick={() => navigate("/tasks")}>Add task <span>+</span></button>
      </section>
    </div>

    <div className="overview-bottom-grid">
      <section className="panel overview-progress-card">
        <div className="overview-card-head"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Task completion</h2></div><strong className="overview-completion-value">{completion}%</strong></div>
        <div className="overview-progress"><span style={{ width: completion + "%" }} /></div>
        <p>{data.tasks.length ? completed + " of " + data.tasks.length + " tasks completed so far." : "Your progress will appear here as you complete tasks."}</p>
      </section>
      <section className="panel overview-exams">
        <div className="overview-card-head"><div><span className="eyebrow">ON THE HORIZON</span><h2>Upcoming exams</h2></div><span className="overview-count">{upcoming.length} coming up</span></div>
        {upcoming.length ? upcoming.map(exam => <div className="overview-exam" key={exam.id}><div className="overview-exam-date">{new Date(exam.exam_date + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</div><div><b>{exam.title}</b><small>{exam.exam_type || "Exam"}</small></div></div>) : <Empty title="No upcoming exams" text="Add an exam date to keep it in view." />}
      </section>
    </div>
  </section>;
}

function Metric({ icon: Icon, value, label }) {
  return <article className="overview-metric"><Icon size={17} /><strong>{value}</strong><span>{label}</span></article>;
}

function Empty({ title, text }) {
  return <div className="overview-empty"><Clock3 size={18} /><b>{title}</b><p>{text}</p></div>;
}
