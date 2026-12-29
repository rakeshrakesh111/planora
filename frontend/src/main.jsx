import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles.css";

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("PLANORA render error:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <main style={{minHeight:"100vh",display:"grid",placeContent:"center",padding:24,background:"#0b1020",color:"#e8ebf5",fontFamily:"Arial,sans-serif"}}>
          <section style={{maxWidth:560,padding:28,border:"1px solid #70404c",borderRadius:16,background:"#121a2d"}}>
            <div style={{fontSize:12,letterSpacing:2,color:"#a99eff",fontWeight:700}}>PLANORA</div>
            <h1 style={{fontSize:25,marginBottom:8}}>The page could not load.</h1>
            <p style={{color:"#aab4ca",lineHeight:1.6}}>A display error occurred. Refresh the page. If it continues, share the technical message below.</p>
            <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",padding:12,borderRadius:8,background:"#0b1020",color:"#ffb7c2",fontSize:12}}>{this.state.error?.message || "Unknown display error"}</pre>
            <button onClick={() => window.location.reload()} style={{padding:"11px 16px",border:0,borderRadius:8,background:"#8172f2",color:"white",fontWeight:700,cursor:"pointer"}}>Reload PLANORA</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter><App /></BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);
