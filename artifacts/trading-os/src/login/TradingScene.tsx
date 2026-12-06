import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  Sparkles,
  useGLTF,
  PerformanceMonitor,
} from "@react-three/drei";
import * as THREE from "three";
import type { GraphicsQuality } from "./GraphicsQualityManager";
const GL_OPTIONS = {
  alpha: true,
  antialias: true,
  powerPreference: "low-power" as const,
};
function Animal({
  animal,
  moving,
}: {
  animal: "bull" | "bear";
  moving: boolean;
}) {
  const { scene } = useGLTF(`/login/${animal}.glb`);
  const group = useRef<THREE.Group>(null!);
  const time = useRef(0);
  const { viewport } = useThree();
  const motionUniforms = useMemo(
    () => ({ time: { value: 0 }, cursor: { value: 0 } }),
    [],
  );
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry = object.geometry.clone();
        object.castShadow = true;
        object.receiveShadow = true;
        object.material = new THREE.MeshPhysicalMaterial({
          color: animal === "bull" ? "#d4af37" : "#333844",
          metalness: 0.92,
          roughness: animal === "bull" ? 0.34 : 0.43,
          clearcoat: 1,
          clearcoatRoughness: 0.2,
          envMapIntensity: 2,
        });
        const material = object.material as THREE.MeshPhysicalMaterial;
        material.onBeforeCompile = (shader) => {
          shader.uniforms.uAnimalTime = motionUniforms.time;
          shader.uniforms.uCursor = motionUniforms.cursor;
          shader.vertexShader =
            "uniform float uAnimalTime; uniform float uCursor;\n" +
            shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            float head=smoothstep(.15,.7,position.z)*smoothstep(-.25,.25,position.y);
            transformed.x += head*(sin(uAnimalTime*.32)*.012+uCursor*.012);
            transformed.y += head*sin(uAnimalTime*.47)*.009;
            float tail=(1.-smoothstep(-.9,-.6,position.z))*smoothstep(-.1,.3,position.y);
            transformed.x += tail*sin(uAnimalTime*.6)*.008;
            float hoof=(1.-smoothstep(-.65,-.45,position.y))*smoothstep(.2,.6,position.z)*smoothstep(0.,.3,position.x);
            transformed.y += hoof*pow(max(0.,sin(uAnimalTime*.25)),18.)*.012;
          `,
          );
        };
      }
    });
    return clone;
  }, [scene, animal]);
  useEffect(
    () => () => {
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
    },
    [model],
  );
  useFrame(({ pointer }, delta) => {
    if (!moving) return;
    time.current += Math.min(delta, 0.05);
    const t = time.current;
    motionUniforms.time.value = t;
    motionUniforms.cursor.value = pointer.x;
    group.current.scale.y = 1 + Math.sin(t * 0.85) * 0.007;
    group.current.rotation.y =
      (animal === "bull" ? 0.95 : -0.95) +
      Math.sin(t * 0.23) * 0.015 +
      pointer.x * 0.025;
    group.current.position.y = Math.sin(t * 0.85) * 0.009;
  });
  const scale = Math.min(2.85, viewport.width * 0.18);
  const side = animal === "bull" ? -1 : 1;
  return (
    <group position={[side * viewport.width * 0.31, -0.65, 0]} scale={scale}>
      <group ref={group} rotation={[0, side === -1 ? 0.95 : -0.95, 0]}>
        <primitive object={model} />
      </group>
    </group>
  );
}
function Lighting({ quality }: { quality: GraphicsQuality }) {
  return (
    <>
      <ambientLight intensity={0.32} />
      <spotLight
        position={[-5, 7, 5]}
        intensity={180}
        color="#ffe0a2"
        angle={0.65}
        penumbra={1}
        castShadow={quality !== "medium"}
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-6, 1, -1]} intensity={100} color="#00e59b" />
      <pointLight position={[6, 1, -1]} intensity={130} color="#ff334f" />
      <spotLight
        position={[6, 6, 6]}
        intensity={180}
        color="#e4e6ed"
        angle={0.7}
        penumbra={1}
        castShadow={quality === "ultra"}
      />
      <Environment resolution={quality === "ultra" ? 128 : 64} frames={1}>
        <Lightformer
          position={[0, 5, 4]}
          scale={[12, 2, 1]}
          intensity={3}
          color="#fff3d4"
        />
        <Lightformer
          position={[-5, 1, 3]}
          scale={[3, 7, 1]}
          intensity={2}
          color="#ffe0a2"
        />
        <Lightformer
          position={[6, 1, 3]}
          scale={[2, 8, 1]}
          intensity={3}
          color="#d7dce5"
        />
      </Environment>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -3.3, 0]}
        receiveShadow
      >
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial
          color="#090c10"
          metalness={0.75}
          roughness={0.24}
        />
      </mesh>
    </>
  );
}
function Atmosphere({ moving }: { moving: boolean }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame((_, dt) => {
    if (moving) uniforms.uTime.value += Math.min(dt, 0.05);
  });
  return (
    <>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 5, -1, -1.5]}
          rotation={[0, 0, side * 0.25]}
        >
          <planeGeometry args={[7, 9]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            uniforms={{
              ...uniforms,
              uColor: {
                value: new THREE.Color(side < 0 ? "#00a978" : "#b8233c"),
              },
            }}
            vertexShader={`varying vec2 uvFog;void main(){uvFog=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
            fragmentShader={`varying vec2 uvFog;uniform float uTime;uniform vec3 uColor;void main(){vec2 p=uvFog-.5;float ray=exp(-pow(p.x*5.+sin(p.y*4.+uTime*.08)*.3,2.));float haze=.6+.2*sin(p.y*20.+uTime*.17)+.15*sin(p.x*24.-uTime*.11);float edges=sin(uvFog.x*3.14159)*sin(uvFog.y*3.14159);gl_FragColor=vec4(uColor,ray*haze*edges*.085);}`}
          />
        </mesh>
      ))}
    </>
  );
}
function ContextMonitor({
  onReady,
  onLost,
}: {
  onReady: () => void;
  onLost: () => void;
}) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    onReady();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onReady, onLost]);
  return null;
}
export default function TradingScene({
  moving,
  quality,
  onReady,
  onLost,
}: {
  moving: boolean;
  quality: GraphicsQuality;
  onReady: () => void;
  onLost: () => void;
}) {
  // Adapt resolution under load without silently removing High-tier effects.
  const [resolutionLimited, setResolutionLimited] = useState(false);
  useEffect(() => setResolutionLimited(false), [quality]);
  const limitResolution = () => setResolutionLimited(true);
  return (
    <Canvas
      aria-hidden="true"
      orthographic
      camera={{ position: [0, 1.4, 14], zoom: 85 }}
      dpr={
        resolutionLimited
          ? 1
          : quality === "ultra"
            ? [1, 1.75]
            : quality === "high"
              ? [1, 1.4]
              : 1
      }
      shadows={quality !== "medium"}
      frameloop={moving ? "always" : "demand"}
      gl={GL_OPTIONS}
    >
      <ContextMonitor onReady={onReady} onLost={onLost} />
      <fog attach="fog" args={["#050709", 17, 35]} />
      <Lighting quality={quality} />
      <Atmosphere moving={moving} />
      <Animal animal="bull" moving={moving} />
      <Animal animal="bear" moving={moving} />
      <Sparkles
        count={quality === "ultra" ? 85 : quality === "high" ? 45 : 18}
        scale={[20, 9, 5]}
        size={1.6}
        speed={moving ? 0.12 : 0}
        color="#d4af37"
        opacity={0.4}
      />
      {moving && quality !== "medium" && (
        <PerformanceMonitor
          onDecline={limitResolution}
          flipflops={2}
          onFallback={limitResolution}
        />
      )}
    </Canvas>
  );
}
