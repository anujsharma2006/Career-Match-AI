import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function NeuralCore({ compact = false }: { compact?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const nodesRef = useRef<THREE.Group>(null);

  const nodeCount = compact ? 28 : 44;
  const radius = compact ? 1.48 : 1.72;

  const { nodePositions, lineGeometry } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      pts.push(new THREE.Vector3(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius));
    }

    const lineVertices: number[] = [];
    const maxDist = compact ? 1.25 : 1.32;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < maxDist) {
          lineVertices.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3));
    return { nodePositions: pts, lineGeometry: geom };
  }, [nodeCount, radius, compact]);

  useEffect(() => {
    return () => {
      lineGeometry.dispose();
    };
  }, [lineGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
      groupRef.current.rotation.x = Math.sin(t * 0.35) * 0.08;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.22;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x -= delta * 0.18;
    }
    if (nodesRef.current) {
      nodesRef.current.rotation.y -= delta * 0.06;
    }
  });

  return (
    <Float speed={1.4} rotationIntensity={0.22} floatIntensity={0.45}>
      <group ref={groupRef}>
        {/* Inner translucent glass core */}
        <mesh>
          <sphereGeometry args={[radius * 0.72, 48, 48]} />
          <meshPhysicalMaterial
            color="#1e3a8a"
            emissive="#3B82F6"
            emissiveIntensity={0.28}
            roughness={0.14}
            metalness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.1}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Inner violet neural core */}
        <mesh>
          <icosahedronGeometry args={[radius * 0.44, 1]} />
          <meshStandardMaterial
            color="#8B5CF6"
            emissive="#8B5CF6"
            emissiveIntensity={0.9}
            wireframe
            transparent
            opacity={0.75}
          />
        </mesh>

        {/* Outer geodesic wireframe lattice */}
        <mesh>
          <icosahedronGeometry args={[radius * 0.96, 2]} />
          <meshBasicMaterial color="#60A5FA" wireframe transparent opacity={0.16} />
        </mesh>

        {/* Neural connections */}
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial color="#3B82F6" transparent opacity={0.42} />
        </lineSegments>

        {/* Connected glowing points */}
        <group ref={nodesRef}>
          {nodePositions.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[idx % 4 === 0 ? 0.048 : 0.03, 12, 12]} />
              <meshBasicMaterial color={idx % 3 === 0 ? '#22D3EE' : idx % 2 === 0 ? '#8B5CF6' : '#60A5FA'} />
            </mesh>
          ))}
        </group>

        {/* Rotating orbital rings */}
        <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0.35, 0]}>
          <torusGeometry args={[radius * 1.24, 0.012, 16, 96]} />
          <meshBasicMaterial color="#60A5FA" transparent opacity={0.55} />
        </mesh>

        <mesh ref={ring2Ref} rotation={[-Math.PI / 3.4, -0.45, 0.4]}>
          <torusGeometry args={[radius * 1.38, 0.01, 16, 96]} />
          <meshBasicMaterial color="#8B5CF6" transparent opacity={0.42} />
        </mesh>

        {/* Orbiting node satellites */}
        <mesh position={[radius * 1.24, 0.25, 0]}>
          <sphereGeometry args={[0.075, 16, 16]} />
          <meshBasicMaterial color="#22D3EE" />
        </mesh>
        <mesh position={[-radius * 1.1, -0.55, 0.45]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshBasicMaterial color="#8B5CF6" />
        </mesh>
      </group>
    </Float>
  );
}

export default function NeuralSphereScene({
  compact = false,
  interactive = true,
}: {
  compact?: boolean;
  interactive?: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, compact ? 5.2 : 5.6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.45} color="#93C5FD" />
      <pointLight position={[5, 5, 5]} intensity={2.2} color="#3B82F6" />
      <pointLight position={[-5, -4, -3]} intensity={1.8} color="#8B5CF6" />
      <pointLight position={[0, 4, -5]} intensity={1.4} color="#22D3EE" />

      <NeuralCore compact={compact} />

      <Sparkles
        count={compact ? 32 : 68}
        scale={6.2}
        size={1.6}
        speed={0.35}
        opacity={0.55}
        color="#60A5FA"
      />

      {interactive && (
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.4}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={(2 * Math.PI) / 3}
        />
      )}
    </Canvas>
  );
}
