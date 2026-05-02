import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Search } from 'lucide-react';

interface VoxelProps {
  position: [number, number, number];
  size?: [number, number, number];
  color: string;
  name?: string;
  opacity?: number;
  onRegister?: (mesh: THREE.Mesh | null) => void;
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);

export const Voxel: React.FC<VoxelProps> = ({ position, size = [1, 1, 1], color, name, opacity = 1, onRegister }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (name === 'obstacle' && onRegister) {
      onRegister(meshRef.current);
    }
  }, [name, onRegister]);

  return (
    <mesh ref={meshRef} position={position} name={name} scale={size}>
      <primitive object={boxGeo} attach="geometry" />
      <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

export const VoxelCharacter = ({ position, color = "#ff5722", onClick, opacity = 1, scale = 1 }: { position: [number, number, number], color?: string, onClick?: () => void, opacity?: number, scale?: number }) => {
  return (
    <group position={position} onClick={onClick} scale={[scale, scale, scale]}>
      {/* Body */}
      <Voxel position={[0, 0.5, 0]} size={[0.6, 0.6, 0.4]} color={color} opacity={opacity} />
      {/* Head */}
      <Voxel position={[0, 1.1, 0]} size={[0.4, 0.4, 0.4]} color="#ffdbac" opacity={opacity} />
      {/* Eyes */}
      <Voxel position={[0.1, 1.15, 0.2]} size={[0.1, 0.1, 0.1]} color="#000" opacity={opacity} />
      <Voxel position={[-0.1, 1.15, 0.2]} size={[0.1, 0.1, 0.1]} color="#000" opacity={opacity} />
      {/* Arms */}
      <Voxel position={[0.4, 0.5, 0]} size={[0.2, 0.5, 0.2]} color={color} opacity={opacity} />
      <Voxel position={[-0.4, 0.5, 0]} size={[0.2, 0.5, 0.2]} color={color} opacity={opacity} />
      {/* Legs */}
      <Voxel position={[0.15, 0, 0]} size={[0.2, 0.6, 0.2]} color="#333" opacity={opacity} />
      <Voxel position={[-0.15, 0, 0]} size={[0.2, 0.6, 0.2]} color="#333" opacity={opacity} />
    </group>
  );
};

export const PlayerAvatar = ({ position, rotation, isMoving, isFiring, color = "#00FF41" }: { position: [number, number, number], rotation: THREE.Euler, isMoving: boolean, isFiring?: boolean, color?: string }) => {
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (isMoving) {
      const t = state.clock.elapsedTime * 10;
      const swing = Math.sin(t) * 0.5;
      if (leftArmRef.current) leftArmRef.current.rotation.x = swing;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -swing;
      if (leftLegRef.current) leftLegRef.current.rotation.x = -swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = swing;
    } else {
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0;
      if (rightArmRef.current) rightArmRef.current.rotation.x = 0;
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
    }

    if (isFiring && rightArmRef.current) {
      rightArmRef.current.rotation.x = -Math.PI / 2.5; // Tactical recoil position
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Torso & Armor */}
      <Voxel position={[0, 0.8, 0]} size={[0.6, 0.8, 0.4]} color="#1a1a1e" /> {/* Base suit */}
      <Voxel position={[0, 0.85, 0.1]} size={[0.5, 0.6, 0.3]} color="#2a2a30" /> {/* Chest plate */}
      <Voxel position={[0, 0.9, 0.2]} size={[0.2, 0.2, 0.15]} color={color} /> {/* Core reactor */}
      
      {/* Backpack/Utility Pack */}
      <Voxel position={[0, 0.9, -0.25]} size={[0.4, 0.5, 0.2]} color="#0a0a0c" />
      <Voxel position={[0.15, 1.0, -0.3]} size={[0.08, 0.08, 0.08]} color={color} /> {/* Status light */}

      {/* Head & Helmet */}
      <group position={[0, 1.45, 0]}>
        <Voxel position={[0, 0, 0]} size={[0.45, 0.45, 0.45]} color="#1a1a1e" /> {/* Helmet */}
        <Voxel position={[0, 0.05, 0.18]} size={[0.36, 0.12, 0.1]} color={color} /> {/* Visor Glow */}
        <Voxel position={[0, -0.1, 0.15]} size={[0.3, 0.12, 0.1]} color="#333" /> {/* Face guard */}
        <Voxel position={[0.22, 0, 0]} size={[0.05, 0.15, 0.1]} color="#222" /> {/* Side comms */}
        <Voxel position={[-0.22, 0, 0]} size={[0.05, 0.15, 0.1]} color="#222" /> {/* Side comms */}
      </group>
      
      {/* Arms */}
      <group ref={leftArmRef} position={[-0.45, 1.1, 0]}>
        <Voxel position={[0, -0.3, 0]} size={[0.2, 0.6, 0.2]} color="#1a1a1e" />
        <Voxel position={[0, -0.1, 0.05]} size={[0.25, 0.2, 0.2]} color="#2a2a30" /> {/* Shoulder pauldron */}
      </group>
      <group ref={rightArmRef} position={[0.45, 1.1, 0]}>
        <Voxel position={[0, -0.3, 0]} size={[0.2, 0.6, 0.2]} color="#1a1a1e" />
        <Voxel position={[0, -0.1, 0.05]} size={[0.25, 0.2, 0.2]} color="#2a2a30" /> {/* Shoulder pauldron */}
        
        {/* Tactical Pulse Rifle */}
        <group position={[0, -0.5, 0.3]} rotation={[0, 0, 0]}>
          <Voxel position={[0, 0, 0]} size={[0.12, 0.22, 0.7]} color="#121212" /> {/* Main frame */}
          <Voxel position={[0, -0.15, -0.1]} size={[0.1, 0.2, 0.15]} color="#1a1a1e" /> {/* Grip */}
          <Voxel position={[0, 0.15, -0.05]} size={[0.08, 0.1, 0.25]} color="#333" /> {/* Tactical Scope */}
          <Voxel position={[0, 0.15, 0.12]} size={[0.06, 0.06, 0.05]} color={color} /> {/* Scope Lens */}
          <Voxel position={[0, -0.02, 0.45]} size={[0.08, 0.08, 0.6]} color="#000" /> {/* Energy Barrel */}
          <Voxel position={[0, -0.02, 0.2]} size={[0.14, 0.1, 0.4]} color="#222" /> {/* Heat shield */}
          
          {/* Muzzle Effects */}
          {isFiring && (
            <group position={[0, -0.02, 0.75]}>
              <Voxel position={[0, 0, 0]} size={[0.25, 0.25, 0.25]} color="#ffff00" />
              <Voxel position={[0, 0, 0.2]} size={[0.15, 0.15, 0.5]} color="#ffffff" />
              <pointLight intensity={3} distance={10} color="#ffff00" />
            </group>
          )}
        </group>
      </group>
      
      {/* Legs */}
      <group ref={leftLegRef} position={[-0.2, 0.4, 0]}>
        <Voxel position={[0, -0.4, 0]} size={[0.25, 0.8, 0.25]} color="#1a1a1e" />
        <Voxel position={[0, -0.2, 0.1]} size={[0.2, 0.2, 0.1]} color="#2a2a30" /> {/* Knee pad */}
      </group>
      <group ref={rightLegRef} position={[0.2, 0.4, 0]}>
        <Voxel position={[0, -0.4, 0]} size={[0.25, 0.8, 0.25]} color="#1a1a1e" />
        <Voxel position={[0, -0.2, 0.1]} size={[0.2, 0.2, 0.1]} color="#2a2a30" /> {/* Knee pad */}
      </group>
    </group>
  );
};

