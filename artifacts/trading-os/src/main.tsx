import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
const DemoWorkspace = React.lazy(() => import("./login/DemoWorkspace"));
const App = React.lazy(() => import("./App"));
import {
  getAuthPersistence,
  login,
  logout,
  me,
  register,
  requestPasswordReset,
  setAuthPersistence,
  supabase,
  updatePassword,
} from "./api";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, Check } from "lucide-react";
import "./index.css";
import CinematicBackground, { useReducedMotion } from "./login/CinematicBackground";
import Arrival from "./login/Arrival";
import gsap from "gsap";
import "./login/login.css";
import { NotificationCenterProvider } from "./notifications/NotificationCenter";
import Jarvis from "./jarvis/Jarvis";
import { JARVIS_ENABLED } from "./jarvis/app-bridge";
import { installAutomaticRefresh } from "./live-refresh";

// Keep one coherent application version when a freshly deployed service
// worker takes control of an already-open PWA/browser tab. Without this, the
// old shell can request lazy chunks from the new deployment and briefly show
// an outdated or incomplete Onkar AI workspace.
if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  const replacingExistingWorker = Boolean(navigator.serviceWorker.controller);
  let reloadingForUpdate = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!replacingExistingWorker || reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
  });
}

// Keep server-backed screens fresh after mobile suspension, reconnects and
// ordinary foreground use. The service worker is checked separately so a new
// deployment replaces the app shell automatically without clearing auth.
installAutomaticRefresh();

