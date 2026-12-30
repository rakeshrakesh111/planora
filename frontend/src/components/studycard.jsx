import React from "react";
export default function StudyCard({ title, subtitle, minutes, status = "planned", onComplete, onMissed }) {
 return <article className="panel" style={{display:"flex",alignItems:"center",gap:14,justifyContent:"space-between",marginBottom:10}}>
  <div style={{minWidth:0}}><strong style={{fontSize:13}}>{title}</strong><small style={{display:"block",color:"var(--muted)",marginTop:5}}>{subtitle} · {minutes} min</small></div>
  <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}><span className={"status "+status}>{status}</span>{status==="planned"&&<><button className="small-action" onClick={onComplete}>Complete</button><button className="delete-btn" onClick={onMissed}>Missed</button></>}</div>
 </article>;
}
