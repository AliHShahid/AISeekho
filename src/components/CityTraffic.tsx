import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Voxel } from './VoxelModels';

interface CarProps {
  initialPos: [number, number, number];
  direction: number; // 1 or -1
  speed: number;
  color: string;
}

const Car: React.FC<CarProps> = ({ initialPos, direction, speed, color }) => {
  const meshRef = useRef<THREE.Group>(null);
  const boundary = 45;

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.position.x += speed * direction * delta;

    if (direction > 0 && meshRef.current.position.x > boundary + 10) {
      meshRef.current.position.x = -boundary - 10;
    } else if (direction < 0 && meshRef.current.position.x < -boundary - 10) {
      meshRef.current.position.x = boundary + 10;
    }
  });

  return (
    <group ref={meshRef} position={initialPos}>
      {/* Body */}
      <Voxel position={[0, 0.4, 0]} size={[3.5, 0.8, 1.8]} color={color} name="obstacle" />
      {/* Cabin */}
      <Voxel position={[0, 1.1, 0]} size={[2, 0.6, 1.6]} color="#222" name="obstacle" />
      {/* Headlights */}
      <Voxel position={[direction * 1.7, 0.5, 0.6]} size={[0.2, 0.3, 0.3]} color="#ffffaa" />
      <Voxel position={[direction * 1.7, 0.5, -0.6]} size={[0.2, 0.3, 0.3]} color="#ffffaa" />
    </group>
  );
};

export const CityTraffic = () => {
  const lanes = [
    { z: -15, dir: 1, speed: 12, color: '#e53935' },
    { z: -10, dir: -1, speed: 10, color: '#fb8c00' },
    { z: 10, dir: 1, speed: 15, color: '#1e88e5' },
    { z: 15, dir: -1, speed: 11, color: '#fdd835' },
  ];

  const carsPerLane = 3;

  const traffic = useMemo(() => {
    const list: React.ReactNode[] = [];
    lanes.forEach((lane, laneIdx) => {
      for (let i = 0; i < carsPerLane; i++) {
        const xOffset = (i * 40) - 40;
        list.push(
          <Car 
            key={`car-${laneIdx}-${i}`} 
            initialPos={[xOffset, 0, lane.z]} 
            direction={lane.dir} 
            speed={lane.speed} 
            color={lane.color} 
          />
        );
      }
    });
    return list;
  }, []);

  return <group>{traffic}</group>;
};
