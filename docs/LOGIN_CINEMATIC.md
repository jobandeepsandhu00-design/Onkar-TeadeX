# Bull vs. Bear login — implementation and verification

The existing React 19/Vite/TypeScript application and Supabase authentication provider are retained. No Next.js migration, database changes, dashboard edits, broker integration changes, or new dependencies. Existing Three.js, React Three Fiber, Drei, GSAP and lucide-react are reused. The decorative chart is a bounded Canvas 2D simulation; it does not need another chart package or a live feed.

## Files

Added under `artifacts/trading-os/src/login/`:
- `CinematicLogin.tsx`: accessible centered form, session-once GSAP introduction, scene error boundary, quality controls, confirmed-auth transition.
- `useLogin.ts`: isolated auth logic; existing provider calls and persistence; synchronous duplicate-request lock; generic errors; confirmation-only signup handling.
- `GraphicsQualityManager.ts`: device/save-data selection, user quality override, pause, visibility and reduced-motion handling.
- `TradingScene.tsx`: lazy GLB models, physical metal materials, procedural reflection environment, lights, shadows, fog, gold particles, GLSL atmospheric light and restrained animal deformation.
- `MarketCandlestickBackground.tsx`: bounded simulated OHLC chart, horizontal movement, latest-candle updates, support/resistance, subtle breakout pulses and XAU/USD + GBP/JPY labels.
- `bull-bear.css`: responsive layout, floating labels, gold button, focus indicators, safe areas, layered-image fallback, pause and reduced-motion styles.

Updated: `src/main.tsx` (login integration and pending-auth event coordination), `src/login/Arrival.tsx` (short dashboard arrival), `index.html` (allow pinch zoom), `vite.config.ts` (precache fallback WebP artwork), this document.

Added under `public/login/`: `bull.glb`, `bear.glb`, `bull.webp`, `bear.webp`, `ASSETS.md`.

Removed superseded login files: `CandleScene.tsx`, `CinematicBackground.tsx`, `simulation.ts`, `login.css`.

Added reproducible browser checks: `scripts/verification/cinematic-login.cjs` and `cinematic-graphics.cjs`. They require Playwright in the development environment and Chromium (`CHROMIUM_PATH`, defaults to `/usr/bin/chromium`). Point `LOGIN_TEST_URL` at a production preview (defaults to `http://localhost:3001`). Screenshots go to `LOGIN_ARTIFACTS` or `/tmp/onkar-login-artifacts`. Auth tests intercept provider requests and never use real account credentials.

## Assets and performance

See `public/login/ASSETS.md` for sources and CC0 licences. Bull: 661,156 bytes; bear: 667,996 bytes, reduced from 3,772,308 combined bytes by removing unused textures. Models retain their original mesh topology. No Draco decoder or additional dependency is required at this size. Model downloads are deferred to the 3D tier. Smartphones and desktops automatically start at High, regardless of screen size, touch input, memory or CPU core count. Explicit save-data and reduced-motion preferences retain lightweight WebP art with no GLB downloads. Low is layered art, not a claim of full 3D.

Ultra: higher DPR, 85 particles, both shadow lights. High: bounded DPR, 45 particles, one shadow light. Medium: DPR 1, 18 particles, no dynamic shadows. Slow-frame monitoring caps DPR at 1 while retaining the selected High/Ultra lighting, models and particles. Users can select Medium or Low manually. All tiers can be paused; hidden tabs stop rendering. Scene clones, materials and geometries dispose on unmount. Failed WebGL/model loading falls back without blocking authentication. WebP fallback artwork is precached for installed PWA/offline use. Offline authentication still requires connectivity.

## Validation

- Production Vite build and PWA generation pass.
- Login browser checks pass: single request for duplicate submissions, failure feedback, password visibility, neutral reset response, confirmation-only registration, confirmed-session transition, no password in localStorage, reduced motion, pause/resume, no horizontal overflow at 320/390/768/1440 pixels.
- Graphics checks cover production WebGL, shader errors, context loss, automatic High graphics with both models on mobile and manual Low fallback, and form availability when fallback images fail.
- Existing full-app TypeScript check remains blocked by errors in untouched `App.tsx` and `PerformanceReport.tsx`; no errors are reported in new/changed login files.
- No lint script is defined in this repository. Prettier checks and `git diff --check` cover changed source formatting; no claim of an ESLint pass.

## Limits

No reference image was attached in the conversation, so the written direction was used. The models are unrigged: shader-based head/hoof/tail and breathing movement is subtle procedural deformation, not skeletal gait animation. Low-tier images do not have independently articulated limbs. Atmospheric lighting and the reflective floor are economical approximations, not ray-traced volumetrics or mirror reflections. No expensive depth-of-field pass is used, preserving form readability and mobile speed.

All market values are fictional and labelled SIMULATED; no public MT5 feed was verified as authorized. Passkeys/biometrics were not added because existing auth does not expose them. No real credentials were used for verification. Hardware iPhone/Android FPS and native installed-PWA tests require physical devices; Chromium viewport tests are not a physical-device performance certification.

### Smartphone High default update

Production build and mobile graphics regression checks pass: both GLB models load automatically at High, manual Low removes WebGL, and context-loss fallback keeps the form usable. No dependencies or assets added. Existing project-wide TypeScript errors remain outside the login files. A fresh authentication regression run reached confirmed authentication but the dashboard-arrival assertion was unreliable: the generic mocked API response caused `candidates is not iterable` in dashboard code. This update does not modify authentication or dashboard code; a real-account login and physical-device performance check remain unverified.
