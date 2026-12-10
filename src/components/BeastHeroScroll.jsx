import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const STORY_SCENES = [
  {
    from: 0.14,
    to: 0.35,
    label: 'Stage 01 · On-Device Pose AI',
    badge: 'MediaPipe Vision',
    text: 'Joint angles across shoulders, elbows, hips, knees, and ankles are computed locally in real time—no fake taps or skipped reps.',
    align: 'right',
  },
  {
    from: 0.36,
    to: 0.58,
    label: 'Stage 02 · GPS & Motion Sensors',
    badge: 'Live Telemetry',
    text: 'Running, cycling, and walking sessions validate real distance, pace, cadence, and heart points directly from device sensors.',
    align: 'left',
  },
  {
    from: 0.59,
    to: 0.8,
    label: 'Stage 03 · XP & Rank Progression',
    badge: 'RPG Leveling',
    text: 'Every verified rep and kilometer converts into XP, daily streaks, rank tiers, and achievement badges with instant audio feedback.',
    align: 'right',
  },
  {
    from: 0.81,
    to: 1.0,
    label: 'Stage 04 · Ready To Train',
    badge: '100% Local Vault',
    text: 'Camera frames never leave your device. Scroll down to enter your local player profile and launch your next verified workout.',
    align: 'left',
  },
];

const JOINTS = [
  { id: 'head', label: 'Head · Crown', lm: 'LM #00', exercise: 'Posture Lock', angle: '180°' },
  { id: 'neck', label: 'Neck · C7 Spine', lm: 'LM #11-12', exercise: 'Torso Alignment', angle: '176°' },
  { id: 'lShoulder', label: 'Left Shoulder', lm: 'LM #11', exercise: 'Push-Up Depth', angle: '92°' },
  { id: 'rShoulder', label: 'Right Shoulder', lm: 'LM #12', exercise: 'Push-Up Depth', angle: '92°' },
  { id: 'lElbow', label: 'Left Elbow', lm: 'LM #13', exercise: 'Push-Up Flex', angle: '88°' },
  { id: 'rElbow', label: 'Right Elbow', lm: 'LM #14', exercise: 'Push-Up Flex', angle: '88°' },
  { id: 'lWrist', label: 'Left Wrist', lm: 'LM #15', exercise: 'Plank Base', angle: '174°' },
  { id: 'rWrist', label: 'Right Wrist', lm: 'LM #16', exercise: 'Plank Base', angle: '174°' },
  { id: 'pelvis', label: 'Core · Pelvis', lm: 'LM #23-24', exercise: 'Center Mass', angle: '168°' },
  { id: 'lHip', label: 'Left Hip', lm: 'LM #23', exercise: 'Squat Hinge', angle: '96°' },
  { id: 'rHip', label: 'Right Hip', lm: 'LM #24', exercise: 'Squat Hinge', angle: '96°' },
  { id: 'lKnee', label: 'Left Knee', lm: 'LM #25', exercise: 'Squat / Sprint', angle: '90°' },
  { id: 'rKnee', label: 'Right Knee', lm: 'LM #26', exercise: 'Squat / Sprint', angle: '90°' },
  { id: 'lAnkle', label: 'Left Ankle', lm: 'LM #27', exercise: 'Skip / Stride', angle: '112°' },
  { id: 'rAnkle', label: 'Right Ankle', lm: 'LM #28', exercise: 'Skip / Stride', angle: '112°' },
];

const BONES = [
  ['head', 'neck'],
  ['neck', 'lShoulder'],
  ['neck', 'rShoulder'],
  ['lShoulder', 'rShoulder'],
  ['lShoulder', 'lElbow'],
  ['lElbow', 'lWrist'],
  ['rShoulder', 'rElbow'],
  ['rElbow', 'rWrist'],
  ['lShoulder', 'lHip'],
  ['rShoulder', 'rHip'],
  ['neck', 'pelvis'],
  ['lHip', 'pelvis'],
  ['rHip', 'pelvis'],
  ['lHip', 'lKnee'],
  ['lKnee', 'lAnkle'],
  ['rHip', 'rKnee'],
  ['rKnee', 'rAnkle'],
];

