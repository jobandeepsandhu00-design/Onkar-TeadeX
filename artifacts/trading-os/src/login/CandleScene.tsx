import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  Sparkles,
  Html,
  PerformanceMonitor,
} from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { candleAt, openAt } from "./simulation";

const vertexShader = `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragmentShader = `
 varying vec2 vUv; uniform float uTime;
 void main(){
   vec2 p=vUv;
   float beam=pow(max(0.,1.-abs(p.x-.5-(p.y-.5)*.24)*2.),12.);
   float haze=(sin(p.y*18.+uTime*.13)+sin(p.x*27.-uTime*.09))*.13+.62;
   float edge=sin(p.x*3.14159)*sin(p.y*3.14159);
   gl_FragColor=vec4(mix(vec3(.015,.22,.35),vec3(.04,.65,.46),p.y),beam*haze*edge*.22);
 }`;

function Market({
  reduced,
  low,
  onSlow,
}: {
  reduced: boolean;
  low: boolean;
  onSlow: () => void;
}) {
  const candles = useRef<THREE.Group>(null!);
  const root = useRef<THREE.Group>(null!);
  const priceLine = useRef<THREE.Mesh>(null!);
  const retestLine = useRef<THREE.Mesh>(null!);
  const label = useRef<THREE.Group>(null!);
  const price = useRef<HTMLSpanElement>(null);
  const phaseText = useRef<HTMLSpanElement>(null);
  const time = useRef(38);
  const lastLabel = useRef(0);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const count = low ? 17 : 23;
  const bodyGeometry = useMemo(
    () => new RoundedBoxGeometry(0.53, 1, 0.48, 2, 0.035),
    [],
  );
  useEffect(() => () => bodyGeometry.dispose(), [bodyGeometry]);
  const glowMaterials = useMemo(
    () =>
      [true, false].map(
        (bull) =>
          new THREE.ShaderMaterial({
            uniforms: {
              tint: { value: new THREE.Color(bull ? "#28edb3" : "#f6647c") },
            },
            vertexShader: `varying vec3 n; varying vec3 v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
            fragmentShader: `uniform vec3 tint; varying vec3 n; varying vec3 v; void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.); gl_FragColor=vec4(tint,rim*.44);}`,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [],
  );
  useEffect(
    () => () => glowMaterials.forEach((material) => material.dispose()),
    [glowMaterials],
  );
  const haloMaterials = useMemo(
    () =>
      [true, false].map(
        (bull) =>
          new THREE.ShaderMaterial({
            uniforms: {
              tint: { value: new THREE.Color(bull ? "#12cc91" : "#e83d62") },
            },
            vertexShader,
            fragmentShader: `varying vec2 vUv; uniform vec3 tint; void main(){vec2 p=abs(vUv-.5)*2.;float a=exp(-5.*dot(p,p))*(1.-smoothstep(.3,1.,max(p.x,p.y)));gl_FragColor=vec4(tint,a*.18);}`,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
      ),
    [],
  );
  useEffect(
    () => () => haloMaterials.forEach((material) => material.dispose()),
    [haloMaterials],
  );
  const materials = useMemo(
    () =>
      [true, false].map(
        (bull) =>
          new THREE.MeshPhysicalMaterial({
            color: bull ? "#28c99a" : "#dc5265",
            emissive: bull ? "#087955" : "#7b1c34",
            emissiveIntensity: 1.1,
            metalness: 0.35,
            roughness: 0.18,
            transmission: low ? 0 : 0.28,
            thickness: 0.65,
            ior: 1.46,
            clearcoat: 1,
            clearcoatRoughness: 0.12,
            envMapIntensity: 2.8,
          }),
      ),
    [low],
  );
  useEffect(
    () => () => materials.forEach((material) => material.dispose()),
    [materials],
  );
  const parallax = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced) return;
    const move = (event: PointerEvent) => {
      parallax.current = {
        x: (event.clientX / innerWidth) * 2 - 1,
        y: 1 - (event.clientY / innerHeight) * 2,
      };
    };
    const reset = () => {
      parallax.current = { x: 0, y: 0 };
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", reset, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", reset);
    };
  }, [reduced]);
  useFrame(({ camera }, delta) => {
    if (!reduced) time.current += Math.min(delta, 0.05);
    const pointer = parallax.current;
    const travelTime = time.current / 7;
    const drift = openAt(10) / 10;
    let labelDistance = Infinity;
    candles.current.children.forEach((group, slot) => {
      // An ordered OHLC stream on a conveyor. Recycle only beyond the frustum.
      // Subtracting a full pool keeps adjacent bars connected across wraparound.
      const index = slot - Math.floor((slot + travelTime) / count) * count;
      const travel = index + travelTime;
      const progress = Math.min(1, travel / 7);
      const candle = candleAt(index, progress);
      const x = (travel - count * 0.5) * 1.15;
      const base =
        (candle.open + travelTime * drift - count * drift * 0.5) * 0.9;
      group.position.set(x, base, 0);
      group.scale.setScalar(Math.min(1, travel, count - travel));
      const body = group.children[0] as THREE.Mesh;
      const wick = group.children[1] as THREE.Mesh;
      body.position.y = (candle.close - candle.open) * 0.45;
      body.scale.y = Math.max(
        0.035,
        Math.abs(candle.close - candle.open) * 0.9,
      );
      body.material = materials[candle.bullish ? 0 : 1];
      wick.position.y = ((candle.high + candle.low) / 2 - candle.open) * 0.9;
      wick.scale.y = (candle.high - candle.low) * 0.9;
      wick.material = materials[candle.bullish ? 0 : 1];
      const glow = group.children[2] as THREE.Mesh;
      glow.position.y = body.position.y;
      glow.scale.set(1.035, body.scale.y * 1.025, 1.035);
      glow.material = glowMaterials[candle.bullish ? 0 : 1];
      const halo = group.children[3] as THREE.Mesh;
      halo.position.y = body.position.y;
      halo.scale.set(1.7, body.scale.y + 1.3, 1);
      halo.material = haloMaterials[candle.bullish ? 0 : 1];
      // Follow a forming foreground candle. Prices remain decorative and isolated.
      const distance = Math.abs(travel - 7);
      if (distance < labelDistance) {
        labelDistance = distance;
        const closeY = base + (candle.close - candle.open) * 0.9;
        priceLine.current.position.y = closeY;
        label.current.position.set(x + 0.5, closeY - 0.1, 0.2);
        retestLine.current.position.y = base - 0.1;
        (retestLine.current.material as THREE.MeshBasicMaterial).opacity =
          candle.phase >= 6 && candle.phase <= 8 ? 0.4 : 0.05;
        if (
          price.current &&
          (time.current - lastLabel.current > 0.1 || reduced)
        ) {
          price.current.textContent = (
            1.082 +
            (candle.close + travelTime * drift) * 0.0001
          ).toFixed(5);
          if (phaseText.current)
            phaseText.current.textContent =
              candle.phase === 6
                ? "BREAKOUT"
                : candle.phase === 7
                  ? "RETEST"
                  : "PRICE DISCOVERY";
        }
      }
    });
    if (time.current - lastLabel.current > 0.1)
      lastLabel.current = time.current;
    uniforms.uTime.value = reduced ? 0 : time.current;
    if (!reduced) {
      root.current.rotation.y = THREE.MathUtils.damp(
        root.current.rotation.y,
        -0.16 + pointer.x * 0.065,
        2,
        delta,
      );
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        pointer.x * 0.35 + Math.sin(time.current * 0.07) * 0.2,
        2,
        delta,
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        pointer.y * 0.2,
        2,
        delta,
      );
    }
  });
  return (
    <>
      {!reduced && !low && (
        <PerformanceMonitor
          onDecline={onSlow}
          onFallback={onSlow}
          flipflops={2}
        />
      )}
      <color attach="background" args={["#040d19"]} />
      <fog attach="fog" args={["#040d19", 12, 31]} />
      <ambientLight intensity={0.6} />
      <spotLight
        position={[-6, 8, 8]}
        color="#66ffd0"
        intensity={85}
        angle={0.7}
        penumbra={1}
        castShadow={!low}
        shadow-mapSize={[512, 512]}
      />
      <pointLight position={[5, 2, 5]} color="#168dff" intensity={35} />
      <Environment resolution={64} frames={1}>
        <Lightformer
          position={[-4, 5, 5]}
          scale={[8, 2, 1]}
          intensity={3}
          color="#a6ffe4"
        />
        <Lightformer
          position={[6, 1, 3]}
          scale={[2, 10, 1]}
          intensity={4}
          color="#3285bd"
        />
      </Environment>
      <group
        ref={root}
        position={[-1.4, -0.4, 0]}
        rotation={[0.04, -0.16, -0.045]}
      >
        <group ref={candles}>
          {Array.from({ length: count }, (_, i) => (
            <group key={i}>
              <mesh
                castShadow
                receiveShadow
                rotation={[0, 0.18, 0]}
                geometry={bodyGeometry}
                dispose={null}
              />
              <mesh castShadow>
                <boxGeometry args={[0.035, 1, 0.035]} />
              </mesh>
              <mesh
                geometry={bodyGeometry}
                rotation={[0, 0.18, 0]}
                dispose={null}
              />
              <mesh position={[0, 0, -0.35]}>
                <planeGeometry args={[1, 1]} />
              </mesh>
            </group>
          ))}
        </group>
        <mesh ref={priceLine} position={[0, 0, -0.2]}>
          <boxGeometry args={[32, 0.009, 0.009]} />
          <meshBasicMaterial color="#38e8b0" transparent opacity={0.45} />
        </mesh>
        <mesh ref={retestLine} position={[0, 0, -0.3]}>
          <boxGeometry args={[32, 0.014, 0.014]} />
          <meshBasicMaterial color="#49aaff" transparent opacity={0.3} />
        </mesh>
        <mesh position={[-3, -2, -1]} rotation={[0, 0, 0.4]}>
          <planeGeometry args={[28, 0.025]} />
          <meshBasicMaterial
            color="#288dff"
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-3, -2, -1.1]} rotation={[0, 0, 0.4]}>
          <planeGeometry args={[28, 0.22]} />
          <shaderMaterial
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            uniforms={uniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <group ref={label}>
          <Html style={{ pointerEvents: "none" }}>
            <span className="otx-floating-price" ref={price}>
              1.08420
            </span>
            <span className="otx-price-phase" ref={phaseText}>
              PRICE DISCOVERY
            </span>
          </Html>
        </group>
        <mesh
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial
            color="#071723"
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
      </group>
      <mesh position={[-4, 1, -3]} rotation={[0, 0, -0.4]}>
        <planeGeometry args={[14, 24]} />
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <Sparkles
        count={low ? 22 : 65}
        scale={[25, 14, 8]}
        size={low ? 1 : 1.5}
        speed={reduced ? 0 : 0.15}
        opacity={0.28}
        color="#71c9dc"
      />
    </>
  );
}

export default function CandleScene({
  reduced,
  paused,
  low,
  onSlow,
  onLost,
}: {
  reduced: boolean;
  paused: boolean;
  low: boolean;
  onSlow: () => void;
  onLost: () => void;
}) {
  return (
    <Canvas
      aria-hidden="true"
      camera={{ position: [0, 0, 16], fov: 43 }}
      dpr={low ? 1 : [1, 1.5]}
      shadows={!low}
      frameloop={paused || reduced ? "demand" : "always"}
      gl={{ antialias: !low, alpha: false, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLost, {
          once: true,
        });
      }}
    >
      <Market reduced={reduced} low={low} onSlow={onSlow} />
    </Canvas>
  );
}
