
import { useState } from "react";
import "./styles/global.css";

const initialTasks = [
  { id: 1, title: "Complete Python assignment", subject: "Programming", time: "10:30 AM", done: false },
  { id: 2, title: "Revise Data Structures", subject: "Computer Science", time: "12:00 PM", done: true },
  { id: 3, title: "Prepare for Mathematics quiz", subject: "Mathematics", time: "04:00 PM", done: false },
  { id: 4, title: "Read Machine Learning notes", subject: "AI & ML", time: "06:00 PM", done: false },
];

const schedule = [
  { time: "09:00 AM", title: "Data Structures", detail: "Chapter 04 · Arrays and Linked Lists", color: "blue", status: "Completed" },
  { time: "11:00 AM", title: "Python Programming", detail: "Practice session · 60 minutes", color: "purple", status: "In progress" },
  { time: "02:00 PM", title: "Mathematics", detail: "Problem solving · 45 minutes", color: "orange", status: "Upcoming" },
  { time: "04:30 PM", title: "Machine Learning", detail: "Introduction to ML algorithms", color: "green", status: "Upcoming" },
];

const weeklyData = [
  { day: "Mon", value: 65 },
  { day: "Tue", value: 85 },
  { day: "Wed", value: 45 },
  { day: "Thu", value: 95 },
  { day: "Fri", value: 70 },
  { day: "Sat", value: 55 },
  { day: "Sun", value: 35 },
];

const navigation = [
  { icon: "⌂", label: "Overview" },
  { icon: "▦", label: "My Schedule" },
  { icon: "✓", label: "My Tasks" },
  { icon: "▤", label: "Subjects" },
  { icon: "◷", label: "Analytics" },
];

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [tasks, setTasks] = useState(initialTasks);

  const completedTasks = tasks.filter((task) => task.done).length;
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <span>PLANORA</span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${activePage === item.label ? "active" : ""}`}
              onClick={() => setActivePage(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.label === "My Tasks" && (
                <span className="nav-count">{tasks.length - completedTasks}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <h3>Make every hour count.</h3>
            <p>Your goals are built one focused session at a time.</p>
          </div>

          <button className="nav-item settings-button" onClick={() => setActivePage("Settings")}>
            <span className="nav-icon">⚙</span>
            Settings
          </button>

          <div className="profile">
            <div className="avatar">ST</div>
            <div className="profile-info">
              <strong>Student</strong>
              <span>Personal workspace</span>
            </div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <span className="today-date">{today}</span>
            <button className="notification-button" aria-label="Notifications">♧</button>
            <div className="top-avatar">ST</div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <div className="eyebrow">YOUR PERSONAL PRODUCTIVITY SPACE</div>
              <h1>Good day, Student <span>✦</span></h1>
              <p>Make today meaningful. A little progress every day adds up.</p>
            </div>
            <div className="welcome-decoration">
              <div className="decoration-circle circle-one"></div>
              <div className="decoration-circle circle-two"></div>
              <div className="decoration-text">PLAN<br />YOUR<br />DAY.</div>
            </div>
          </section>

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Study time planned</span>
                <span className="stat-icon blue-bg">◷</span>
              </div>
              <div className="stat-value">4.5 <small>hrs</small></div>
              <div className="stat-note">Today's planned focus time</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Tasks completed</span>
                <span className="stat-icon green-bg">✓</span>
              </div>
              <div className="stat-value">{completedTasks} <small>/ {tasks.length}</small></div>
              <div className="stat-note">Keep moving forward</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Upcoming sessions</span>
                <span className="stat-icon purple-bg">▦</span>
              </div>
              <div className="stat-value">3</div>
              <div className="stat-note">Remaining study sessions</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Free time detected</span>
                <span className="stat-icon orange-bg">✧</span>
              </div>
              <div className="stat-value">2.5 <small>hrs</small></div>
              <div className="stat-note">Potential time available today</div>
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="panel schedule-panel">
              <div className="panel-heading">
                <div>
                  <h2>Today's schedule</h2>
                  <p>Your planned learning sessions</p>
                </div>
                <button className="text-button" onClick={() => setActivePage("My Schedule")}>
                  View schedule →
                </button>
              </div>

              <div className="schedule-list">
                {schedule.map((item) => (
                  <div className="schedule-item" key={item.title}>
                    <div className="schedule-time">{item.time}</div>
                    <div className={`schedule-dot ${item.color}`}></div>
                    <div className="schedule-details">
                      <strong>{item.title}</strong>
                      <span>{item.detail}</span>
                    </div>
                    <span className={`status status-${item.status.toLowerCase().replace(" ", "-")}`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel productivity-panel">
              <div className="panel-heading">
                <div>
                  <h2>Weekly activity</h2>
                  <p>Your study consistency</p>
                </div>
                <span className="chart-period">This week⌄</span>
              </div>

              <div className="chart-summary">
                <strong>72%</strong>
                <span className="chart-positive">Weekly goal progress</span>
              </div>

              <div className="bar-chart">
                {weeklyData.map((item) => (
                  <div className="bar-column" key={item.day}>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${item.value}%` }}></div>
                    </div>
                    <span>{item.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bottom-grid">
            <div className="panel tasks-panel">
              <div className="panel-heading">
                <div>
                  <h2>My tasks</h2>
                  <p>Stay on top of your priorities</p>
                </div>
                <span className="task-counter">{completedTasks} completed</span>
              </div>

              <div className="task-list">
                {tasks.map((task) => (
                  <label className={`task-item ${task.done ? "task-done" : ""}`} key={task.id}>
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => toggleTask(task.id)}
                    />
                    <span className="custom-checkbox">{task.done ? "✓" : ""}</span>
                    <span className="task-copy">
                      <strong>{task.title}</strong>
                      <small>{task.subject}</small>
                    </span>
                    <span className="task-time">{task.time}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="panel free-time-panel">
              <div className="panel-heading">
                <div>
                  <h2>Make time count</h2>
                  <p>Put your available time to good use</p>
                </div>
                <span className="free-time-icon">✦</span>
              </div>

              <div className="free-time-highlight">
                <span>AVAILABLE FREE TIME</span>
                <strong>2h 30m</strong>
                <p>Potential time outside your planned sessions.</p>
              </div>

              <div className="suggestion">
                <div className="suggestion-icon">◎</div>
                <div>
                  <strong>Try a focused study session</strong>
                  <p>Use 25 minutes to revise one topic.</p>
                </div>
              </div>

              <button className="primary-button" onClick={() => setActivePage("My Schedule")}>
                Explore my schedule →
              </button>
            </div>
          </section>

          <footer className="footer">
            <span>© 2026 PLANORA</span>
            <span>Your time. Your plan. Your progress.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