const QUICK_TARGETS = ['lShoulder', 'lElbow', 'pelvis', 'lKnee', 'rAnkle'];

const POSE_MODES = [
  { id: 'auto', label: 'Scroll Sync' },
  { id: 'squat', label: 'Squat' },
  { id: 'pushup', label: 'Push-Up' },
  { id: 'sprint', label: 'Sprint' },
];

const UP_VEC = new THREE.Vector3(0, 1, 0);

function computePose(t, p, poseMode) {
  let squatFactor = 0;
  let pushupFactor = 0;
  let sprintFactor = 0;

  if (poseMode === 'squat') {
    squatFactor = 0.5 + 0.5 * Math.sin(t * 2.2);
  } else if (poseMode === 'pushup') {
    pushupFactor = 0.5 + 0.5 * Math.sin(t * 2.4);
  } else if (poseMode === 'sprint') {
    sprintFactor = 1;
  } else {
    if (p < 0.3) {
      squatFactor = Math.sin((p / 0.3) * Math.PI) * 0.85;
    } else if (p < 0.65) {
      pushupFactor = Math.sin(((p - 0.3) / 0.35) * Math.PI);
    } else {
      sprintFactor = Math.min(1, (p - 0.65) / 0.2);
    }
  }

  const idleBreath = Math.sin(t * 2.0) * 0.03;
  const runCycle = Math.sin(t * 4.5) * sprintFactor;
  const drop = squatFactor * 0.55;
  const armRaise = squatFactor * 0.65 + pushupFactor * 0.45;
  const leanZ = pushupFactor * 0.42;

  return {
    head: [0, 1.62 - drop * 0.9 + idleBreath, 0.05 + leanZ],
    neck: [0, 1.32 - drop * 0.9 + idleBreath, leanZ * 0.85],
    lShoulder: [-0.42, 1.24 - drop * 0.88, leanZ * 0.75 + runCycle * 0.08],
    rShoulder: [0.42, 1.24 - drop * 0.88, leanZ * 0.75 - runCycle * 0.08],
    lElbow: [
      -0.66 - pushupFactor * 0.14,
      0.86 - drop * 0.75 + armRaise * 0.38,
      0.16 + armRaise * 0.45 - runCycle * 0.25,
    ],
    rElbow: [
      0.66 + pushupFactor * 0.14,
      0.86 - drop * 0.75 + armRaise * 0.38,
      0.16 + armRaise * 0.45 + runCycle * 0.25,
    ],
    lWrist: [
      -0.62 - pushupFactor * 0.08,
      0.48 - drop * 0.5 + armRaise * 0.62,
      0.26 + armRaise * 0.72 - runCycle * 0.45,
    ],
    rWrist: [
      0.62 + pushupFactor * 0.08,
      0.48 - drop * 0.5 + armRaise * 0.62,
      0.26 + armRaise * 0.72 + runCycle * 0.45,
    ],
    pelvis: [0, 0.35 - drop * 0.85, -0.05 - squatFactor * 0.22],
    lHip: [-0.26, 0.32 - drop * 0.85, -0.04 - squatFactor * 0.22],
    rHip: [0.26, 0.32 - drop * 0.85, -0.04 - squatFactor * 0.22],
    lKnee: [
      -0.34 - squatFactor * 0.08,
      -0.48 - drop * 0.35 + Math.max(0, runCycle) * 0.42,
      0.14 + squatFactor * 0.34 + runCycle * 0.38,
    ],
    rKnee: [
      0.34 + squatFactor * 0.08,
      -0.48 - drop * 0.35 + Math.max(0, -runCycle) * 0.42,
      0.14 + squatFactor * 0.34 - runCycle * 0.38,
    ],
    lAnkle: [
      -0.34,
      -1.26 + Math.max(0, runCycle) * 0.28,
      -0.05 - Math.max(0, -runCycle) * 0.32,
    ],
    rAnkle: [
      0.34,
      -1.26 + Math.max(0, -runCycle) * 0.28,
      -0.05 - Math.max(0, runCycle) * 0.32,
    ],
  };
}

