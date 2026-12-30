import React from "react";
import { NavLink } from "react-router-dom";
import { Activity, BookOpen, CalendarDays, ClipboardList, GraduationCap, LayoutDashboard, RefreshCw, Sparkles, Target } from "lucide-react";
const links = [["Overview","/",LayoutDashboard],["Subjects","/subjects",BookOpen],["Tasks","/tasks",ClipboardList],["Timetable","/timetable",CalendarDays],["Syllabus","/syllabus",BookOpen],["Exams","/exams",GraduationCap],["Revision","/revision",RefreshCw],["Study planner","/planner",Sparkles],["Targets","/targets",Target],["Analytics","/analytics",Activity]];
export default function Sidebar({ onNavigate }) {
 return <aside className="sidebar"><div className="side-brand"><div className="brand-mark">P</div><div><b>PLANORA</b><small>STUDENT WORKSPACE</small></div></div><nav aria-label="Main navigation">{links.map(([label,path,Icon])=><NavLink key={path} to={path} end={path==="/"} className={({isActive})=>isActive?"nav-item active":"nav-item"} onClick={onNavigate}><Icon size={18}/><span>{label}</span></NavLink>)}</nav></aside>;
}
