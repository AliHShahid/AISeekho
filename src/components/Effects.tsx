import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const FootstepEffect = ({ position, levelId, rotation }: { position: [number, number, number], levelId: number, rotation: THREE.Euler }) => {
  const particles = useRef<THREE.Group>(null);
  
  // Decide particle color and type based on level
  const config = useMemo(() => {
    switch (levelId) {
      case 5: // Desert
        return { color: '#e2ccab', size: 0.18, count: 12, speed: 1.8, spread: 2.5 };
      case 3: // Stadium (Rainy)
        return { color: '#ffffff', size: 0.08, count: 15, speed: 3.5, spread: 3 };
      case 4: // Jungle (Mud/Sand)
        return { color: '#4e342e', size: 0.14, count: 8, speed: 1.2, spread: 1.5 };
      default:
        return { color: '#cccccc', size: 0.06, count: 6, speed: 1, spread: 1.2 };
    }
  }, [levelId]);

  useFrame((state, delta) => {
    if (particles.current) {
      particles.current.children.forEach((p: any) => {
        p.position.y += delta * config.speed;
        p.position.x += (p.userData.vx || 0) * delta;
        p.position.z += (p.userData.vz || 0) * delta;
        p.scale.multiplyScalar(0.92); // Faster shrink
        if (p.material) {
          p.material.opacity = Math.max(0, p.material.opacity - delta * 1.5);
        }
      });
    }
  });

  const particleElements = useMemo(() => {
    return Array.from({ length: config.count }).map((_, i) => {
      const vx = (Math.random() - 0.5) * config.spread;
      const vz = (Math.random() - 0.5) * config.spread;
      return (
        <mesh key={i} position={[0, 0, 0]} userData={{ vx, vz }}>
          <boxGeometry args={[config.size, config.size, config.size]} />
          <meshBasicMaterial color={config.color} transparent opacity={0.8} />
        </mesh>
      );
    });
  }, [config]);

  return (
    <group position={position} rotation={rotation}>
      <group ref={particles}>
        {particleElements}
      </group>
    </group>
  );
};

export const PlayerGlow = ({ active }: { active: boolean }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      meshRef.current.scale.set(pulse, 1, pulse);
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = Math.PI / 2;
      const ringPulse = 1.2 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      ringRef.current.scale.set(ringPulse, ringPulse, 1);
    }
  });

  if (!active) return null;

  return (
    <group position={[0, 0.05, 0]}>
      {/* Horizontal Scanner Ring */}
      <mesh ref={ringRef}>
        <ringGeometry args={[1.5, 1.6, 32]} />
        <meshBasicMaterial color="#00ff41" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      
      {/* Vertical technical glow cylinder */}
      <mesh ref={meshRef} position={[0, 1.2, 0]}>
        <cylinderGeometry args={[1.2, 0.8, 2.5, 8, 1, true]} />
        <meshBasicMaterial 
          color="#00ff41" 
          transparent 
          opacity={0.08} 
          side={THREE.DoubleSide}
          wireframe
        />
      </mesh>
    </group>
  );
};
