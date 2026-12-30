import React from "react";
export default function Navbar({ title = "PLANORA", subtitle = "Student workspace", actions = null }) {
  return <header className="topbar"><div><strong>{title}</strong><small style={{display:"block",color:"var(--muted)",marginTop:3}}>{subtitle}</small></div>{actions}</header>;
}
