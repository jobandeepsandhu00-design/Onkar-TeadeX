# Cinematic login

The login scene lives in `artifacts/trading-os/src/login`. It is lazy-loaded and isolated behind an error boundary; no images, videos, external environment maps, or market-data endpoints power the scene.

- `simulation.ts`: deterministic decorative OHLC series, bullish drift, bearish pullbacks, and breakout/retest phases. Prices never enter application state or trading APIs.
- `CandleScene.tsx`: bounded pool of rounded 3D candles with physical glass/metal materials, custom GLSL rim glow/halos/light shafts, procedural reflection environment, shadows, fog, particles, price levels, and pointer parallax. Candles recycle beyond the viewport as they travel up/right.
- `CinematicBackground.tsx`: small-screen/low-core/save-data quality selection, runtime performance downgrade, lazy-load/WebGL fallback, pause control, visibility suspension, and live reduced-motion preference.
- `Arrival.tsx`: GSAP veil transition after the existing Supabase session gate admits the user. Reduced motion skips the transition.
- `login.css`: scoped responsive glass panel and layout, accessible focus indicators, safe-area spacing, and reduced-motion styles.

The existing Supabase sign-in, persistence selection, reset, registration, recovery, and logout calls remain. Enter submits once through the form. Confirmation-only registration stays on the form with instructions, instead of treating a user record without a session as authenticated.

## Verification

Production Vite/PWA build passes. Browser smoke checks at 1440×1000 and 390×844 show a rendered WebGL canvas, no horizontal overflow, and no uncaught runtime errors. Mocked Supabase tests cover rejected login, a single request on Enter, password visibility, reset success, confirmation-only registration, and successful-session dashboard transition. Pause, reduced motion, and context-loss fallback are checked. No real account credentials or trades were used.

Full application TypeScript checking is currently blocked by existing errors in `App.tsx` and `PerformanceReport.tsx`; the changed login files report none. Browser performance here uses software rendering and is not a physical-device FPS benchmark. Check iOS/Android PWA and real sign-in before production release.

Preview uses the application's existing browser-public Supabase configuration in an ignored `.env.local`; no server credentials or database changes are required.

## Public demo

“Try demo” on the signed-out login opens a standalone sample workspace. It uses no credentials, backend calls, account storage, or live market feed. Visitors can filter six fictional trades and edit notes held only in React state. Reset clears notes and filters; leaving or refreshing discards the demo. This is a limited product tour, not access to the full authenticated application.
