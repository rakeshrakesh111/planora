import React from "react";
export default function AnalyticsPage({tasks=[],syllabus=[],sessions=[]}){
 const done=tasks.filter(t=>t.status==="completed").length, percent=tasks.length?Math.round(done/tasks.length*100):0;
 const minutes=sessions.filter(s=>s.status==="completed").reduce((n,s)=>n+(s.duration_minutes||0),0);
 const topics=syllabus.filter(s=>s.status==="completed").length;
 return <section><div className="page-heading"><div><div className="eyebrow">YOUR LEARNING DATA</div><h1>Progress & analytics</h1><p className="muted">Based on the records saved in your account.</p></div></div><div className="stat-grid">{[[percent+"%","Task completion"],[done+" / "+tasks.length,"Tasks completed"],[minutes+" min","Recorded focus time"],[topics+" / "+syllabus.length,"Topics completed"]].map(([v,l])=><article className="stat-card" key={l}><div><strong>{v}</strong><small>{l}</small></div></article>)}</div><section className="panel"><h2>Task completion</h2><div className="completion-track"><span style={{width:percent+"%"}}/></div></section></section>;
}
