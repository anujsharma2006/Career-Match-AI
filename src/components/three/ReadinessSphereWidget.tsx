import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function ReadinessCore({ readiness }: { readiness: number }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.28;
      coreRef.current.rotation.x += delta * 0.1;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.32;
    }
  });

  const color = readiness >= 80 ? '#22D3EE' : readiness >= 65 ? '#3B82F6' : '#8B5CF6';

  return (
    <Float speed={1.8} rotationIntensity={0.25} floatIntensity={0.35}>
      <group>
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshPhysicalMaterial
            color="#1e3a8a"
            emissive={color}
            emissiveIntensity={0.55}
            roughness={0.18}
            metalness={0.2}
            wireframe={false}
            transparent
            opacity={0.85}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[1.32, 1]} />
          <meshBasicMaterial color="#60A5FA" wireframe transparent opacity={0.25} />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
          <torusGeometry args={[1.6, 0.02, 16, 72]} />
          <meshBasicMaterial color={color} transparent opacity={0.65} />
        </mesh>
      </group>
    </Float>
  );
}

export default function ReadinessSphereWidget({ readiness }: { readiness: number }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.3], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.5} color="#93C5FD" />
      <pointLight position={[4, 4, 4]} intensity={2} color="#3B82F6" />
      <pointLight position={[-4, -3, 2]} intensity={1.5} color="#8B5CF6" />
      <ReadinessCore readiness={readiness} />
      <Sparkles count={24} scale={4} size={1.5} speed={0.3} opacity={0.5} color="#22D3EE" />
    </Canvas>
  );
}