export const Crate = ({ position, isScanning, onRegister }: { position: [number, number, number], isScanning?: boolean, onRegister?: (mesh: THREE.Mesh | null) => void }) => {
  return (
    <group position={position}>
      <Voxel position={[0, 0.4, 0]} size={[0.8, 0.8, 0.8]} color="#a1887f" name="obstacle" onRegister={onRegister} />
      {/* Decorative metal corner bands to distinguish */}
      <Voxel position={[0.4, 0.4, 0.4]} size={[0.1, 0.82, 0.1]} color="#424242" />
      <Voxel position={[-0.4, 0.4, 0.4]} size={[0.1, 0.82, 0.1]} color="#424242" />
      <Voxel position={[0.4, 0.4, -0.4]} size={[0.1, 0.82, 0.1]} color="#424242" />
      <Voxel position={[-0.4, 0.4, -0.4]} size={[0.1, 0.82, 0.1]} color="#424242" />
      
      {isScanning && (
        <Html position={[0, 1.2, 0]} center>
          <div className="flex flex-col items-center gap-1">
             <div className="p-1 bg-[#FFD700] border border-black shadow-[2px_2px_0_0_#000] animate-bounce">
                <Search size={8} className="text-black" />
             </div>
             <span className="text-[6px] font-black bg-black text-[#FFD700] px-1 uppercase tracking-tighter">COVER</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export const Bush = ({ position, isScanning, onRegister }: { position: [number, number, number], isScanning?: boolean, onRegister?: (mesh: THREE.Mesh | null) => void }) => {
  return (
    <group position={position}>
      <Voxel position={[0, 0.3, 0]} size={[1.2, 0.6, 1.2]} color="#2e7d32" name="obstacle" onRegister={onRegister} />
      <Voxel position={[0.2, 0.6, -0.1]} size={[0.9, 0.6, 0.9]} color="#1b5e20" />
      <Voxel position={[-0.3, 0.5, 0.3]} size={[0.8, 0.5, 0.8]} color="#388e3c" />
      
      {isScanning && (
        <Html position={[0, 1.3, 0]} center>
          <div className="flex flex-col items-center gap-1">
             <div className="p-1 bg-[#FFD700] border border-black shadow-[2px_2px_0_0_#000] animate-bounce">
                <Search size={8} className="text-black" />
             </div>
             <span className="text-[6px] font-black bg-black text-[#FFD700] px-1 uppercase tracking-tighter">COVER</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export const MarketStall = ({ position, isScanning, onRegister }: { position: [number, number, number], isScanning?: boolean, onRegister?: (mesh: THREE.Mesh | null) => void }) => {
  return (
    <group position={position}>
      {/* Table */}
      <Voxel position={[0, 0.4, 0]} size={[2.5, 0.1, 1.5]} color="#5d4037" name="obstacle" onRegister={onRegister} />
      <Voxel position={[1.1, 0.2, 0.6]} size={[0.1, 0.4, 0.1]} color="#3e2723" />
      <Voxel position={[-1.1, 0.2, 0.6]} size={[0.1, 0.4, 0.1]} color="#3e2723" />
      <Voxel position={[1.1, 0.2, -0.6]} size={[0.1, 0.4, 0.1]} color="#3e2723" />
      <Voxel position={[-1.1, 0.2, -0.6]} size={[0.1, 0.4, 0.1]} color="#3e2723" />
      
      {/* Roof */}
      <Voxel position={[1.2, 1, 0.7]} size={[0.1, 2, 0.1]} color="#3e2723" />
      <Voxel position={[-1.2, 1, 0.7]} size={[0.1, 2, 0.1]} color="#3e2723" />
      <Voxel position={[1.2, 1, -0.7]} size={[0.1, 2, 0.1]} color="#3e2723" />
      <Voxel position={[-1.2, 1, -0.7]} size={[0.1, 2, 0.1]} color="#3e2723" />
      <Voxel position={[0, 2, 0]} size={[2.8, 0.1, 1.8]} color="#b71c1c" />

      {isScanning && (
        <Html position={[0, 2.4, 0]} center>
          <div className="flex flex-col items-center gap-1">
             <div className="p-1 bg-[#FFD700] border border-black shadow-[2px_2px_0_0_#000] animate-bounce">
                <Search size={8} className="text-black" />
             </div>
             <span className="text-[6px] font-black bg-black text-[#FFD700] px-1 uppercase tracking-tighter">COVER</span>
          </div>
        </Html>
      )}
    </group>
  );
};

export const HiderAvatar = ({ rotation, isMoving, color = "#ff5722", opacity = 1, type = 'NORMAL' }: { 
  rotation: THREE.Euler, 
  isMoving: boolean, 
  color?: string,
  opacity?: number,
  type?: string
}) => {
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const lerpFactor = 1 - Math.exp(-8 * delta);
    
    if (bodyRef.current) {
      // Subtle idle breathing and sway
      bodyRef.current.position.y = Math.sin(t * 2) * 0.04;
      bodyRef.current.rotation.z = Math.sin(t * 1.5) * 0.02;
    }

    if (isMoving) {
      const swingSpeed = 14;
      const swingAmount = 0.5;
      const swing = Math.sin(t * swingSpeed) * swingAmount;
      
      // Arm swings counter to legs
      if (leftArmRef.current) leftArmRef.current.rotation.x = swing;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -swing;
      if (leftLegRef.current) leftLegRef.current.rotation.x = -swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = swing;

      // Lean forward when moving
      if (bodyRef.current) {
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0.2, lerpFactor);
      }
    } else {
      // Smooth reset to idle stance
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, lerpFactor);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, lerpFactor);
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, lerpFactor);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, lerpFactor);
      if (bodyRef.current) {
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, 0, lerpFactor);
      }
    }
  });

  const scale = type === 'SUB_SPLITTER' ? 0.6 : 1;
  const cloakColor = type === 'SHADOW' ? '#111111' : '#1a1a1a';

  return (
    <group rotation={rotation} scale={[scale, scale, scale]}>
      <group ref={bodyRef}>
        <Voxel position={[0, 0.6, 0]} size={[0.5, 0.8, 0.3]} color={cloakColor} opacity={opacity} />
        <Voxel position={[0, 0.7, 0.1]} size={[0.4, 0.6, 0.2]} color={color} opacity={opacity} />
        
        <group position={[0, 1.25, 0]}>
          <Voxel position={[0, 0, 0]} size={[0.4, 0.4, 0.4]} color={cloakColor} opacity={opacity} />
          <Voxel position={[0, 0.1, 0.15]} size={[0.3, 0.2, 0.15]} color="#000" opacity={opacity} />
          <Voxel position={[0.1, 0.1, 0.2]} size={[0.08, 0.08, 0.05]} color={color} opacity={opacity} />
          <Voxel position={[-0.1, 0.1, 0.2]} size={[0.08, 0.08, 0.05]} color={color} opacity={opacity} />
        </group>

        <group ref={leftArmRef} position={[-0.35, 0.9, 0]}>
          <Voxel position={[0, -0.3, 0]} size={[0.15, 0.6, 0.15]} color={cloakColor} opacity={opacity} />
        </group>
        <group ref={rightArmRef} position={[0.35, 0.9, 0]}>
          <Voxel position={[0, -0.3, 0]} size={[0.15, 0.6, 0.15]} color={cloakColor} opacity={opacity} />
        </group>

        <group ref={leftLegRef} position={[-0.15, 0.25, 0]}>
          <Voxel position={[0, -0.25, 0]} size={[0.18, 0.5, 0.18]} color={cloakColor} opacity={opacity} />
        </group>
        <group ref={rightLegRef} position={[0.15, 0.25, 0]}>
          <Voxel position={[0, -0.25, 0]} size={[0.18, 0.5, 0.18]} color={cloakColor} opacity={opacity} />
        </group>
      </group>
    </group>
  );
};