function PoseSkeleton3D({
  progressRef,
  selectedJoint,
  hoveredJoint,
  poseMode,
  onSelectJoint,
  onHoverJoint,
}) {
  const { size } = useThree();
  const isMobile = size.width < 768;
  const rootRef = useRef(null);
  const jointRefs = useRef({});
  const reticleRef = useRef(null);
  const boneRefs = useRef([]);

  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  const tmpMid = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const p = progressRef.current;
    const pose = computePose(t, p, poseMode);

    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.35) * 0.25 + p * Math.PI * 1.4;
    }

    JOINTS.forEach((j) => {
      const mesh = jointRefs.current[j.id];
      const coords = pose[j.id];
      if (mesh && coords) {
        mesh.position.set(coords[0], coords[1], coords[2]);
        const isActive = selectedJoint === j.id || hoveredJoint === j.id;
        const pulse = isActive ? 1.45 + Math.sin(t * 6) * 0.16 : 1;
        mesh.scale.setScalar(pulse);
      }
    });

    const focusId = hoveredJoint || selectedJoint;
    if (reticleRef.current && focusId && pose[focusId]) {
      const c = pose[focusId];
      reticleRef.current.position.set(c[0], c[1], c[2]);
      reticleRef.current.rotation.y = t * 1.8;
      reticleRef.current.rotation.x = t * 1.1;
      reticleRef.current.visible = true;
    } else if (reticleRef.current) {
      reticleRef.current.visible = false;
    }

    BONES.forEach(([fromId, toId], idx) => {
      const boneMesh = boneRefs.current[idx];
      const a = pose[fromId];
      const b = pose[toId];
      if (!boneMesh || !a || !b) return;

      tmpA.set(a[0], a[1], a[2]);
      tmpB.set(b[0], b[1], b[2]);
      tmpMid.addVectors(tmpA, tmpB).multiplyScalar(0.5);
      tmpDir.subVectors(tmpB, tmpA);
      const len = tmpDir.length();
      if (len > 0.0001) {
        tmpDir.normalize();
        tmpQuat.setFromUnitVectors(UP_VEC, tmpDir);
        boneMesh.position.copy(tmpMid);
        boneMesh.quaternion.copy(tmpQuat);
        boneMesh.scale.set(1, len, 1);
      }
    });
  });

  const activeTarget = hoveredJoint || selectedJoint;
  const groupPos = isMobile ? [0, 0.72, 0] : [1.15, 0.05, 0.2];
  const groupScale = isMobile ? 0.72 : 1;

  return (
    <group ref={rootRef} position={groupPos} scale={groupScale}>
      {BONES.map(([fromId, toId], idx) => {
        const isConnected = activeTarget === fromId || activeTarget === toId;
        return (
          <mesh
            key={`${fromId}-${toId}`}
            ref={(el) => {
              boneRefs.current[idx] = el;
            }}
          >
            <cylinderGeometry args={[isConnected ? 0.026 : 0.017, isConnected ? 0.026 : 0.017, 1, 10]} />
            <meshStandardMaterial
              color={isConnected ? '#a5ff75' : '#34d399'}
              emissive={isConnected ? '#a5ff75' : '#15803d'}
              emissiveIntensity={isConnected ? 0.95 : 0.35}
              transparent
              opacity={isConnected ? 0.95 : 0.62}
            />
          </mesh>
        );
      })}

      {JOINTS.map((joint) => {
        const isSelected = selectedJoint === joint.id;
        const isHovered = hoveredJoint === joint.id;
        return (
          <group
            key={joint.id}
            ref={(el) => {
              jointRefs.current[joint.id] = el;
            }}
          >
            <mesh>
              <sphereGeometry args={[joint.id === 'head' ? 0.14 : isMobile ? 0.09 : 0.068, 16, 16]} />
              <meshStandardMaterial
                color={isSelected || isHovered ? '#ffffff' : '#a5ff75'}
                emissive={isSelected || isHovered ? '#a5ff75' : '#4ade80'}
                emissiveIntensity={isSelected || isHovered ? 1.4 : 0.75}
                wireframe={joint.id === 'head'}
              />
            </mesh>
            {/* Larger touch-friendly invisible hit target */}
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverJoint(joint.id);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverJoint(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectJoint(joint.id);
              }}
            >
              <sphereGeometry args={[isMobile ? 0.24 : 0.14, 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}

      <mesh ref={reticleRef}>
        <octahedronGeometry args={[0.19, 0]} />
        <meshBasicMaterial color="#a5ff75" wireframe transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

function KineticReactorRings({ progressRef }) {
  const { size } = useThree();
  const isMobile = size.width < 768;
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const p = progressRef.current;
    if (outerRef.current) {
      outerRef.current.rotation.x = Math.PI / 2.4 + p * Math.PI * 1.1;
      outerRef.current.rotation.y = t * 0.18 + p * 1.5;
    }
    if (innerRef.current) {
      innerRef.current.rotation.x = -Math.PI / 3.2 + t * 0.15;
      innerRef.current.rotation.z = p * Math.PI * 1.6;
    }
  });

  const ringPos = isMobile ? [0, 0.72, -0.45] : [1.15, 0.05, -0.35];
  const ringScale = isMobile ? 0.68 : 1;

  return (
    <group position={ringPos} scale={ringScale}>
      <mesh ref={outerRef}>
        <torusGeometry args={[2.35, 0.018, 16, 120]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.38} />
      </mesh>
      <mesh ref={innerRef}>
        <torusGeometry args={[1.78, 0.022, 16, 120]} />
        <meshBasicMaterial color="#a5ff75" transparent opacity={0.48} />
      </mesh>
    </group>
  );
}

function BioParticles() {
  const ref = useRef(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(1200);
    for (let i = 0; i < 1200; i += 3) {
      const rx = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
      const ry = Math.abs(Math.sin((i + 2) * 78.233) * 43758.5453) % 1;
      const rz = Math.abs(Math.sin((i + 3) * 39.425) * 43758.5453) % 1;
      arr[i] = (rx - 0.5) * 20;
      arr[i + 1] = (ry - 0.5) * 12;
      arr[i + 2] = (rz - 0.5) * 14 - 2;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.025;
    }
  });

  return (
    <Points ref={ref} positions={positions} stride={3}>
      <PointMaterial size={0.042} color="#a5ff75" sizeAttenuation transparent opacity={0.5} />
    </Points>
  );
}

function ScrollCamera({ progressRef }) {
  useFrame((state) => {
    const p = progressRef.current;
    const isMobile = state.size.width < 768;
    const targetX = Math.sin(p * Math.PI * 1.4) * (isMobile ? 0.6 : 1.1);
    const targetY = (isMobile ? 0.2 : 0.25) - p * 0.5;
    const targetZ = (isMobile ? 7.2 : 6.2) - p * 1.3;
    const cam = state.camera;

    cam.position.x += (targetX - cam.position.x) * 0.08;
    cam.position.y += (targetY - cam.position.y) * 0.08;
    cam.position.z += (targetZ - cam.position.z) * 0.08;
    cam.lookAt(isMobile ? 0 : 0.45, isMobile ? 0.15 : 0.05, 0);
  });

  return null;
}

export function BeastHeroScroll({ onStartLogin, onStartSignup }) {
  const containerRef = useRef(null);
  const overlayRef = useRef(null);
  const progressRef = useRef(0);
  const activeStoryRef = useRef(-1);
  const [storyIdx, setStoryIdx] = useState(-1);
  const [progressPct, setProgressPct] = useState(0);
  const [selectedJoint, setSelectedJoint] = useState('lElbow');
  const [hoveredJoint, setHoveredJoint] = useState(null);
  const [poseMode, setPoseMode] = useState('auto');

  useEffect(() => {
    const container = containerRef.current;
    const overlay = overlayRef.current;
    if (!container) return;

    const st = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      onUpdate(self) {
        progressRef.current = self.progress;
        setProgressPct(Math.round(self.progress * 100));

        const idx = STORY_SCENES.findIndex(
          (s) => self.progress >= s.from && self.progress <= s.to
        );
        if (idx !== activeStoryRef.current) {
          activeStoryRef.current = idx;
          setStoryIdx(idx);
        }
      },
    });

    let overlayTween;
    if (overlay) {
      overlayTween = gsap.to(overlay, {
        opacity: 0,
        y: -40,
        ease: 'power2.in',
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: '9% top',
          scrub: true,
        },
      });
    }

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshTimer);
      st.kill();
      if (overlayTween) overlayTween.kill();
      document.body.style.cursor = 'auto';
    };
  }, []);

  const currentScene = storyIdx >= 0 ? STORY_SCENES[storyIdx] : null;
  const activeJointInfo =
    JOINTS.find((j) => j.id === (hoveredJoint || selectedJoint)) || JOINTS[4];

  return (
    <div ref={containerRef} className="relative h-[320vh] md:h-[500vh]">
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
        {/* Top Floating Glass Bar */}
        <header
          className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-4 sm:px-6 md:px-14 py-3 sm:py-4"
          style={{
            background: 'rgba(9,13,11,0.82)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderBottom: '1px solid rgba(165,255,117,0.12)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="shrink-0"
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#a5ff75',
                boxShadow: '0 0 12px rgba(165,255,117,0.85)',
              }}
            />
            <span
              className="font-display truncate"
              style={{ color: '#ecf7f0', fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.08em' }}
            >
              BEASTMODE
            </span>
            <span
              className="hidden sm:inline whitespace-nowrap"
              style={{
                color: '#a5ff75',
                fontSize: '9px',
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              Kinetic RPG
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="#features-info"
              className="whitespace-nowrap"
              style={{
                padding: '7px 10px',
                color: '#88a192',
                fontSize: '10px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Modes
            </a>
            <button
              type="button"
              onClick={onStartLogin}
              className="whitespace-nowrap"
              style={{
                padding: '7px 12px',
                background: 'rgba(255,255,255,0.06)',
                color: '#ecf7f0',
                fontSize: '10px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                fontWeight: 700,
                borderRadius: '8px',
                border: '1px solid rgba(165,255,117,0.28)',
                cursor: 'pointer',
              }}
            >
              Login ↓
            </button>
          </div>
        </header>

        {/* Mobile Compact HUD Bar (visible < md) */}
        <div
          className="md:hidden absolute left-3 right-3 z-20 flex flex-col gap-2"
          style={{ top: '62px' }}
        >
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
            style={{
              background: 'rgba(9,13,11,0.82)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(165,255,117,0.2)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="shrink-0"
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#a5ff75',
                  animation: 'pulse-dot 1.8s infinite',
                }}
              />
              <span className="font-mono-num text-[10px] font-bold text-[#ECF7F0] truncate">
                {activeJointInfo.lm} · {activeJointInfo.label} ({activeJointInfo.angle})
              </span>
            </div>
            <span className="font-mono-num shrink-0 text-[10px] font-bold text-[#a5ff75]">
              {progressPct}%
            </span>
          </div>

          {/* Horizontal scrollable joint & pose pills on mobile */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {POSE_MODES.map((mode) => {
              const active = poseMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setPoseMode(mode.id)}
                  className="shrink-0"
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    background: active ? '#a5ff75' : 'rgba(9,13,11,0.78)',
                    color: active ? '#090d0b' : '#cbd5e1',
                    border: active ? '1px solid #a5ff75' : '1px solid rgba(165,255,117,0.2)',
                  }}
                >
                  {mode.label}
                </button>
              );
            })}
            {QUICK_TARGETS.map((jId) => {
              const j = JOINTS.find((item) => item.id === jId);
              if (!j) return null;
              const active = selectedJoint === jId;
              return (
                <button
                  key={jId}
                  type="button"
                  onClick={() => setSelectedJoint(jId)}
                  className="shrink-0"
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    background: active ? 'rgba(165,255,117,0.22)' : 'rgba(9,13,11,0.78)',
                    color: active ? '#a5ff75' : '#94a3b8',
                    border: active ? '1px solid #a5ff75' : '1px solid rgba(255,255,255,0.14)',
                  }}
                >
                  {j.label.replace('Left ', 'L ').replace('Right ', 'R ').split(' ·')[0]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D WebGL Canvas (Interactive Skeleton Joint Selection) */}
        <Canvas
          camera={{ position: [0, 0.25, 6.2], fov: 48 }}
          gl={{ antialias: true, alpha: false }}
          style={{
            position: 'absolute',
            inset: 0,
            touchAction: 'pan-y',
            background:
              'radial-gradient(circle at 65% 45%, #122419 0%, #09100c 55%, #060907 100%)',
          }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 6, 5]} intensity={1.5} color="#ffffff" />
          <pointLight position={[-4, 2, 3]} intensity={2.1} color="#a5ff75" />
          <pointLight position={[4, -2, 2]} intensity={1.6} color="#34d399" />
          <ScrollCamera progressRef={progressRef} />
          <BioParticles />
          <KineticReactorRings progressRef={progressRef} />
          <PoseSkeleton3D
            progressRef={progressRef}
            selectedJoint={selectedJoint}
            hoveredJoint={hoveredJoint}
            poseMode={poseMode}
            onSelectJoint={setSelectedJoint}
            onHoverJoint={setHoveredJoint}
          />
        </Canvas>

        {/* Legibility vignette (bottom-up on mobile, left-to-right on desktop) */}
        <div
          className="md:hidden absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(9,13,11,0.92) 0%, rgba(9,13,11,0.55) 45%, transparent 78%)',
          }}
        />
        <div
          className="hidden md:block absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(9,13,11,0.82) 0%, rgba(9,13,11,0.3) 48%, transparent 100%)',
          }}
        />

        {/* Hero Overlay (bottom-aligned on mobile so 3D skeleton shows cleanly above; vertically centered left on desktop) */}
        <div
          ref={overlayRef}
          className="absolute inset-0 flex flex-col justify-end md:justify-center z-10 px-5 sm:px-8 md:px-16 pb-6 sm:pb-10 md:pb-0 pointer-events-none"
          style={{ paddingTop: '72px', maxWidth: '620px' }}
        >
          <div className="pointer-events-auto">
            <div className="flex items-center gap-2.5 mb-3 md:mb-5">
              <div style={{ width: 24, height: 1, background: '#a5ff75' }} />
              <p
                style={{
                  color: '#a5ff75',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.28em',
                  textTransform: 'uppercase',
                }}
              >
                Real-World Fitness RPG · Zero Fake XP
              </p>
            </div>

            <h1
              className="font-display"
              style={{
                fontWeight: 900,
                color: '#fff',
                fontSize: 'clamp(2rem, 4.6vw, 3.8rem)',
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                marginBottom: '0.9rem',
                textTransform: 'uppercase',
                textShadow: '0 4px 40px rgba(0,0,0,0.75)',
              }}
            >
              Every Rep
              <br />
              <span style={{ color: '#a5ff75' }}>Verified.</span>
            </h1>

            <div
              style={{
                width: 48,
                height: 2,
                background: 'linear-gradient(to right, #a5ff75, #34d399)',
                marginBottom: '0.9rem',
              }}
            />

            <p
              style={{
                color: 'rgba(236,247,240,0.78)',
                fontSize: '0.88rem',
                lineHeight: 1.65,
                maxWidth: '420px',
                marginBottom: '1.25rem',
              }}
            >
              Tap any glowing joint on the 3D skeleton to inspect landmark tracking, or scroll to test squat, push-up, and sprint pose detection.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 mb-4 md:mb-7">
              <button
                type="button"
                onClick={onStartLogin}
                className="w-full sm:w-auto"
                style={{
                  padding: '12px 24px',
                  background: '#a5ff75',
                  color: '#090d0b',
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  fontWeight: 800,
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 6px 28px rgba(165,255,117,0.35)',
                  cursor: 'pointer',
                }}
              >
                Enter Arena / Login
              </button>
              <button
                type="button"
                onClick={onStartSignup}
                className="w-full sm:w-auto"
                style={{
                  padding: '12px 24px',
                  background: 'rgba(255,255,255,0.06)',
                  backdropFilter: 'blur(10px)',
                  color: '#fff',
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  fontWeight: 600,
                  border: '1px solid rgba(165,255,117,0.35)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                Create Player Profile
              </button>
            </div>

            <p
              style={{
                color: 'rgba(136,161,146,0.9)',
                fontSize: '10px',
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
              }}
            >
              ↓ Scroll to inspect kinetic engine
            </p>
          </div>
        </div>

        {/* Desktop Top-right: Scroll Progress + Interactive Skeleton Joint Finder HUD */}
        <div
          className="hidden md:flex flex-col items-end gap-3 z-20"
          style={{
            position: 'absolute',
            top: '84px',
            right: '36px',
            maxWidth: '300px',
          }}
        >
          <div
            className="flex items-center gap-3 pointer-events-none"
            style={{
              background: 'rgba(9,13,11,0.76)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(165,255,117,0.2)',
              borderRadius: '999px',
              padding: '7px 15px',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#a5ff75',
                animation: 'pulse-dot 1.8s infinite',
              }}
            />
            <span
              className="font-mono-num"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: 'rgba(236,247,240,0.9)',
              }}
            >
              3D Kinetic Scan · {progressPct}%
            </span>
          </div>

          <div
            style={{
              width: '100%',
              background: 'rgba(9,13,11,0.82)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(165,255,117,0.24)',
              borderRadius: '16px',
              padding: '14px 16px',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.22em',
                  textTransform: 'uppercase',
                  color: '#a5ff75',
                }}
              >
                Object Skeleton Target
              </span>
              <span
                className="font-mono-num"
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#090d0b',
                  background: '#a5ff75',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {activeJointInfo.lm}
              </span>
            </div>

            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#fff', marginBottom: '2px' }}>
              {activeJointInfo.label}
            </div>
            <div className="flex items-center justify-between text-xs mb-3" style={{ color: '#88a192' }}>
              <span>{activeJointInfo.exercise}</span>
              <span className="font-mono-num" style={{ color: '#a5ff75', fontWeight: 700 }}>
                {activeJointInfo.angle}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {QUICK_TARGETS.map((jId) => {
                const j = JOINTS.find((item) => item.id === jId);
                if (!j) return null;
                const active = selectedJoint === jId;
                return (
                  <button
                    key={jId}
                    type="button"
                    onClick={() => setSelectedJoint(jId)}
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '4px 8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: active ? '#a5ff75' : 'rgba(255,255,255,0.06)',
                      color: active ? '#090d0b' : '#cbd5e1',
                      border: active ? '1px solid #a5ff75' : '1px solid rgba(255,255,255,0.12)',
                    }}
                  >
                    {j.label.replace('Left ', 'L ').replace('Right ', 'R ').split(' ·')[0]}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-1 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {POSE_MODES.map((mode) => {
                const active = poseMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPoseMode(mode.id)}
                    style={{
                      fontSize: '9px',
                      fontWeight: 700,
                      padding: '5px 4px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: active ? 'rgba(165,255,117,0.18)' : 'transparent',
                      color: active ? '#a5ff75' : '#88a192',
                      border: active ? '1px solid rgba(165,255,117,0.45)' : '1px solid transparent',
                    }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Story panels during scroll (full-width inset-x-4 on mobile, left/right on md+) */}
        {currentScene && (
          <div
            key={storyIdx}
            className={`absolute pointer-events-none z-20 inset-x-4 md:inset-x-auto ${
              currentScene.align === 'right' ? 'md:right-[6vw]' : 'md:left-[6vw]'
            }`}
            style={{
              bottom: '6%',
              maxWidth: '370px',
              margin: '0 auto',
              background: 'rgba(9,13,11,0.84)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(165,255,117,0.22)',
              borderRadius: '16px',
              padding: '18px 20px',
              animation: 'story-fade-in 0.55s ease forwards',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p
                style={{
                  color: '#a5ff75',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  margin: 0,
                }}
              >
                {currentScene.label}
              </p>
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 800,
                  color: '#090d0b',
                  background: '#a5ff75',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  whiteSpace: 'nowrap',
                }}
              >
                {currentScene.badge}
              </span>
            </div>
            <p
              style={{
                color: 'rgba(236,247,240,0.92)',
                fontSize: '0.88rem',
                fontWeight: 500,
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              {currentScene.text}
            </p>
          </div>
        )}

        {/* Bottom scroll progress bar */}
        <div
          className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none"
          style={{ height: '3px', background: 'rgba(255,255,255,0.08)' }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg, #a5ff75, #34d399)',
              transition: 'width 0.08s linear',
            }}
          />
        </div>
      </div>
    </div>
  );
}
