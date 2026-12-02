import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useReducedMotion } from "./CinematicBackground";
/** Mounted only after the existing auth gate has admitted the session. */
export default function Arrival({ children }: { children: ReactNode }) {
  const veil = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const context = gsap.context(() => {
      gsap.to(veil.current, {
        opacity: 0,
        duration: reduced ? 0 : 0.85,
        ease: "power2.inOut",
        onComplete: () => {
          if (veil.current) veil.current.hidden = true;
        },
      });
    });
    return () => context.revert();
  }, [reduced]);
  return (
    <>
      {children}
      <div ref={veil} className="otx-arrival" aria-hidden="true">
        <span>
          ONKAR<span>TRADEX</span>
        </span>
      </div>
    </>
  );
}
