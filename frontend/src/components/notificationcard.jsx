import React from "react";
export default function NotificationCard({ title, message, tone = "info", onDismiss }) {
 return <section role="status" className={tone==="error"?"alert":"panel"} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:14}}>
  <div><strong style={{fontSize:12}}>{title}</strong><p style={{fontSize:11,color:"var(--muted)",margin:"5px 0 0"}}>{message}</p></div>
  {onDismiss&&<button className="icon-btn" type="button" aria-label="Dismiss notification" onClick={onDismiss}>×</button>}
 </section>;
}
