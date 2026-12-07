import { useEffect, useState } from "react";
export type GraphicsQuality = "ultra" | "high" | "medium" | "low";
export function useGraphicsQuality() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hidden, setHidden] = useState(document.hidden);
  const [quality] = useState<GraphicsQuality>(() => {
    const n = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    if (n.connection?.saveData) return "low";
    return matchMedia("(max-width: 760px) and (pointer: coarse)").matches
      ? "ultra"
      : "high";
  });
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(m.matches);
    const visible = () => setHidden(document.hidden);
    m.addEventListener("change", update);
    document.addEventListener("visibilitychange", visible);
    return () => {
      m.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  return {
    quality,
    reduced,
    moving: !reduced && !hidden,
  };
}
