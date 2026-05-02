import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { HiderData } from '../types';

interface MiniMapProps {
  hiders: HiderData[];
  playerPos: THREE.Vector3 | null;
  boundary: number;
  hiderMeshesRef?: React.MutableRefObject<Record<string, THREE.Group>>;
}

export const MiniMap: React.FC<MiniMapProps> = ({ hiders, playerPos, boundary, hiderMeshesRef }) => {
  const mapSize = 160; 
  const scale = mapSize / (boundary * 2);
  const dotRefs = useRef<Record<string, HTMLDivElement>>({});
  const playerDotRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);

  const getMapPos = (x: number, z: number) => ({
    x: (x + boundary) * scale,
    y: (z + boundary) * scale,
  });

  const update = () => {
    // Update player dot
    if (playerPos && playerDotRef.current) {
        const pPos = getMapPos(playerPos.x, playerPos.z);
        // Subtle offset to center better
        const styleX = (pPos.x - mapSize/2) * 0.85 + mapSize/2;
        const styleY = (pPos.y - mapSize/2) * 0.85 + mapSize/2;
        playerDotRef.current.style.transform = `translate(${styleX}px, ${styleY}px) translate(-50%, -50%)`;
    }

    // Update hider dots from meshes
    if (hiderMeshesRef?.current) {
      hiders.forEach(hider => {
        const dot = dotRefs.current[hider.id];
        const mesh = hiderMeshesRef.current[hider.id];
        if (dot && mesh && !hider.isFound) {
          const mPos = getMapPos(mesh.position.x, mesh.position.z);
          dot.style.transform = `translate(${mPos.x}px, ${mPos.y}px) translate(-50%, -50%) rotate(45deg)`;
        }
      });
    }

    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [playerPos, hiders, hiderMeshesRef]); // Re-bind if these change

  return (
    <div className="relative bg-black/80 border border-white/20 w-[180px] h-[180px] overflow-hidden group pointer-events-none backdrop-blur-sm shadow-[0_0_20px_rgba(0,0,0,0.5)]">
      {/* HUD Accents */}
      <div className="absolute top-0 left-0 w-4 h-1 bg-[#00FF41]/40" />
      <div className="absolute top-0 left-0 w-1 h-4 bg-[#00FF41]/40" />
      <div className="absolute bottom-0 right-0 w-4 h-1 bg-[#00FF41]/40" />
      <div className="absolute bottom-0 right-0 w-1 h-4 bg-[#00FF41]/40" />

      {/* Grid Lines */}
      <div className="absolute inset-0 opacity-10" 
           style={{ 
             backgroundImage: 'linear-gradient(#00FF41 1px, transparent 1px), linear-gradient(90deg, #00FF41 1px, transparent 1px)',
             backgroundSize: '20px 20px'
           }} 
      />
      
      {/* Radar Sweep Animation */}
      <div className="absolute inset-0 pointer-events-none origin-center animate-[spin_4s_linear_infinite] opacity-30">
        <div className="absolute inset-0 bg-[conic-gradient(from_0deg,#00FF41_0deg,transparent_45deg,transparent)]" />
      </div>

      {/* Compass Markers */}
      <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-mono text-[#00FF41]/60 font-black">N</div>
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] font-mono text-[#00FF41]/60 font-black">S</div>
      <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[8px] font-mono text-[#00FF41]/60 font-black text-center">W</div>
      <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] font-mono text-[#00FF41]/60 font-black text-center">E</div>

      {/* Boundary Edge */}
      <div className="absolute inset-4 border border-[#00FF41]/10 rounded-full" />
      <div className="absolute inset-[32px] border border-[#00FF41]/5 rounded-full" />

      {/* Coordinates Display */}
      {playerPos && (
        <div className="absolute bottom-2 left-2 text-[7px] font-mono text-[#00FF41]/80 flex flex-col leading-none bg-black/40 px-1 py-0.5">
          <span>POS_X: {playerPos.x.toFixed(1)}</span>
          <span>POS_Z: {playerPos.z.toFixed(1)}</span>
        </div>
      )}

      {/* Sector Name */}
      <div className="absolute top-2 right-2 text-[6px] font-mono text-white/40 uppercase tracking-widest text-right">
        Tactical_Map<br/>Ver_2.1
      </div>

      {/* Hider Pings */}
      <div className="absolute inset-0" style={{ transform: `scale(0.85)` }}>
        {hiders.map((hider) => {
          if (hider.isFound) return null;
          const pos = getMapPos(hider.position[0], hider.position[2]);
          
          let color = '#FF4141'; 
          if (hider.type === 'SHADOW') color = '#00FF41';
          if (hider.type === 'SPLITTER' || hider.type === 'SUB_SPLITTER') color = '#FFD700';

          return (
            <div
              key={`map-ping-${hider.id}`}
              ref={el => { if(el) dotRefs.current[hider.id] = el; }}
              className="absolute w-1.5 h-1.5 shadow-[0_0_8px_rgba(255,255,255,0.4)]"
              style={{
                left: `0px`,
                top: `0px`,
                backgroundColor: color,
                transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%) rotate(45deg)`,
              }}
            >
               <div className="absolute inset-[-4px] border-2 border-current opacity-30 animate-pulse" style={{ color }} />
            </div>
          );
        })}
      </div>

      {/* Player Icon */}
      {playerPos && (
        <div
          ref={playerDotRef}
          className="absolute z-10"
          style={{
            left: `0px`,
            top: `0px`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="w-2.5 h-2.5 bg-white border-2 border-black shadow-[0_0_15px_#fff] rotate-45 flex items-center justify-center">
             <div className="w-1 h-1 bg-black rounded-full" />
          </div>
        </div>
      )}
    </div>
  );
};
