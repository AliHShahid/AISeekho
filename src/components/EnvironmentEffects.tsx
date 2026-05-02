import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface EnvironmentEffectsProps {
  levelId: number;
}

export const EnvironmentEffects: React.FC<EnvironmentEffectsProps> = ({ levelId }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  const count = useMemo(() => {
    switch (levelId) {
      case 2: return 2000; // Rain
      case 3: return 3000; // Heavy Rain/Particles
      case 4: return 800;  // Fog/Fireflies
      case 5: return 4000; // Sandstorm/Dust
      case 6: return 1200; // Space Dust/Particles
      case 7: return 1500; // Ghastly Wisps
      default: return 0;
    }
  }, [levelId]);

  const particles = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = Math.random() * 50;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 100;

      if (levelId === 2 || levelId === 3) { // Rain
        velocities[i * 3 + 1] = -1.0 - Math.random() * 1.0;
      } else if (levelId === 5) { // Sandstorm
        velocities[i * 3] = -2.0 - Math.random() * 2.0; 
        velocities[i * 3 + 1] = -0.1 - Math.random() * 0.1;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
      } else if (levelId === 6) { // Space - slow drift
        velocities[i * 3] = (Math.random() - 0.5) * 0.02;
        velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
      } else if (levelId === 7) { // Haunted - erratic
        velocities[i * 3] = (Math.random() - 0.5) * 0.1;
        velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.1;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
      } else { // Fog/Fireflies
        velocities[i * 3] = (Math.random() - 0.5) * 0.05;
        velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.05;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
      }
    }
    
    return { positions, velocities };
  }, [count, levelId]);

  useFrame((state, delta) => {
    if (!pointsRef.current || count === 0) return;

    const positions = pointsRef.current.geometry.attributes.position.array as Float32Array;
    
    for (let i = 0; i < count; i++) {
        // Apply velocity
        positions[i * 3] += particles.velocities[i * 3] * 60 * delta;
        positions[i * 3 + 1] += particles.velocities[i * 3 + 1] * 60 * delta;
        positions[i * 3 + 2] += particles.velocities[i * 3 + 2] * 60 * delta;

        // Reset if out of bounds
        if (levelId === 2 || levelId === 3 || levelId === 5) { // Rain / Sandstorm reset
            if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 50;
            if (positions[i * 3] < -60) positions[i * 3] = 60;
            if (positions[i * 3] > 60) positions[i * 3] = -60;
        } else { // Fog reset
            if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 20;
            if (positions[i * 3 + 1] > 20) positions[i * 3 + 1] = 0;
            if (Math.abs(positions[i * 3]) > 60) positions[i * 3] *= -0.9;
            if (Math.abs(positions[i * 3 + 2]) > 60) positions[i * 3 + 2] *= -0.9;
        }
    }
    
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  if (count === 0) return null;

  const color = levelId === 2 || levelId === 3 ? '#aaccff' : 
                levelId === 5 ? '#c2a47c' : 
                levelId === 6 ? '#b3e5fc' :
                levelId === 7 ? '#69f0ae' : '#ffffff';
  const size = levelId === 2 || levelId === 3 ? 0.06 : 
               levelId === 5 ? 0.12 : 
               levelId === 6 ? 0.2 :
               levelId === 7 ? 0.25 : 0.15;
  const opacity = levelId === 5 ? 0.4 : 
                  levelId === 7 ? 0.3 : 0.6;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particles.positions.length / 3}
          array={particles.positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        color={color}
        transparent
        opacity={opacity}
        sizeAttenuation
      />
    </points>
  );
};
