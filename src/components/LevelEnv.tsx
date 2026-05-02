import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Voxel, Crate, Bush, MarketStall } from './VoxelModels';
import { LevelId } from '../types';

export const LevelEnv = ({ levelId, isScanning, onRegister }: { levelId: LevelId, isScanning?: boolean, onRegister: (mesh: THREE.Mesh | null) => void }) => {
  const elements = useMemo(() => {
    const items: React.ReactNode[] = [];

    switch (levelId) {
      case 1: // Office
        for (let i = 0; i < 20; i++) {
          const x = (Math.random() - 0.5) * 45;
          const z = (Math.random() - 0.5) * 45;
          // Cubicle
          items.push(<Voxel key={`wall1-${i}`} position={[x, 1, z]} size={[4, 2, 0.2]} color="#ccc" name="obstacle" onRegister={onRegister} />);
          items.push(<Voxel key={`wall2-${i}`} position={[x - 2, 1, z + 1]} size={[0.2, 2, 2]} color="#ccc" name="obstacle" onRegister={onRegister} />);
          // Desk
          items.push(<Voxel key={`desk-${i}`} position={[x, 0.7, z + 1]} size={[3.5, 0.1, 1.5]} color="#5d4037" name="obstacle" onRegister={onRegister} />);
        }
        // Barriers/Files
        for (let i = 0; i < 12; i++) {
          const x = (Math.random() - 0.5) * 40;
          const z = (Math.random() - 0.5) * 40;
          items.push(<Voxel key={`unit-${i}`} position={[x, 1.5, z]} size={[1.2, 3, 1.2]} color="#424242" name="obstacle" onRegister={onRegister} />);
        }
        // Interactive Props for Office
        for (let i = 0; i < 8; i++) {
          const x = (Math.random() - 0.5) * 35;
          const z = (Math.random() - 0.5) * 35;
          if (Math.random() > 0.5) {
            items.push(<Crate key={`office-crate-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />);
          } else {
            items.push(<Bush key={`office-bush-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />); // Indoor plants
          }
        }
        break;
      case 2: // City
        for (let i = 0; i < 15; i++) {
          const x = (Math.random() - 0.5) * 70;
          const z = (Math.random() - 0.5) * 70;
          const height = 8 + Math.random() * 20;
          items.push(<Voxel key={`building-${i}`} position={[x, height / 2, z]} size={[8, height, 8]} color={`hsl(${Math.random() * 360}, 40%, ${30 + Math.random() * 20}%)`} name="obstacle" onRegister={onRegister} />);
          // Windows
          for (let h = 2; h < height; h += 4) {
            items.push(<Voxel key={`win-${i}-${h}`} position={[x, h, z + 4.1]} size={[6, 1.5, 0.1]} color="#ffff33" />);
          }
        }
        // Traffic/Street hurdles
        for (let i = 0; i < 20; i++) {
          const x = (Math.random() - 0.5) * 60;
          const z = (Math.random() - 0.5) * 60;
          items.push(<Voxel key={`car-${i}`} position={[x, 0.5, z]} size={[3, 1, 2]} color={Math.random() > 0.5 ? "#ff0000" : "#444"} name="obstacle" onRegister={onRegister} />);
          items.push(<Voxel key={`pole-${i}`} position={[x + 4, 2, z + 4]} size={[0.3, 4, 0.3]} color="#222" name="obstacle" onRegister={onRegister} />);
        }
        // Interactive Props for City
        for (let i = 0; i < 10; i++) {
          const x = (Math.random() - 0.5) * 55;
          const z = (Math.random() - 0.5) * 55;
          const rand = Math.random();
          if (rand < 0.33) {
            items.push(<MarketStall key={`city-stall-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />);
          } else if (rand < 0.66) {
            items.push(<Crate key={`city-crate-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />);
          } else {
            items.push(<Bush key={`city-bush-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />);
          }
        }
        break;
      case 3: // Stadium
        // Field markings
        items.push(<Voxel key="field-grass" position={[0, 0.01, 0]} size={[60, 0.01, 40]} color="#388e3c" />);
        items.push(<Voxel key="field-line" position={[0, 0.02, 0]} size={[0.2, 0.01, 40]} color="#fff" />);
        // Stands
        for (let i = 0; i < 6; i++) {
          const depth = 5 + i * 5;
          items.push(<Voxel key={`stand-n-${i}`} position={[0, i * 1, -25 - depth]} size={[80, 1.2, 6]} color="#616161" name="obstacle" onRegister={onRegister} />);
          items.push(<Voxel key={`stand-s-${i}`} position={[0, i * 1, 25 + depth]} size={[80, 1.2, 6]} color="#616161" name="obstacle" onRegister={onRegister} />);
        }
        // Hurdle props (Training gear)
        for (let i = 0; i < 15; i++) {
          const x = (Math.random() - 0.5) * 50;
          const z = (Math.random() - 0.5) * 30;
          items.push(<Voxel key={`prop-${i}`} position={[x, 0.5, z]} size={[1.5, 1, 1.5]} color="#f44336" name="obstacle" onRegister={onRegister} />);
        }
        // Goal posts
        items.push(<Voxel key="goal-1" position={[0, 2, -20]} size={[10, 0.2, 0.2]} color="#fff" />);
        items.push(<Voxel key="goal-2" position={[0, 2, 20]} size={[10, 0.2, 0.2]} color="#fff" />);
        break;
      case 4: // Jungle
        for (let i = 0; i < 60; i++) {
          const x = (Math.random() - 0.5) * 60;
          const z = (Math.random() - 0.5) * 60;
          const height = 4 + Math.random() * 6;
          items.push(<Voxel key={`trunk-${i}`} position={[x, height / 2, z]} size={[0.8, height, 0.8]} color="#3e2723" name="obstacle" onRegister={onRegister} />);
          items.push(<Voxel key={`leaves-${i}`} position={[x, height + 1, z]} size={[4, 3, 4]} color="#1b5e20" />);
        }
        // Rocks
        for (let i = 0; i < 15; i++) {
          const x = (Math.random() - 0.5) * 50;
          const z = (Math.random() - 0.5) * 50;
          items.push(<Voxel key={`rock-${i}`} position={[x, 0.4, z]} size={[2, 0.8, 2]} color="#757575" name="obstacle" onRegister={onRegister} />);
        }
        break;
      case 5: // Desert
        for (let i = 0; i < 20; i++) {
          const x = (Math.random() - 0.5) * 70;
          const z = (Math.random() - 0.5) * 70;
          // Cactus
          items.push(<Voxel key={`cactus-main-${i}`} position={[x, 1, z]} size={[0.4, 2, 0.4]} color="#1b5e20" name="obstacle" onRegister={onRegister} />);
          items.push(<Voxel key={`cactus-arm1-${i}`} position={[x + 0.4, 1.2, z]} size={[0.6, 0.3, 0.3]} color="#1b5e20" />);
          items.push(<Voxel key={`cactus-arm2-${i}`} position={[x - 0.4, 0.8, z]} size={[0.6, 0.3, 0.3]} color="#1b5e20" />);
        }
        // Dunes & Ruins
        for (let i = 0; i < 15; i++) {
          const x = (Math.random() - 0.5) * 90;
          const z = (Math.random() - 0.5) * 90;
          if (Math.random() > 0.3) {
            items.push(<Voxel key={`dune-${i}`} position={[x, 0.5, z]} size={[20, 1.5, 20]} color="#c2a47c" />);
          } else {
            items.push(<Voxel key={`ruin-${i}`} position={[x, 2, z]} size={[4, 4, 4]} color="#a1887f" name="obstacle" onRegister={onRegister} />);
          }
        }
        break;
      case 6: // Space Station
        // Central Lab Module
        items.push(<Voxel key="central-module" position={[0, 4, 0]} size={[12, 8, 12]} color="#e0e0e0" name="obstacle" onRegister={onRegister} />);
        // Solar Arrays
        for (let i = 0; i < 4; i++) {
          const angle = (i * Math.PI) / 2;
          const x = Math.cos(angle) * 15;
          const z = Math.sin(angle) * 15;
          items.push(<Voxel key={`solar-link-${i}`} position={[x / 2, 4, z / 2]} size={[x ? 10 : 0.5, 0.5, z ? 10 : 0.5]} color="#444" />);
          items.push(<Voxel key={`solar-panel-${i}`} position={[x, 4, z]} size={[8, 0.2, 8]} color="#0d47a1" name="obstacle" onRegister={onRegister} />);
        }
        // Lab Equipment & Computer Consoles
        for (let i = 0; i < 20; i++) {
          const x = (Math.random() - 0.5) * 60;
          const z = (Math.random() - 0.5) * 60;
          if (Math.abs(x) > 8 || Math.abs(z) > 8) {
             items.push(<Voxel key={`lab-${i}`} position={[x, 1, z]} size={[1.5, 2, 1.5]} color="#90caf9" name="obstacle" onRegister={onRegister} />);
             items.push(<Voxel key={`screen-${i}`} position={[x, 2, z]} size={[1.2, 0.8, 0.1]} color="#00e5ff" />);
          }
        }
        break;
      case 7: // Haunted Mansion
        // Walls & Pillars
        for (let i = 0; i < 12; i++) {
          const x = (i % 4 === 0) ? -20 : (i % 4 === 1) ? 20 : (Math.random() - 0.5) * 40;
          const z = (Math.random() - 0.5) * 60;
          items.push(<Voxel key={`mansion-pillar-${i}`} position={[x, 5, z]} size={[2, 10, 2]} color="#424242" name="obstacle" onRegister={onRegister} />);
        }
        // Bookshelves
        for (let i = 0; i < 15; i++) {
          const x = Math.random() > 0.5 ? -25 : 25;
          const z = (Math.random() - 0.5) * 50;
          items.push(<Voxel key={`shelf-${i}`} position={[x, 3, z]} size={[2, 6, 8]} color="#3e2723" name="obstacle" onRegister={onRegister} />);
          // "Books" details
          items.push(<Voxel key={`books-${i}`} position={[x + (x > 0 ? -1.1 : 1.1), 3, z]} size={[0.2, 5, 7]} color="#b71c1c" />);
        }
        // Old Crates and Furniture
        for (let i = 0; i < 20; i++) {
          const x = (Math.random() - 0.5) * 40;
          const z = (Math.random() - 0.5) * 40;
          const rand = Math.random();
          if (rand < 0.5) {
            items.push(<Crate key={`ghost-crate-${i}`} position={[x, 0, z]} isScanning={isScanning} onRegister={onRegister} />);
          } else {
            items.push(<Voxel key={`furniture-${i}`} position={[x, 0.8, z]} size={[2, 1.6, 2]} color="#212121" name="obstacle" onRegister={onRegister} />);
          }
        }
        break;
    }

    return items;
  }, [levelId, onRegister]);

  return <>{elements}</>;
};
