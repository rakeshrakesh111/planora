import React,{useState} from "react";
export default function LoginPage({onSubmit,onRegister,busy=false,error=""}){
 const [email,setEmail]=useState(""),[password,setPassword]=useState("");
 return <form className="auth-card" onSubmit={e=>{e.preventDefault();onSubmit?.({email,password});}}><div className="eyebrow">WELCOME BACK</div><h1>Sign in</h1><p className="muted">Continue with your PLANORA workspace.</p><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<div className="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy?"Signing in…":"Sign in"}</button><button type="button" className="link-btn" onClick={onRegister}>Create an account</button></form>;
}
