import React, { useMemo } from "react";

export default function AnalyticsPage({ tasks = [], syllabus = [], sessions = [], weekly = null }) {
  const stats = useMemo(() => {
    const completed = tasks.filter(task => task.status === "completed").length;
    const pending = tasks.filter(task => !["completed", "cancelled"].includes(task.status)).length;
    const cancelled = tasks.filter(task => task.status === "cancelled").length;
    const taskPercent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    const topicDone = syllabus.filter(topic => topic.status === "completed").length;
    const topicPercent = syllabus.length ? Math.round(topicDone / syllabus.length * 100) : 0;
    const focusMinutes = sessions.filter(session => session.status === "completed")
      .reduce((sum, session) => sum + (Number(session.duration_minutes) || 0), 0);
    const byPriority = ["urgent", "high", "medium", "low"].map(priority => ({
      priority, count: tasks.filter(task => task.priority === priority && !["completed", "cancelled"].includes(task.status)).length,
    }));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dueSoon = tasks.filter(task => task.due_date && !["completed", "cancelled"].includes(task.status))
      .filter(task => { const due = new Date(String(task.due_date) + "T00:00:00"); const days = (due - today) / 86400000; return days >= 0 && days <= 7; })
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
    return { completed, pending, cancelled, taskPercent, topicDone, topicPercent, focusMinutes, byPriority, dueSoon };
  }, [tasks, syllabus, sessions]);
  const week = weekly?.days || [];
  const maxMinutes = Math.max(60, ...week.map(day => Number(day.completed_minutes) || 0));
  return <section>
    <div className="page-heading"><div><div className="eyebrow">YOUR LEARNING DATA</div><h1>Progress & analytics</h1><p className="muted">A clear view of the work recorded in your account.</p></div></div>
    <div className="stat-grid">
      {[[stats.taskPercent + "%", "Task completion"], [stats.completed + " / " + tasks.length, "Tasks completed"], [stats.focusMinutes + " min", "Completed focus time"], [stats.topicDone + " / " + syllabus.length, "Topics completed"]].map(([value, label]) => <article className="stat-card" key={label}><div><strong>{value}</strong><small>{label}</small></div></article>)}
    </div>
    <div className="dashboard-grid">
      <section className="panel"><h2>Task progress</h2><div className="completion-track"><span style={{ width: stats.taskPercent + "%" }} /></div><p className="muted">{stats.pending} active · {stats.completed} completed · {stats.cancelled} cancelled</p><h2>Syllabus progress</h2><div className="completion-track"><span style={{ width: stats.topicPercent + "%" }} /></div><p className="muted">{stats.topicPercent}% of recorded topics completed</p></section>
      <section className="panel"><h2>Open tasks by priority</h2>{stats.byPriority.map(item => <div className="analytics-row" key={item.priority}><span>{item.priority}</span><strong>{item.count}</strong></div>)}<p className="muted">Priorities are calculated from unfinished tasks.</p></section>
    </div>
    <section className="panel weekly-panel"><div className="section-heading"><div><h2>Weekly study activity</h2><p className="muted">{weekly ? weekly.start_date + " — " + weekly.end_date : "Your latest seven days"}</p></div><strong>{weekly?.completed_minutes || 0} min completed</strong></div>
      {week.length ? <div className="weekly-bars">{week.map(day => <div className="weekly-bar-column" key={day.date} title={day.completed_minutes + " completed minutes"}><div className="weekly-bar-track"><span style={{ height: Math.max(day.completed_minutes ? 5 : 0, (day.completed_minutes / maxMinutes) * 100) + "%" }} /></div><b>{day.completed_minutes}</b><small>{day.label}</small></div>)}</div> : <p className="muted">No saved study sessions in the current seven-day window yet. Generate a plan and mark sessions completed to build this report.</p>}
      <div className="analytics-row"><span>Completed sessions</span><strong>{weekly?.completed_sessions || 0}</strong></div><div className="analytics-row"><span>Missed sessions</span><strong>{weekly?.missed_sessions || 0}</strong></div>
    </section>
    <div className="dashboard-grid">
      <section className="panel"><h2>Subject study time</h2>{weekly?.subjects?.length ? weekly.subjects.map(item => <div className="analytics-row" key={item.subject_id ?? "unassigned"}><span>{item.subject_name}</span><strong>{item.completed_minutes} min</strong></div>) : <p className="muted">Completed sessions linked to subjects will appear here.</p>}</section>
      <section className="panel"><h2>Upcoming deadlines</h2>{stats.dueSoon.length ? stats.dueSoon.map(task => <div className="analytics-row" key={task.id}><span>{task.title}</span><strong>{task.due_date}</strong></div>) : <p className="muted">No active task deadlines in the next seven days.</p>}</section>
    </div>
  </section>;
}
