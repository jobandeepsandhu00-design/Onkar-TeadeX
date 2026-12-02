import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const CandleScene = lazy(() => import("./CandleScene"));
class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}
export default function CinematicBackground() {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(document.hidden);
  const [manualPause, setManualPause] = useState(false);
  const [lost, setLost] = useState(false);
  const [low, setLow] = useState(
    () =>
      innerWidth < 768 ||
      navigator.hardwareConcurrency <= 4 ||
      Boolean(
        (navigator as Navigator & { connection?: { saveData?: boolean } })
          .connection?.saveData,
      ),
  );
  const slow = useCallback(() => setLow(true), []);
  const contextLost = useCallback(() => setLost(true), []);
  useEffect(() => {
    const visibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  return (
    <>
      <div className="otx-scene" aria-hidden="true">
        <SceneBoundary>
          <Suspense fallback={null}>
            {!lost && (
              <CandleScene
                reduced={reduced || manualPause}
                paused={paused}
                low={low}
                onSlow={slow}
                onLost={contextLost}
              />
            )}
          </Suspense>
        </SceneBoundary>
      </div>
      <button
        className="otx-motion-control"
        type="button"
        onClick={() => setManualPause((v) => !v)}
        disabled={reduced || lost}
        aria-pressed={manualPause || reduced}
      >
        {lost
          ? "Ambient view"
          : reduced
            ? "Reduced motion"
            : manualPause
              ? "Resume animation"
              : "Pause animation"}
      </button>
    </>
  );
}