// Suppress the harmless "ResizeObserver loop limit exceeded" browser error.
if (typeof window !== "undefined") {
  const _onerror = window.onerror;
  window.onerror = (msg, ...rest) => {
    if (typeof msg === "string" && msg.includes("ResizeObserver")) return true;
    return _onerror ? _onerror(msg, ...rest) : false;
  };
  window.addEventListener("error", (e) => {
    if (e.message && e.message.includes("ResizeObserver")) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);
}

/* ─────────────────────────────────────────────────────────────
   Auth Screen
───────────────────────────────────────────────────────────── */
function AuthScreen({ onAuthed, onDemo }: { onAuthed: () => void; onDemo: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => getAuthPersistence());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const remembered = localStorage.getItem("tradex_remembered_email");
    if (remembered) {
      setEmail(remembered);
    }
  }, []);

  const submit = async () => {
    setErr(null);
    if (!email.trim() || !password) { setErr("Email and password are required."); return; }
    if (password.length < 6) { setErr("Password must be at least 6 characters."); return; }
    setBusy(true);
    try {
      setAuthPersistence(rememberMe);
      if (mode === "login") {
        await login(email.trim().toLowerCase(), password);
        if (rememberMe) {
          localStorage.setItem("tradex_remembered_email", email.trim().toLowerCase());
        } else {
          localStorage.removeItem("tradex_remembered_email");
        }
      } else {
        await register(email.trim().toLowerCase(), password);
      }
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) onAuthed();
      else setNotice("Check your email to confirm your account, then sign in.");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      setErr(msg === "unauthorized" ? "Invalid email or password." : msg);
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    setErr(null);
    setNotice(null);
    if (!email.trim()) { setErr("Enter your email address first."); return; }
    setBusy(true);
    try {
      await requestPasswordReset(email.trim().toLowerCase());
      setNotice("Password reset email sent. Check your inbox.");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not send reset email.");
    } finally {
      setBusy(false);
    }
  };

  const screen = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const context = gsap.context(() => {
      if (!reduced) gsap.from(".otx-enter", { y: 20, opacity: 0, duration: .9, stagger: .12, ease: "power3.out" });
    }, screen);
    return () => context.revert();
  }, [reduced]);

  return (
    <div className="otx-login" ref={screen}>
      <CinematicBackground />
      <div className="otx-vignette" aria-hidden="true" />
      <header className="otx-login-header otx-enter">
        <a className="otx-brand" href="/" aria-label="Onkar TradeX home"><img src="/onkar-tradex-logo.png" alt="" /><span>ONKAR<span>TRADEX</span></span></a>
        <span className="otx-header-note"><i /> YOUR PRIVATE TRADING WORKSPACE</span>
      </header>
      <main className="otx-login-layout">
        <section className="otx-editorial otx-enter" aria-label="Trading workspace introduction">
          <span className="otx-eyebrow"><i /> PRECISION. DISCIPLINE. PERSPECTIVE.</span>
          <h1>A clearer edge.<br /><span>A stronger you.</span></h1>
          <p>Turn market insight into measured action.<br />Your journal, your strategy, your next chapter.</p>
          <div className="otx-editorial-rule" />
          <div className="otx-capabilities"><span>01 <b>Journal</b></span><span>02 <b>Analyze</b></span><span>03 <b>Evolve</b></span></div>
        </section>
        <section className="otx-auth-card otx-enter" aria-labelledby="auth-title">
          <div className="otx-card-kicker"><ShieldCheck size={16} /> THE TRADER’S WORKSPACE <span><ArrowRight size={14} /></span></div>
          <h2 id="auth-title">{mode === "login" ? "Welcome back." : "Build your edge."}</h2>
          <p className="otx-card-description">{mode === "login" ? "Your next session starts with clarity." : "Create your private trading workspace."}</p>
          <div className="otx-auth-tabs" aria-label="Account access">
            {(["login", "register"] as const).map(m => <button key={m} type="button" aria-pressed={mode === m} disabled={busy} onClick={() => {setMode(m); setErr(null); setNotice(null);}}>{m === "login" ? "Sign in" : "Create account"}</button>)}
          </div>
          <form onSubmit={event => {event.preventDefault(); if (!busy) void submit();}} aria-busy={busy}>
            <label htmlFor="otx-email">Email address</label>
            <div className="otx-input"><Mail size={17} /><input id="otx-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} disabled={busy} /></div>
            <label htmlFor="otx-password">Password</label>
            <div className="otx-input"><Lock size={17} /><input id="otx-password" name="password" type={showPassword ? "text" : "password"} required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            <div className="otx-auth-options"><label><input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} disabled={busy} />Remember me</label>{mode === "login" && <button type="button" onClick={forgotPassword} disabled={busy}>Forgot password?</button>}</div>
            {err && <div className="otx-auth-error" role="alert">{err}</div>}
            {notice && <div className="otx-auth-notice" role="status">{notice}</div>}
            <button type="submit" className="otx-submit" disabled={busy}><span>{busy ? "Please wait…" : mode === "login" ? "Enter workspace" : "Create workspace"}</span><ArrowRight size={18} /></button>
          </form>
          <button type="button" className="otx-demo-button" onClick={onDemo} disabled={busy}>Try demo · No signup needed</button>
          <div className="otx-card-footer"><ShieldCheck size={14} /><span>Private by design. Focused on you.</span></div>
        </section>
      </main>
      <footer className="otx-login-footer otx-enter"><span>ONKAR TRADEX <b> / </b> BUILT FOR THE LONG GAME</span><span><i /> SIMULATED MARKET VISUALIZATION · NOT LIVE PRICES</span></footer>
    </div>
  );
}

function PasswordRecoveryScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (password.length < 8) { setError("Use at least 8 characters."); return; }
    setBusy(true); setError("");
    try { await updatePassword(password); onDone(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "Could not update password."); }
    finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-slate-100">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h1 className="text-xl font-bold">Set a new password</h1>
        <p className="text-sm text-slate-400 mt-1 mb-5">Choose a new password to finish recovering your account.</p>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="New password"
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-3" />
        {error && <p className="text-rose-400 text-xs mt-2">{error}</p>}
        <button onClick={submit} disabled={busy} className="w-full mt-4 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold">
          {busy ? "Updating…" : "Update password"}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Root / Splash
