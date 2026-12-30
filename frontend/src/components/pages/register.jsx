import React,{useState} from "react";
export default function RegisterPage({onSubmit,onLogin,busy=false,error=""}){
 const [full_name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState("");
 return <form className="auth-card" onSubmit={e=>{e.preventDefault();onSubmit?.({full_name,email,password});}}><div className="eyebrow">START WITH A PLAN</div><h1>Create account</h1><label>Full name<input required minLength="2" value={full_name} onChange={e=>setName(e.target.value)}/></label><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<div className="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy?"Creating…":"Create account"}</button><button type="button" className="link-btn" onClick={onLogin}>Already registered? Sign in</button></form>;
}
