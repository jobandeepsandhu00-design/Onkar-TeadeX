import { useEffect, useRef } from "react";
/** Fictional price action only. Deliberately independent of MT5 and account APIs. */
export default function MarketCandlestickBackground({
  moving,
}: {
  moving: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gold = useRef<HTMLSpanElement>(null);
  const yen = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let raf = 0,
      last = 0,
      painted = 0;
    let width = 0,
      height = 0;
    const resize = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      const dpr = Math.min(devicePixelRatio, 1.5);
      el.width = width * dpr;
      el.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const price = (n: number) =>
      Math.sin(n * 0.13) * 1.5 + Math.sin(n * 0.47) * 0.33 + n * 0.008;
    const draw = () => {
      const t = elapsed.current / 3.2;
      const current = Math.floor(t);
      const fraction = t - current;
      ctx.clearRect(0, 0, width, height);
      const step = innerWidth < 760 ? 22 : 34;
      const count = Math.ceil(width / step) + 3;
      const base = current - count;
      const center = price(current - 15);
      const y = (p: number) => height * 0.48 - (p - center) * height * 0.14;
      ctx.strokeStyle = "#7d859414";
      ctx.lineWidth = 1;
      for (let i = 1; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (height * i) / 7);
        ctx.lineTo(width, (height * i) / 7);
        ctx.stroke();
      }
      let latest = 0;
      for (let i = 0; i < count; i++) {
        const n = base + i;
        const open = price(n);
        const end = price(n + 1);
        const close =
          i === count - 1
            ? open + (end - open) * fraction + Math.sin(fraction * 9) * 0.025
            : end;
        latest = close;
        const x = i * step - fraction * step;
        const bullish = close >= open;
        ctx.strokeStyle = bullish ? "#00e59b88" : "#ff334f88";
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(x, y(Math.max(open, close) + 0.12));
        ctx.lineTo(x, y(Math.min(open, close) - 0.12));
        ctx.stroke();
        ctx.fillRect(
          x - step * 0.24,
          Math.min(y(open), y(close)),
          step * 0.48,
          Math.max(2, Math.abs(y(open) - y(close))),
        );
      }
      for (const level of [-0.65, 0.65]) {
        ctx.setLineDash([5, 8]);
        ctx.strokeStyle = level > 0 ? "#00e59b35" : "#ff334f35";
        ctx.beginPath();
        ctx.moveTo(0, y(center + level));
        ctx.lineTo(width, y(center + level));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (Math.abs(latest - center) > 0.65) {
        const pulse = Math.sin(fraction * Math.PI) * 0.12;
        ctx.fillStyle =
          latest > center
            ? `rgba(0,229,155,${pulse})`
            : `rgba(255,51,79,${pulse})`;
        ctx.fillRect(0, y(latest) - 2, width, 4);
      }
      if (gold.current)
        gold.current.textContent = (2640 + latest * 12).toFixed(2);
      if (yen.current)
        yen.current.textContent = (192.4 + latest * 0.16).toFixed(3);
    };
    const frame = (now: number) => {
      if (last) elapsed.current += Math.min((now - last) / 1000, 0.1);
      last = now;
      if (now - painted > 50) {
        draw();
        painted = now;
      }
      raf = requestAnimationFrame(frame);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    if (moving) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [moving]);
  return (
    <>
      <canvas className="bv-market" ref={canvas} aria-hidden="true" />
      <div className="bv-tickers" aria-label="Simulated market prices">
        <div>
          <span>
            XAU / USD <small>SIMULATED</small>
          </span>
          <b ref={gold}>2640.00</b>
          <em>Gold / US Dollar</em>
        </div>
        <div>
          <span>
            GBP / JPY <small>SIMULATED</small>
          </span>
          <b ref={yen}>192.400</b>
          <em>Sterling / Japanese Yen</em>
        </div>
      </div>
    </>
  );
}
