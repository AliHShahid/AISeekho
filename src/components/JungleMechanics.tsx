import React from 'react';
import { Voxel } from './VoxelModels';

interface QuicksandProps {
  position: [number, number, number];
  size: [number, number];
}

export const Quicksand: React.FC<QuicksandProps> = ({ position, size }) => {
  return (
    <group position={position}>
      {/* The visual "pit" */}
      <Voxel position={[0, -0.4, 0]} size={[size[0], 0.2, size[1]]} color="#4e342e" />
      {/* Decorative bubbles or bits */}
      <Voxel position={[size[0]*0.2, -0.35, size[1]*0.1]} size={[0.4, 0.1, 0.4]} color="#3e2723" />
      <Voxel position={[-size[0]*0.3, -0.35, -size[1]*0.2]} size={[0.6, 0.1, 0.6]} color="#3e2723" />
    </group>
  );
};

export const JungleMechanics = () => {
  const zones = [
    { pos: [15, 0, 15] as [number, number, number], size: [8, 8] as [number, number] },
    { pos: [-20, 0, -10] as [number, number, number], size: [10, 6] as [number, number] },
    { pos: [5, 0, -25] as [number, number, number], size: [6, 12] as [number, number] },
  ];

  return (
    <group>
      {zones.map((z, i) => <Quicksand key={i} position={z.pos} size={z.size} />)}
    </group>
  );
};
