import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { PointerLockControls, PerspectiveCamera, Html } from '@react-three/drei';
import * as THREE from 'three';
import { MousePointer2 } from 'lucide-react';
import { soundManager } from '../services/soundService';
import { PlayerAvatar } from './VoxelModels';
import { HiderData } from '../types';
import { FootstepEffect, PlayerGlow } from './Effects';

export const Player = ({ onPositionUpdate, isScanning, hiders, onCapture, isPaused, levelId, onPause, isNight, nightVisionActive, hiderMeshesRef, obstaclesRef }: { 
  onPositionUpdate: (pos: THREE.Vector3) => void, 
  isScanning: boolean,
  hiders: HiderData[],
  onCapture: (index: number) => void,
  isPaused: boolean,
  levelId: number,
  onPause: () => void,
  isNight?: boolean,
  nightVisionActive?: boolean,
  hiderMeshesRef: React.MutableRefObject<Record<string, THREE.Group>>,
  obstaclesRef: React.MutableRefObject<THREE.Mesh[]>
}) => {
  const controlsRef = useRef<any>(null);
  const [isLocked, setIsLocked] = useState(false);
  const moveState = useRef({ forward: false, backward: false, left: false, right: false, lastStepTime: 0, isMoving: false });
  const playerPos = useRef(new THREE.Vector3(0, 0, 10));
  const [avatarRotation, setAvatarRotation] = useState(new THREE.Euler());
  const tiltRef = useRef({ x: 0, z: 0 });
  const lastUnlockTime = useRef(0);
  const [footsteps, setFootsteps] = useState<{ id: string, pos: [number, number, number], rot: THREE.Euler }[]>([]);

  const checkCollision = (pos: THREE.Vector3) => {
    const playerRadius = 0.6;
    for (const mesh of obstaclesRef.current) {
        if (!mesh) continue;
        const box = new THREE.Box3().setFromObject(mesh);
        // Expand box by player radius for Minkowski sum approach
        box.expandByScalar(playerRadius);
        if (box.containsPoint(pos)) return true;
    }
    return false;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPaused) return;
      switch (e.code) {
        case 'KeyW': moveState.current.forward = true; break;
        case 'KeyS': moveState.current.backward = true; break;
        case 'KeyA': moveState.current.left = true; break;
        case 'KeyD': moveState.current.right = true; break;
        case 'ArrowUp': moveState.current.forward = true; break;
        case 'ArrowDown': moveState.current.backward = true; break;
        case 'ArrowLeft': moveState.current.left = true; break;
        case 'ArrowRight': moveState.current.right = true; break;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': moveState.current.forward = false; break;
        case 'KeyS': moveState.current.backward = false; break;
        case 'KeyA': moveState.current.left = false; break;
        case 'KeyD': moveState.current.right = false; break;
        case 'ArrowUp': moveState.current.forward = false; break;
        case 'ArrowDown': moveState.current.backward = false; break;
        case 'ArrowLeft': moveState.current.left = false; break;
        case 'ArrowRight': moveState.current.right = false; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPaused]);

  useEffect(() => {
    if (isPaused) {
      if (controlsRef.current && isLocked) {
        controlsRef.current.unlock();
      }
    } else {
      const timeout = setTimeout(() => {
        if (controlsRef.current && !isLocked && !isPaused) {
          const now = Date.now();
          if (now - lastUnlockTime.current > 1300) {
            try {
              controlsRef.current.lock();
            } catch (err) {
              console.warn("Pointer lock could not be acquired:", err);
            }
          }
        }
      }, 150);
      return () => clearTimeout(timeout);
    }
  }, [isPaused, isLocked]);

  const handlePointerLockChange = (locked: boolean) => {
    setIsLocked(locked);
    if (!locked) {
      lastUnlockTime.current = Date.now();
      // Only trigger auto-pause if we are currently in an active game session
      if (!isPaused && !isScanning) {
        onPause();
      }
    }
  };

  useFrame((state, delta) => {
    const isMoving = moveState.current.forward || moveState.current.backward || moveState.current.left || moveState.current.right;
    moveState.current.isMoving = isMoving;

    // Zoom logic
    if (state.camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isScanning ? 40 : 70;
      state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, delta * 5);
      state.camera.updateProjectionMatrix();
    }

    if (!isLocked || isPaused) return;

    // Remove previous frame's synthetic tilt before controls/mouse update
    state.camera.rotation.x -= tiltRef.current.x;
    state.camera.rotation.z -= tiltRef.current.z;

    let velocity = 8;
    
    // Quicksand slowdown logic for player
    if (levelId === 4) { // Jungle
        const quicksandZones = [
            { pos: [15, 0, 15], size: [8, 8] },
            { pos: [-20, 0, -10], size: [10, 6] },
            { pos: [5, 0, -25], size: [6, 12] },
        ];
        quicksandZones.forEach(zone => {
            if (Math.abs(playerPos.current.x - zone.pos[0]) < zone.size[0]/2 && 
                Math.abs(playerPos.current.z - zone.pos[1]) < zone.size[1]/2) {
                velocity = 3;
            }
        });
    }

    const direction = new THREE.Vector3();
    const frontVector = new THREE.Vector3(0, 0, Number(moveState.current.backward) - Number(moveState.current.forward));
    const sideVector = new THREE.Vector3(Number(moveState.current.left) - Number(moveState.current.right), 0, 0);

    // Calculate mouse/view rotation
    const camEuler = new THREE.Euler().setFromQuaternion(state.camera.quaternion, 'YXZ');
    const walkRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, camEuler.y, 0));
    
    direction.subVectors(frontVector, sideVector).normalize().multiplyScalar(velocity * delta).applyQuaternion(walkRotation);
    
    // Slide movement: Check X then Z
    const nextX = playerPos.current.x + direction.x;
    const nextZ = playerPos.current.z + direction.z;

    const collisionX = checkCollision(new THREE.Vector3(nextX, playerPos.current.y, playerPos.current.z));
    if (!collisionX) {
        playerPos.current.x = nextX;
    }

    const collisionZ = checkCollision(new THREE.Vector3(playerPos.current.x, playerPos.current.y, nextZ));
    if (!collisionZ) {
        playerPos.current.z = nextZ;
    }

    // Boundary check
    playerPos.current.x = THREE.MathUtils.clamp(playerPos.current.x, -50, 50);
    playerPos.current.z = THREE.MathUtils.clamp(playerPos.current.z, -50, 50);

    // Camera follow logic (Third Person)
    const idealOffset = new THREE.Vector3(0, 2.5, 5).applyQuaternion(walkRotation);
    const targetCamPos = playerPos.current.clone().add(idealOffset);
    state.camera.position.lerp(targetCamPos, 0.1);
    
    // Camera Tilt Logic
    // Forward (Negative Z direction vector) -> Tilt Up (Negative X rotation)
    // Backward (Positive Z direction vector) -> Tilt Down (Positive X rotation)
    const targetTiltX = (moveState.current.forward ? -0.04 : 0) + (moveState.current.backward ? 0.04 : 0);
    // Left (Negative X direction vector) -> Lean Left (Positive Z rotation)
    // Right (Positive X direction vector) -> Lean Right (Negative Z rotation)
    const targetTiltZ = (moveState.current.left ? 0.05 : 0) + (moveState.current.right ? -0.05 : 0);

    tiltRef.current.x = THREE.MathUtils.lerp(tiltRef.current.x, targetTiltX, delta * 6);
    tiltRef.current.z = THREE.MathUtils.lerp(tiltRef.current.z, targetTiltZ, delta * 6);

    // Re-apply synthetic tilt
    state.camera.rotation.x += tiltRef.current.x;
    state.camera.rotation.z += tiltRef.current.z;
    
    // Look ahead slightly
    const lookTarget = playerPos.current.clone().add(new THREE.Vector3(0, 1.5, 0));
    // We let PointerLockControls handle the orientation, but we sync avatar rotation
    setAvatarRotation(new THREE.Euler(0, camEuler.y, 0));

    onPositionUpdate(playerPos.current.clone());

    // Footstep effects logic
    if (isMoving && state.clock.elapsedTime - moveState.current.lastStepTime > 0.4) {
      soundManager.playFootstep();
      moveState.current.lastStepTime = state.clock.elapsedTime;
      
      const newStep = {
        id: `step-${Date.now()}`,
        pos: [playerPos.current.x, 0.05, playerPos.current.z] as [number, number, number],
        rot: avatarRotation.clone()
      };
      setFootsteps(prev => [...prev.slice(-10), newStep]); // Keep last 10 footsteps
    }
  });

  const [isFiring, setIsFiring] = useState(false);

  // Firing logic
  useEffect(() => {
    const handleFire = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && isScanning && isLocked && !isPaused) {
        setIsFiring(true);
        soundManager.playFire();
        setTimeout(() => setIsFiring(false), 100);

        const raycaster = new THREE.Raycaster();
        const camera = controlsRef.current?.getObject();
        if (!camera) return;

        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

        // Get intersections with obstacles to check for blockage
        const obstacleIntersections = raycaster.intersectObjects(obstaclesRef.current);
        const closestObstacleDist = obstacleIntersections.length > 0 ? obstacleIntersections[0].distance : Infinity;

        hiders.forEach((hider, idx) => {
            if (hider.isFound) return;
            const hMesh = hiderMeshesRef.current[hider.id];
            if (!hMesh) return;
            const hiderPos = hMesh.position;

            const distToPlayer = playerPos.current.distanceTo(hiderPos);
            
            // Cannot hit if an obstacle is between player and hider
            if (distToPlayer > closestObstacleDist) return;

            const distFromRay = raycaster.ray.distanceToPoint(hiderPos);
            
            // Check if within capture distance of the ray
            let captureRadius = 1.6;
            let rangeRequirement = 30;

            if (hider.type === 'SHADOW') {
              captureRadius = 0.8; // Harder to hit
              rangeRequirement = 12; // Must be close
            }

            if (distFromRay < captureRadius && distToPlayer < rangeRequirement) {
                onCapture(idx);
            }
        });
      }
    };

    window.addEventListener('keydown', handleFire);
    return () => window.removeEventListener('keydown', handleFire);
  }, [isScanning, isLocked, hiders, onCapture, isPaused]);

  const handleManualLock = () => {
    if (isPaused) return;
    const now = Date.now();
    if (now - lastUnlockTime.current < 1300) {
      console.warn('Retrying lock too soon (cooldown active)...');
      return;
    }
    try {
      const controls = controlsRef.current;
      if (controls && !controls.isLocked) {
        controls.lock();
      }
    } catch (e) {
      console.warn('Pointer lock failed:', e);
    }
  };

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 5, 15]} />
      <PointerLockControls 
        ref={controlsRef} 
        onLock={() => handlePointerLockChange(true)}
        onUnlock={() => handlePointerLockChange(false)}
      />

      <PlayerAvatar 
        position={[playerPos.current.x, 0, playerPos.current.z]} 
        rotation={avatarRotation} 
        isMoving={moveState.current.isMoving && isLocked}
        isFiring={isFiring}
      />

      <group position={[playerPos.current.x, 0, playerPos.current.z]}>
        <PlayerGlow active={nightVisionActive || false} />
      </group>

      {footsteps.map(step => (
        <FootstepEffect 
          key={step.id} 
          position={step.pos} 
          levelId={levelId} 
          rotation={step.rot}
        />
      ))}

      {isNight && isLocked && (
        <group position={[playerPos.current.x, 1.5, playerPos.current.z]}>
          <spotLight
            position={[0, 0, 0]}
            angle={0.4}
            penumbra={0.5}
            intensity={2}
            distance={20}
            target-position={[
                playerPos.current.x + Math.sin(avatarRotation.y) * 10,
                0,
                playerPos.current.z + Math.cos(avatarRotation.y) * 10
            ]}
            castShadow
          />
        </group>
      )}
      
      {isFiring && (
        <Html center pointerEvents="none">
          <div className="w-screen h-screen bg-white/20 animate-pulse pointer-events-none" />
        </Html>
      )}

      {isLocked && isScanning && (
        <Html center pointerEvents="none">
          <div className="w-4 h-4 border-2 border-[#00FF41] opacity-60">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-[#00FF41]" />
          </div>
        </Html>
      )}

      {!isLocked && (
        <Html center>
          <div 
            className="flex flex-col items-center justify-center bg-[#1A1A1E] border-4 border-[#00FF41] p-10 shadow-[10px_10px_0_0_#000] cursor-pointer group pointer-events-auto min-w-[280px]"
            onClick={handleManualLock}
          >
            <div className="w-16 h-16 bg-[#00FF41] border-4 border-black mb-6 flex items-center justify-center shadow-[4px_4px_0_0_#000] group-hover:scale-110 transition-transform">
              <MousePointer2 size={32} className="text-black" />
            </div>
            <h3 className="text-white font-black italic text-3xl uppercase tracking-tighter text-center leading-none">ENGAGE<br/>MOVEMENT</h3>
            <p className="text-[#888] font-bold text-[10px] mt-4 uppercase tracking-[0.2em]">Click to begin infiltration</p>
          </div>
        </Html>
      )}
    </>
  );
};