export const Hider = ({ id, position, color, type = 'NORMAL', playerPos, isPaused, onRegister, obstaclesRef }: { 
  id: string,
  position: [number, number, number], 
  color: string, 
  type?: string,
  playerPos: THREE.Vector3 | null,
  isPaused: boolean,
  onRegister: (id: string, group: THREE.Group | null) => void,
  obstaclesRef: React.MutableRefObject<THREE.Mesh[]>
}) => {
  const meshRef = useRef<THREE.Group>(null);

  useEffect(() => {
    onRegister(id, meshRef.current);
    return () => onRegister(id, null);
  }, [id, onRegister]);

  const [isMoving, setIsMoving] = React.useState(false);
  const patrolTarget = useRef(new THREE.Vector3((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80));
  const waitTime = useRef(0);
  const aiState = useRef<'PATROL' | 'HIDE' | 'FLEE'>('PATROL');
  const currentTarget = useRef(new THREE.Vector3());
  const lastStateChange = useRef(0);

  const checkCollision = (pos: THREE.Vector3) => {
    const radius = 0.6;
    for (const mesh of obstaclesRef.current) {
      if (!mesh) continue;
      const box = new THREE.Box3().setFromObject(mesh);
      box.expandByScalar(radius);
      if (box.containsPoint(pos)) return true;
    }
    return false;
  };

  const findBestCover = (pPos: THREE.Vector3, hPos: THREE.Vector3) => {
    if (obstaclesRef.current.length === 0) return null;
    
    // Sort obstacles by distance to hider
    const candidates = [...obstaclesRef.current]
      .map(mesh => {
        const obsPos = new THREE.Vector3();
        mesh.getWorldPosition(obsPos);
        return { mesh, dist: obsPos.distanceTo(hPos), pos: obsPos };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5); // Pick from 5 nearest

    for (const cand of candidates) {
      const dirFromPlayer = new THREE.Vector3().subVectors(cand.pos, pPos).normalize();
      const hidePos = cand.pos.clone().add(dirFromPlayer.multiplyScalar(2.2));
      hidePos.y = 0;
      
      // Basic sanity check: Is this hide pos further from player than the obstacle?
      if (hidePos.distanceTo(pPos) > cand.pos.distanceTo(pPos)) {
        return hidePos;
      }
    }
    return null;
  };

  useFrame((state, delta) => {
    if (!meshRef.current || !playerPos || isPaused) return;

    const currentPos = meshRef.current.position;
    const distToPlayer = currentPos.distanceTo(playerPos);
    const time = state.clock.elapsedTime;
    const steer = new THREE.Vector3(0, 0, 0);

    // State Logic
    if (distToPlayer < 12) {
      aiState.current = 'FLEE';
    } else if (distToPlayer < 35 && aiState.current !== 'FLEE') {
      if (aiState.current !== 'HIDE' || time - lastStateChange.current > 2) {
        const cover = findBestCover(playerPos, currentPos);
        if (cover) {
          currentTarget.current.copy(cover);
          aiState.current = 'HIDE';
          lastStateChange.current = time;
        }
      }
    } else if (aiState.current !== 'HIDE' && aiState.current !== 'FLEE') {
      if (currentPos.distanceTo(patrolTarget.current) < 3) {
        patrolTarget.current.set((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80);
      }
      aiState.current = 'PATROL';
    }

    // Process State
    let moveSpeed = 4.0;
    if (aiState.current === 'FLEE') {
      const fleeDir = new THREE.Vector3().subVectors(currentPos, playerPos).normalize();
      // Add some "jitter" to make it harder to hit
      fleeDir.x += Math.sin(time * 5) * 0.3;
      fleeDir.z += Math.cos(time * 5) * 0.3;
      steer.copy(fleeDir);
      moveSpeed = 10.0;
      
      if (distToPlayer > 20) aiState.current = 'HIDE';
    } else if (aiState.current === 'HIDE') {
      const dir = new THREE.Vector3().subVectors(currentTarget.current, currentPos);
      if (dir.length() > 0.5) {
        steer.copy(dir.normalize());
        moveSpeed = 7.0;
      } else {
        // We are at cover. Check if we are still hidden.
        const obsToPlayer = new THREE.Vector3().subVectors(playerPos, currentPos).normalize();
        const obsToPlayerDist = currentPos.distanceTo(playerPos);
        // If we are "exposed", move slightly
        if (Math.random() < 0.02) {
           aiState.current = 'PATROL'; // Force reset
        }
      }
    } else {
      steer.subVectors(patrolTarget.current, currentPos).normalize();
      moveSpeed = 3.5;
    }

    if (steer.lengthSq() > 0.001) {
      steer.y = 0;
      steer.normalize().multiplyScalar(moveSpeed * delta);
      
      const nextX = currentPos.x + steer.x;
      const nextZ = currentPos.z + steer.z;

      const collX = checkCollision(new THREE.Vector3(nextX, currentPos.y, currentPos.z));
      if (!collX) {
        currentPos.x = nextX;
      } else if (aiState.current === 'PATROL') {
        patrolTarget.current.set((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80);
      }

      const collZ = checkCollision(new THREE.Vector3(currentPos.x, currentPos.y, nextZ));
      if (!collZ) {
        currentPos.z = nextZ;
      } else if (aiState.current === 'PATROL') {
        patrolTarget.current.set((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80);
      }

      currentPos.x = THREE.MathUtils.clamp(currentPos.x, -50, 50);
      currentPos.z = THREE.MathUtils.clamp(currentPos.z, -50, 50);
      
      const targetRot = Math.atan2(steer.x, steer.z);
      const rotationLerp = 1 - Math.exp(-10 * delta);
      let diff = targetRot - meshRef.current.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      meshRef.current.rotation.y += diff * rotationLerp;
      setIsMoving(true);
    } else {
      setIsMoving(false);
    }
  });

  const opacity = useMemo(() => {
    if (type === 'SHADOW' && playerPos) {
       if (!meshRef.current) return 1;
       return Math.max(0.1, 1 - (meshRef.current.position.distanceTo(playerPos) / 15));
    }
    return 1;
  }, [type, playerPos]);

  const displayColor = type === 'SPLITTER' ? '#9c27b0' : type === 'SHADOW' ? '#1a1a1a' : color;

  return (
    <group ref={meshRef} position={position}>
      <HiderAvatar 
        rotation={new THREE.Euler()}
        color={displayColor} 
        opacity={opacity} 
        type={type}
        isMoving={isMoving}
      />
    </group>
  );
};
