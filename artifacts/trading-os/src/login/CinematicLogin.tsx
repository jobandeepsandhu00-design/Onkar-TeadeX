import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import gsap from "gsap";
import { useLogin } from "./useLogin";
import {
  useGraphicsQuality,
  type GraphicsQuality,
} from "./GraphicsQualityManager";
import MarketCandlestickBackground from "./MarketCandlestickBackground";
import "./bull-bear.css";
const TradingScene = lazy(() => import("./TradingScene"));
class SceneBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function CinematicLogin({
  onAuthed,
  onPending,
}: {
  onAuthed: () => void;
  onPending: (value: boolean) => void;
}) {
  const graphics = useGraphicsQuality();
  const root = useRef<HTMLDivElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const [introSeen] = useState(() => {
    try {
      return sessionStorage.getItem("onkar-bull-bear-intro") === "1";
    } catch {
      return false;
    }
  });
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const sceneReady = useCallback(() => setReady(true), []);
  const sceneFailed = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);
  const slow = useCallback(
    () => graphics.setQuality("medium"),
    [graphics.setQuality],
  );
  const confirmed = async () => {
    if (!graphics.reduced && root.current) {
      await new Promise<void>((resolve) => {
        gsap
          .timeline({ onComplete: resolve })
          .to(
            ".bv-auth-card",
            { opacity: 0.25, scale: 0.98, duration: 0.25 },
            0,
          )
          .to(
            ".bv-success-light",
            { opacity: 1, scale: 1.2, duration: 0.35 },
            0,
          )
          .to(".bv-market", { scale: 1.08, duration: 0.35 }, 0);
      });
    }
    onAuthed();
  };
  const auth = useLogin(confirmed, onPending);
  useEffect(() => {
    if (introSeen || graphics.reduced) return;
    try {
      sessionStorage.setItem("onkar-bull-bear-intro", "1");
    } catch {}
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      intro.current = tl;
      tl.from(".bv-ambient", { opacity: 0, duration: 0.5 }, 0)
        .from(".bv-brand", { opacity: 0, y: -8, duration: 0.7 }, 0.5)
        .from(".bv-animal-left", { x: -35, opacity: 0, duration: 1 }, 1.2)
        .from(".bv-animal-right", { x: 35, opacity: 0, duration: 1 }, 1.2)
        .from(".bv-scene", { opacity: 0, scale: 0.98, duration: 1 }, 1.2)
        .fromTo(
          ".bv-market",
          { opacity: 0.15 },
          { opacity: 0.5, duration: 0.8 },
          2.2,
        )
        .fromTo(
          ".bv-tickers",
          { opacity: 0.3 },
          { opacity: 1, duration: 0.8 },
          2.2,
        )
        .fromTo(
          ".bv-auth-card",
          { boxShadow: "0 12px 50px #0008" },
          { boxShadow: "0 30px 100px #000a,0 0 35px #d4af3718", duration: 1 },
          3,
        );
    }, root);
    // Slow software renderers must not stretch a four-second introduction indefinitely.
    const deadline = window.setTimeout(() => intro.current?.progress(1), 4200);
    return () => {
      window.clearTimeout(deadline);
      ctx.revert();
    };
  }, [graphics.reduced, introSeen]);
  useEffect(() => {
    if (graphics.moving) intro.current?.play();
    else intro.current?.pause();
  }, [graphics.moving]);
  useEffect(() => {
    if (!graphics.moving || matchMedia("(pointer:coarse)").matches) return;
    const el = root.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      el.style.setProperty("--pointer-x", `${(e.clientX / innerWidth) * 100}%`);
      el.style.setProperty(
        "--pointer-y",
        `${(e.clientY / innerHeight) * 100}%`,
      );
    };
    el.addEventListener("pointermove", move, { passive: true });
    return () => el.removeEventListener("pointermove", move);
  }, [graphics.moving]);
  const show3D = graphics.quality !== "low" && !graphics.reduced && !failed;
  return (
    <div ref={root} className={`bv-login ${graphics.moving ? "" : "bv-still"}`}>
      <div className="bv-ambient" aria-hidden="true">
        <i />
        <i />
      </div>
      <div
        className={`bv-animals ${show3D && ready ? "bv-models-ready" : ""}`}
        aria-hidden="true"
      >
        <img className="bv-animal-left" src="/login/bull.webp" alt="" />
        <img className="bv-animal-right" src="/login/bear.webp" alt="" />
      </div>
      {show3D && (
        <div className="bv-scene" aria-hidden="true">
          <SceneBoundary onFail={sceneFailed}>
            <Suspense fallback={null}>
              <TradingScene
                quality={graphics.quality}
                moving={graphics.moving}
                onSlow={slow}
                onReady={sceneReady}
                onLost={sceneFailed}
              />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      <MarketCandlestickBackground moving={graphics.moving} />
      <header className="bv-header">
        <a className="bv-brand" href="/" aria-label="OnkarTradex home">
          <img src="/onkar-tradex-logo.png" alt="" />
          <span>
            ONKARTRADEX<small>AI TRADING SYSTEM</small>
          </span>
        </a>
        <span className="bv-header-label">THE DISCIPLINED TRADER’S EDGE</span>
      </header>
      <main className="bv-content">
        <div className="bv-title">
          <span>PRECISION IN EVERY MARKET</span>
          <h1>
            BULL OR BEAR.
            <br />
            <em>TRADE WITH DISCIPLINE.</em>
          </h1>
          <p>Your perspective. Your process. Your trading edge.</p>
        </div>
        <section className="bv-auth-card" aria-labelledby="auth-title">
          <div className="bv-card-brand">
            <LockKeyhole size={15} />
            <span>YOUR PRIVATE TRADING TERMINAL</span>
          </div>
          <h2 id="auth-title">
            {auth.mode === "login" ? "Welcome Back" : "Create Your Account"}
          </h2>
          <p className="bv-card-description">
            {auth.mode === "login"
              ? "Clear focus. Confident decisions."
              : "Start building a more disciplined trading routine."}
          </p>
          <div className="bv-tabs">
            {(["login", "register"] as const).map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={auth.mode === mode}
                disabled={auth.busy}
                onClick={() => {
                  auth.setMode(mode);
                  auth.setError("");
                  auth.setNotice("");
                }}
              >
                {mode === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void auth.submit();
            }}
            aria-busy={auth.busy}
          >
            <div className="bv-field">
              <input
                id="otx-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder=" "
                value={auth.email}
                onChange={(e) => auth.setEmail(e.target.value)}
                disabled={auth.busy}
                aria-describedby={auth.error ? "login-error" : undefined}
              />
              <label htmlFor="otx-email">Email address</label>
            </div>
            <div className="bv-field">
              <input
                id="otx-password"
                name="password"
                type={auth.showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  auth.mode === "login" ? "current-password" : "new-password"
                }
                placeholder=" "
                value={auth.password}
                onChange={(e) => auth.setPassword(e.target.value)}
                disabled={auth.busy}
                aria-describedby={auth.error ? "login-error" : undefined}
              />
              <label htmlFor="otx-password">Password</label>
              <button
                type="button"
                aria-label={
                  auth.showPassword ? "Hide password" : "Show password"
                }
                onClick={() => auth.setShowPassword(!auth.showPassword)}
              >
                {auth.showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <div className="bv-options">
              <label>
                <input
                  type="checkbox"
                  checked={auth.remember}
                  onChange={(e) => auth.setRemember(e.target.checked)}
                  disabled={auth.busy}
                />
                Remember me
              </label>
              {auth.mode === "login" && (
                <button type="button" disabled={auth.busy} onClick={auth.reset}>
                  Forgot password?
                </button>
              )}
            </div>
            {auth.error && (
              <p id="login-error" className="bv-error" role="alert">
                {auth.error}
              </p>
            )}
            {auth.notice && (
              <p className="bv-notice" role="status">
                {auth.notice}
              </p>
            )}
            <button
              type="submit"
              className="bv-submit"
              disabled={auth.busy || auth.success}
              onPointerMove={(e) => {
                if (graphics.reduced || e.pointerType !== "mouse" || auth.busy)
                  return;
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.025}px ${(e.clientY - r.top - r.height / 2) * 0.04}px`;
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.translate = "0px 0px";
              }}
            >
              <span>
                {auth.success
                  ? "Access confirmed"
                  : auth.busy
                    ? "Authenticating…"
                    : auth.mode === "login"
                      ? "Enter Trading Terminal"
                      : "Create Account"}
              </span>
              {auth.success ? (
                <Check size={18} />
              ) : auth.busy ? (
                <i className="bv-spinner" />
              ) : (
                <ArrowRight size={18} />
              )}
            </button>
            <span className="bv-sr" role="status">
              {auth.success
                ? "Authentication successful. Opening your terminal."
                : ""}
            </span>
          </form>
          <div className="bv-secure">
            <ShieldCheck size={14} />
            <span>Secure authentication · Private by design</span>
          </div>
        </section>
      </main>
      <footer className="bv-footer">
        <span>BUILT FOR DISCIPLINE. DESIGNED FOR YOU.</span>
        <div className="bv-controls">
          <label>
            Graphics
            <select
              aria-label="Graphics quality"
              value={graphics.quality}
              onChange={(e) =>
                graphics.setQuality(e.target.value as GraphicsQuality)
              }
            >
              {["ultra", "high", "medium", "low"].map((q) => (
                <option key={q} value={q}>
                  {q[0].toUpperCase() + q.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={graphics.reduced}
            aria-pressed={graphics.paused || graphics.reduced}
            onClick={() => graphics.setPaused(!graphics.paused)}
          >
            {graphics.reduced
              ? "Reduced motion"
              : graphics.paused
                ? "Resume animation"
                : "Pause animation"}
          </button>
        </div>
        <span>SIMULATED MARKETS · NOT LIVE PRICES</span>
      </footer>
      <div className="bv-success-light" aria-hidden="true" />
    </div>
  );
}
