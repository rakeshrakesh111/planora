import React, { useMemo } from "react";
import { Activity, CheckCircle2, Clock3, Target } from "lucide-react";

export default function AnalyticsPage({ tasks = [], syllabus = [], sessions = [], weekly = null }) {
  const stats = useMemo(() => {
    const completed = tasks.filter(task => task.status === "completed").length;
    const pending = tasks.filter(task => !["completed", "cancelled"].includes(task.status)).length;
    const cancelled = tasks.filter(task => task.status === "cancelled").length;
    const taskPercent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    const topicDone = syllabus.filter(topic => topic.status === "completed").length;
    const topicPercent = syllabus.length ? Math.round(topicDone / syllabus.length * 100) : 0;
    const focusMinutes = sessions.filter(session => session.status === "completed").reduce((sum, session) => sum + (Number(session.duration_minutes) || 0), 0);
    const byPriority = ["urgent", "high", "medium", "low"].map(priority => ({ priority, count: tasks.filter(task => task.priority === priority && !["completed", "cancelled"].includes(task.status)).length }));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dueSoon = tasks.filter(task => task.due_date && !["completed", "cancelled"].includes(task.status)).filter(task => {
      const due = new Date(String(task.due_date) + "T00:00:00");
      const days = (due - today) / 86400000;
      return days >= 0 && days <= 7;
    }).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
    return { completed, pending, cancelled, taskPercent, topicDone, topicPercent, focusMinutes, byPriority, dueSoon };
  }, [tasks, syllabus, sessions]);
  const week = weekly?.days || [];
  const maxMinutes = Math.max(60, ...week.map(day => Number(day.completed_minutes) || 0));

  return <section className="analytics-page">
    <div className="page-heading"><div><div className="eyebrow">YOUR LEARNING DATA</div><h1>Progress &amp; analytics</h1><p className="muted">A clear view of the work recorded in your account.</p></div></div>
    <div className="analytics-metrics">
      <Metric icon={Activity} value={stats.taskPercent + "%"} label="Task completion" />
      <Metric icon={CheckCircle2} value={stats.completed + "/" + tasks.length} label="Tasks completed" />
      <Metric icon={Clock3} value={stats.focusMinutes + " min"} label="Completed focus time" />
      <Metric icon={Target} value={stats.topicDone + "/" + syllabus.length} label="Topics completed" />
    </div>

    <div className="analytics-overview-grid">
      <section className="panel analytics-progress-panel">
        <div className="analytics-panel-title"><div><span className="eyebrow">COMPLETION</span><h2>Progress overview</h2></div></div>
        <Progress label="Task progress" value={stats.taskPercent} detail={stats.pending + " active · " + stats.completed + " completed · " + stats.cancelled + " cancelled"} />
        <Progress label="Syllabus progress" value={stats.topicPercent} detail={stats.topicDone + " of " + syllabus.length + " recorded topics completed"} />
      </section>
      <section className="panel analytics-priority-panel">
        <div className="analytics-panel-title"><div><span className="eyebrow">WORKLOAD</span><h2>Open tasks by priority</h2></div></div>
        {stats.byPriority.map(item => <div className="analytics-priority-row" key={item.priority}><span><i className={"priority-mark " + item.priority} />{item.priority}</span><strong>{item.count}</strong></div>)}
        <p className="muted">Priorities are calculated from unfinished tasks.</p>
      </section>
    </div>

    <section className="panel analytics-weekly">
      <div className="analytics-panel-title"><div><span className="eyebrow">LAST SEVEN DAYS</span><h2>Weekly study activity</h2><p className="muted">{weekly ? weekly.start_date + " — " + weekly.end_date : "Your latest seven days"}</p></div><strong className="analytics-total">{weekly?.completed_minutes || 0}<small> min completed</small></strong></div>
      {week.length ? <div className="analytics-chart" role="img" aria-label="Completed study minutes by day">{week.map(day => <div className="analytics-chart-column" key={day.date} title={day.completed_minutes + " completed minutes"}><div className="analytics-chart-track"><span style={{ height: Math.max(day.completed_minutes ? 5 : 0, day.completed_minutes / maxMinutes * 100) + "%" }} /></div><b>{day.completed_minutes}</b><small>{day.label}</small></div>)}</div> : <div className="analytics-empty"><Activity size={19} /><b>No study activity recorded yet</b><p>Generate a plan and mark sessions completed to build your weekly report.</p></div>}
      <div className="analytics-summary-row"><span>Completed sessions</span><strong>{weekly?.completed_sessions || 0}</strong></div>
      <div className="analytics-summary-row"><span>Missed sessions</span><strong>{weekly?.missed_sessions || 0}</strong></div>
    </section>

    <div className="analytics-lower-grid">
      <section className="panel"><div className="analytics-panel-title"><div><span className="eyebrow">BY SUBJECT</span><h2>Subject study time</h2></div></div>{weekly?.subjects?.length ? weekly.subjects.map(item => <div className="analytics-summary-row" key={item.subject_id ?? "unassigned"}><span>{item.subject_name}</span><strong>{item.completed_minutes} min</strong></div>) : <p className="muted">Completed sessions linked to subjects will appear here.</p>}</section>
      <section className="panel"><div className="analytics-panel-title"><div><span className="eyebrow">COMING UP</span><h2>Upcoming deadlines</h2></div></div>{stats.dueSoon.length ? stats.dueSoon.map(task => <div className="analytics-summary-row" key={task.id}><span>{task.title}</span><strong>{task.due_date}</strong></div>) : <p className="muted">No active task deadlines in the next seven days.</p>}</section>
    </div>
  </section>;
}

function Metric({ icon: Icon, value, label }) {
  return <article className="analytics-metric"><Icon size={16} /><strong>{value}</strong><span>{label}</span></article>;
}

function Progress({ label, value, detail }) {
  return <div className="analytics-progress-item"><div><b>{label}</b><strong>{value}%</strong></div><div className="analytics-progress-track"><span style={{ width: value + "%" }} /></div><small>{detail}</small></div>;
}
