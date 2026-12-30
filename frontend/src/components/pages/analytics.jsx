import React, { useMemo } from "react";

export default function AnalyticsPage({ tasks = [], syllabus = [], sessions = [] }) {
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
  return <section>
    <div className="page-heading"><div><div className="eyebrow">YOUR LEARNING DATA</div><h1>Progress & analytics</h1><p className="muted">A clear view of the work recorded in your account.</p></div></div>
    <div className="stat-grid">
      {[[stats.taskPercent + "%", "Task completion"], [stats.completed + " / " + tasks.length, "Tasks completed"], [stats.focusMinutes + " min", "Completed focus time"], [stats.topicDone + " / " + syllabus.length, "Topics completed"]].map(([value, label]) => <article className="stat-card" key={label}><div><strong>{value}</strong><small>{label}</small></div></article>)}
    </div>
    <div className="dashboard-grid">
      <section className="panel"><h2>Task progress</h2><div className="completion-track"><span style={{ width: stats.taskPercent + "%" }} /></div><p className="muted">{stats.pending} active · {stats.completed} completed · {stats.cancelled} cancelled</p><h2>Syllabus progress</h2><div className="completion-track"><span style={{ width: stats.topicPercent + "%" }} /></div><p className="muted">{stats.topicPercent}% of recorded topics completed</p></section>
      <section className="panel"><h2>Open tasks by priority</h2>{stats.byPriority.map(item => <div className="analytics-row" key={item.priority}><span>{item.priority}</span><strong>{item.count}</strong></div>)}<p className="muted">Priorities are calculated from unfinished tasks.</p></section>
    </div>
    <section className="panel"><h2>Upcoming deadlines</h2>{stats.dueSoon.length ? stats.dueSoon.map(task => <div className="analytics-row" key={task.id}><span>{task.title}</span><strong>{task.due_date}</strong></div>) : <p className="muted">No active task deadlines in the next seven days.</p>}</section>
  </section>;
}