───────────────────────────────────────────────────────────── */
function Root() {
  const [demo, setDemo] = useState(false);
  const [status, setStatus] = useState<"checking" | "out" | "in" | "recovery">("checking");

  useEffect(() => {
    let active = true;
    // Restore the persisted session without making startup depend on a network
    // round-trip. The auth listener then owns all later session transitions.
    supabase.auth.getSession().then(({ data, error }) => {
      if (active) setStatus(!error && data.session ? "in" : "out");
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") setStatus("recovery");
      else setStatus(session ? "in" : "out");
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  if (status === "checking") {
    const candles = [
      { bull: true,  bodyH: 55, bodyBot: 30, wTop: 20, wBot: 15, delay: "0s"   },
      { bull: false, bodyH: 35, bodyBot: 55, wTop: 15, wBot: 12, delay: "0.1s" },
      { bull: true,  bodyH: 65, bodyBot: 15, wTop: 12, wBot: 12, delay: "0.2s" },
      { bull: true,  bodyH: 40, bodyBot: 40, wTop: 22, wBot: 14, delay: "0.3s" },
      { bull: false, bodyH: 50, bodyBot: 35, wTop: 15, wBot: 18, delay: "0.4s" },
      { bull: true,  bodyH: 70, bodyBot: 12, wTop: 8,  wBot: 10, delay: "0.5s" },
      { bull: true,  bodyH: 45, bodyBot: 32, wTop: 16, wBot: 14, delay: "0.6s" },
    ];
    return (
      <div style={{
        height: "100dvh", width: "100%", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", overflow: "hidden",
        background: "linear-gradient(160deg,#060c1a 0%,#0a0f1e 60%,#030810 100%)",
        fontFamily: "'Inter', sans-serif",
      }}>
        <style>{`
          @keyframes otx-cup  { 0%{transform:scaleY(0.1);opacity:.3} 60%{transform:scaleY(1.12)} 100%{transform:scaleY(1);opacity:1} }
          @keyframes otx-cdown{ 0%{transform:scaleY(0.1);opacity:.3} 60%{transform:scaleY(1.08)} 100%{transform:scaleY(1);opacity:1} }
          @keyframes otx-wick { 0%{transform:scaleY(0);opacity:0} 100%{transform:scaleY(1);opacity:.65} }
          @keyframes otx-scan { 0%{transform:translateX(0);opacity:0} 5%{opacity:1} 90%{opacity:1} 100%{transform:translateX(240px);opacity:0} }
          @keyframes otx-pl   { 0%{transform:scaleX(0);opacity:0} 100%{transform:scaleX(1);opacity:1} }
          @keyframes otx-rise { 0%{opacity:0;transform:translateY(14px)} 100%{opacity:1;transform:translateY(0)} }
          @keyframes otx-glow { 0%,100%{opacity:.55;transform:scale(1)} 50%{opacity:1;transform:scale(1.1)} }
          @keyframes otx-dot  { 0%,100%{opacity:.15;transform:scale(.8)} 50%{opacity:1;transform:scale(1.2)} }
          @keyframes otx-float{ 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        `}</style>

        <div style={{ position:"relative", width:240, height:130, marginBottom:36,
          animation:"otx-float 4s ease-in-out 1.2s infinite" }}>
          {[0,33,66,100].map((p) => (
            <div key={p} style={{ position:"absolute", left:0, right:0, top:`${p}%`,
              height:1, background:"rgba(255,255,255,0.04)" }} />
          ))}
          <div style={{ position:"absolute", left:"20%", right:"20%", top:"10%", bottom:"10%",
            background:"radial-gradient(ellipse,rgba(245,158,11,0.07) 0%,transparent 70%)",
            pointerEvents:"none" }} />
          <div style={{ position:"absolute", top:0, bottom:0, width:1,
            background:"linear-gradient(180deg,transparent,rgba(245,158,11,0.9),transparent)",
            animation:"otx-scan 2.4s ease-in-out 0.8s infinite", zIndex:10 }} />
          {candles.map((c, i) => (
            <div key={i} style={{ position:"absolute", left:i*33+8, width:18, top:0, bottom:0,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <div style={{ position:"absolute", width:2, borderRadius:1,
                background: c.bull ? "#22c55e" : "#ef4444",
                height:c.wTop, bottom:c.bodyBot+c.bodyH,
                transformOrigin:"bottom center",
                animation:`otx-wick .45s ease-out ${c.delay} both` }} />
              <div style={{ position:"absolute", width:14, borderRadius:3,
                height:c.bodyH, bottom:c.bodyBot,
                background: c.bull ? "linear-gradient(180deg,#4ade80,#16a34a)" : "linear-gradient(180deg,#f87171,#dc2626)",
                boxShadow: c.bull ? "0 0 10px rgba(34,197,94,0.45)" : "0 0 10px rgba(239,68,68,0.45)",
                transformOrigin: c.bull ? "bottom center" : "top center",
                animation:`${c.bull?"otx-cup":"otx-cdown"} .6s cubic-bezier(.34,1.56,.64,1) ${c.delay} both` }} />
              <div style={{ position:"absolute", width:2, borderRadius:1,
                background: c.bull ? "#22c55e" : "#ef4444",
                height:c.wBot, bottom:c.bodyBot-c.wBot,
                transformOrigin:"top center",
                animation:`otx-wick .45s ease-out ${c.delay} both` }} />
            </div>
          ))}
          <div style={{ position:"absolute", left:0, right:0, bottom:50,
            borderTop:"1px dashed rgba(245,158,11,0.4)",
            transformOrigin:"left center", animation:"otx-pl 1s ease-out 1s both" }} />
          <div style={{ position:"absolute", right:0, bottom:42,
            background:"rgba(245,158,11,0.15)", border:"1px solid rgba(245,158,11,0.4)",
            borderRadius:4, padding:"1px 5px",
            fontSize:9, fontWeight:700, color:"#fbbf24", fontFamily:"monospace",
            animation:"otx-rise .5s ease-out 1.5s both" }}>1.2847</div>
        </div>

        <div style={{ animation:"otx-rise .6s ease-out .85s both", display:"flex",
          flexDirection:"column", alignItems:"center", gap:10 }}>
          <div style={{ position:"relative", width:64, height:64 }}>
            <div style={{ position:"absolute", inset:-6, borderRadius:"50%",
              background:"rgba(245,158,11,0.25)", filter:"blur(14px)",
              animation:"otx-glow 2.5s ease-in-out infinite" }} />
            <img src="/onkar-tradex-logo.png" alt="Onkar TradeX" style={{
              width:64, height:64, objectFit:"contain", position:"relative",
              filter:"drop-shadow(0 0 16px rgba(245,158,11,0.75))" }} />
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontFamily:"'Sora',sans-serif", fontSize:22, fontWeight:900,
              letterSpacing:-0.5,
              background:"linear-gradient(90deg,#fbbf24 0%,#f59e0b 45%,#ffffff 100%)",
              WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
              Onkar TradeX
            </div>
            <div style={{ color:"#334155", fontSize:11, marginTop:3,
              letterSpacing:"0.08em", textTransform:"uppercase" }}>
              Your Personal Trading OS
            </div>
          </div>
          <div style={{ display:"flex", gap:7, marginTop:4 }}>
            {[0,1,2].map((i) => (
              <div key={i} style={{ width:7, height:7, borderRadius:"50%",
                background:"linear-gradient(135deg,#f59e0b,#fbbf24)",
                animation:`otx-dot 1.4s ease-in-out ${i*0.22}s infinite` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (status === "out" && demo) return <React.Suspense fallback={<div className="otx-workspace-loading">Opening demo…</div>}><Arrival><DemoWorkspace onExit={() => setDemo(false)} /></Arrival></React.Suspense>;
  if (status === "out") return <AuthScreen onAuthed={() => setStatus("in")} onDemo={() => setDemo(true)} />;
  if (status === "recovery") return <PasswordRecoveryScreen onDone={() => setStatus("in")} />;
  return <React.Suspense fallback={<div className="otx-workspace-loading" role="status">Opening your workspace…</div>}><Arrival><App onLogout={async () => {
    try {
      await logout();
    } catch {
      // Local auth data is cleared by logout even if the remote revoke fails.
    } finally {
      setStatus("out");
    }
  }} />{JARVIS_ENABLED && <Jarvis />}</Arrival></React.Suspense>;
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <NotificationCenterProvider><Root /></NotificationCenterProvider>
  </React.StrictMode>
);
