import { useEffect, useState } from "react";
export type GraphicsQuality = "ultra" | "high" | "medium" | "low";
export function useGraphicsQuality() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hidden, setHidden] = useState(document.hidden);
  const [paused, setPaused] = useState(false);
  const [quality, setQuality] = useState<GraphicsQuality>(() => {
    const n = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (
      matchMedia("(pointer:coarse)").matches ||
      innerWidth < 760 ||
      n.connection?.saveData ||
      (n.deviceMemory || 8) <= 4 ||
      n.hardwareConcurrency <= 4
    )
      return "low";
    return "high";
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
    setQuality,
    reduced,
    paused,
    setPaused,
    moving: !reduced && !paused && !hidden,
  };
}
