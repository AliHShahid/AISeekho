/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sky, Stars, OrbitControls, Html } from '@react-three/drei';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, Map, User, Search, RefreshCw, ChevronRight, Pause, Play, X, Lock } from 'lucide-react';
import confetti from 'canvas-confetti';
import * as THREE from 'three';
import { soundManager } from './services/soundService';

import { Player } from './components/Player';
import { Hider } from './components/VoxelModels';
import { LevelEnv } from './components/LevelEnv';
import { EnvironmentEffects } from './components/EnvironmentEffects';
import { MiniMap } from './components/MiniMap';
import { CityTraffic } from './components/CityTraffic';
import { JungleMechanics } from './components/JungleMechanics';
import { LEVELS, INITIAL_TIME, GAME_TIPS } from './constants';
import { GameState, LevelId, HiderData, HiderType } from './types';

const CameraShake = ({ intensity, onDecay }: { intensity: number, onDecay?: () => void }) => {
  const intensityRef = useRef(intensity);
  
  useEffect(() => {
    if (intensity > intensityRef.current) intensityRef.current = intensity;
  }, [intensity]);

  useFrame((state) => {
    if (intensityRef.current > 0.01) {
      const shakeRange = intensityRef.current * 0.5;
      state.camera.position.x += (Math.random() - 0.5) * shakeRange;
      state.camera.position.z += (Math.random() - 0.5) * shakeRange;
      intensityRef.current *= 0.92;
      if (intensityRef.current <= 0.01 && onDecay) {
        onDecay();
      }
    }
  });
  return null;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    levelId: 1,
    status: 'LOADING',
    hidersFound: 0,
    timeLeft: INITIAL_TIME,
    nightVisionActive: false,
    nightVisionEnergy: 100,
    score: 0,
    unlockedLevels: [1],
  });

  const [hiders, setHiders] = useState<HiderData[]>([]);
  const hiderMeshesRef = useRef<Record<string, THREE.Group>>({});
  const obstaclesRef = useRef<THREE.Mesh[]>([]);

  const registerHiderMesh = useCallback((id: string, group: THREE.Group | null) => {
    if (group) hiderMeshesRef.current[id] = group;
    else delete hiderMeshesRef.current[id];
  }, []);

  const registerObstacle = useCallback((mesh: THREE.Mesh | null) => {
    if (mesh) {
      if (!obstaclesRef.current.includes(mesh)) {
        obstaclesRef.current.push(mesh);
      }
    }
  }, []);
  const hiderPositions = useMemo(() => hiders.map(h => h.position), [hiders]);
  const foundFlags = useMemo(() => hiders.map(h => h.isFound), [hiders]);

  const [isScanning, setIsScanning] = useState(false);
  const [playerPos, setPlayerPos] = useState<THREE.Vector3 | null>(null);
  const [shakeIntensity, setShakeIntensity] = useState(0);
  const [currentTip, setCurrentTip] = useState(GAME_TIPS[0]);

  // Update tip when entering LOADING or START
  useEffect(() => {
    if (gameState.status === 'LOADING' || gameState.status === 'START') {
      setCurrentTip(GAME_TIPS[Math.floor(Math.random() * GAME_TIPS.length)]);
    }
  }, [gameState.status]);

  // Sound triggers for scanning
  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    if (isScanning) {
      soundManager.playScanStart();
    } else {
      soundManager.playScanStop();
    }
  }, [isScanning, gameState.status]);

  // Initial loading delay
  useEffect(() => {
    if (gameState.status === 'LOADING') {
      const timer = setTimeout(() => {
        setGameState(prev => ({ ...prev, status: 'MENU' }));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [gameState.status]);

  // Init level logic remains same, but add key listener for scan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.status === 'PLAYING' && e.code === 'Space') {
        setIsScanning(prev => !prev);
      }
      if (e.code === 'Escape') {
        setGameState(prev => {
          if (prev.status === 'PLAYING') return { ...prev, status: 'PAUSED' };
          if (prev.status === 'PAUSED') return { ...prev, status: 'PLAYING' };
          return prev;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.status]);

  // Energy management for Night Vision
  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;

    const energyInterval = setInterval(() => {
      setGameState(prev => {
        if (prev.nightVisionActive) {
          const nextEnergy = Math.max(0, prev.nightVisionEnergy - 4); // Consumes faster
          return {
            ...prev,
            nightVisionEnergy: nextEnergy,
            nightVisionActive: nextEnergy > 0 ? prev.nightVisionActive : false
          };
        } else {
          return {
            ...prev,
            nightVisionEnergy: Math.min(100, prev.nightVisionEnergy + 2) // Recharges slowly
          };
        }
      });
    }, 1000);

    return () => clearInterval(energyInterval);
  }, [gameState.status, gameState.nightVisionActive]);

  // Night Vision Toggle
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameState.status !== 'PLAYING') return;
      if (e.key.toLowerCase() === 'n') {
        setGameState(prev => {
          const canToggle = prev.nightVisionEnergy > 10 || prev.nightVisionActive; // Buffer for activation
          return {
            ...prev,
            nightVisionActive: canToggle ? !prev.nightVisionActive : false
          };
        });
        if (gameState.nightVisionEnergy > 10) {
           soundManager.playCapture(); // Feedback
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameState.status, gameState.nightVisionEnergy]);

  const currentLevel = useMemo(() => LEVELS.find((l) => l.id === gameState.levelId)!, [gameState.levelId]);

  // Initialize hiders for the current level
  const initLevel = useCallback((levelId: LevelId) => {
    const newHiders: HiderData[] = [];
    const spread = levelId === 2 ? 25 : 20;
    
    // Total hiders depend on level, but let's stick to 4 base hiders
    for (let i = 0; i < 4; i++) {
        const x = (Math.random() - 0.5) * spread * 2;
        const z = (Math.random() - 0.5) * spread * 2;
        
        // Randomize types: 15% Shadow, 15% Splitter, 70% Normal
        const rand = Math.random();
        let type: HiderType = 'NORMAL';
        if (rand < 0.15) type = 'SHADOW';
        else if (rand < 0.30) type = 'SPLITTER';

        newHiders.push({
          id: `hider-${Date.now()}-${Math.floor(Math.random() * 1000000)}-${i}`,
          type,
          position: [x, 0, z],
          isFound: false,
          speedMultiplier: type === 'SHADOW' ? 1.2 : 1.0
        });
    }

    setHiders(newHiders);
    setGameState(prev => ({ 
        ...prev, 
        levelId, 
        status: 'PLAYING', 
        hidersFound: 0, 
        timeLeft: INITIAL_TIME,
        score: levelId === 1 ? 0 : prev.score,
        nightVisionEnergy: 100
    }));
    soundManager.playTransition();
  }, []);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameState.status === 'PLAYING' && gameState.timeLeft > 0) {
      interval = setInterval(() => {
        setGameState(prev => {
          if (prev.timeLeft <= 1) {
            return { ...prev, timeLeft: 0, status: 'LOST' };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState.status, gameState.timeLeft]);

  const handleHiderFound = useCallback((index: number) => {
    setHiders(prev => {
      const hider = prev[index];
      if (!hider || hider.isFound) return prev;
      
      soundManager.playCapture();

      // Calculation for points
      let points = 0;
      switch (hider.type) {
        case 'SHADOW': points = 250; break;
        case 'SPLITTER': points = 150; break;
        case 'SUB_SPLITTER': points = 75; break;
        default: points = 100;
      }

      setGameState(state => ({ 
        ...state, 
        hidersFound: state.hidersFound + 1,
        score: state.score + points
      }));

      const next = [...prev];
      next[index] = { ...hider, isFound: true };

      if (hider.type === 'SPLITTER') {
        soundManager.playSplit();
        const pos = hider.position;
        const sub1: HiderData = {
          id: `${hider.id}-sub1-${Date.now()}-${Math.random()}`,
          type: 'SUB_SPLITTER',
          position: [pos[0] + 1.5, 0, pos[2] + 1.5],
          isFound: false,
          speedMultiplier: 1.6
        };
        const sub2: HiderData = {
          id: `${hider.id}-sub2-${Date.now()}-${Math.random()}`,
          type: 'SUB_SPLITTER',
          position: [pos[0] - 1.5, 0, pos[2] - 1.5],
          isFound: false,
          speedMultiplier: 1.6
        };
        return [...next, sub1, sub2];
      }

      setGameState(state => ({ ...state, hidersFound: state.hidersFound + 1 }));
      return next;
    });
  }, []);

  // Winning check
  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    
    // Win if all hiders currently in the scene are marked found
    const activeHiders = hiders.filter(h => !h.isFound);
    if (hiders.length > 0 && activeHiders.length === 0) {
      const timeBonus = gameState.timeLeft * 10;
      setGameState(prev => {
        const nextLevelId = (prev.levelId < 7 ? prev.levelId + 1 : prev.levelId) as LevelId;
        const newUnlockedLevels = prev.unlockedLevels.includes(nextLevelId) 
          ? prev.unlockedLevels 
          : [...prev.unlockedLevels, nextLevelId];
          
        return { 
          ...prev, 
          status: 'WON',
          score: prev.score + timeBonus,
          unlockedLevels: newUnlockedLevels
        };
      });
      soundManager.playLevelWin();
      confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
      });
    }
  }, [hiders, gameState.status]);

  const handleNextLevel = () => {
    if (gameState.levelId < 7) {
      initLevel((gameState.levelId + 1) as LevelId);
    } else {
        setGameState(prev => ({ ...prev, status: 'MENU', levelId: 1 }));
    }
  };

  const handleRestart = () => {
    initLevel(gameState.levelId);
  };

  return (
    <div className="w-full h-screen bg-[#1A1A1E] flex flex-col overflow-hidden font-sans">
      <AnimatePresence mode="wait">
        {gameState.status === 'LOADING' ? (
          <motion.div 
            key="loading-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#1A1A1E] flex flex-col items-center justify-center p-4 md:p-6"
          >
             {/* Logo */}
             <div className="relative w-16 h-16 bg-[#FFD700] border-4 border-black shadow-[6px_6px_0_0_#000] flex items-center justify-center mb-6">
                <div className="w-6 h-6 bg-black"></div>
             </div>

             {/* Title */}
             <div className="flex flex-col items-center mb-4">
               <h2 className="text-6xl font-black italic tracking-tighter text-white uppercase leading-none">VOXEL HUNTER</h2>
             </div>

             {/* Loader Dots */}
             <div className="flex gap-3 mb-6">
                <motion.div 
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 1.5, times: [0, 0.5, 1] }}
                  className="w-4 h-4 bg-[#00FF41]" 
                />
                <motion.div 
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.2, times: [0, 0.5, 1] }}
                  className="w-4 h-4 bg-[#00FF41]" 
                />
                <motion.div 
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.4, times: [0, 0.5, 1] }}
                  className="w-4 h-4 bg-[#00FF41]" 
                />
             </div>

             {/* Status Text */}
             <p className="text-[10px] font-bold text-[#888] tracking-[0.4em] uppercase mb-8">Loading...</p>

             {/* Tactical Briefing Box */}
             <div className="w-full max-w-lg bg-white/5 border-l-4 border-[#00FF41] p-5 shadow-2xl">
                <p className="text-[8px] font-black text-[#888] uppercase tracking-[0.2em] mb-2">Tactical Briefing</p>
                <p className="text-lg font-bold text-white/90 italic uppercase leading-tight tracking-tight">
                  "{currentTip}"
                </p>
             </div>
          </motion.div>
        ) : (
          <motion.div 
            key="main-app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col overflow-hidden"
          >
            {/* Night Vision Overlays */}
            <AnimatePresence>
              {gameState.nightVisionActive && (
                <React.Fragment key="nv-overlays">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.15 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-[#00ff41] mix-blend-color pointer-events-none z-[40]"
                  />
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.2 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-transparent pointer-events-none z-[41] overflow-hidden"
                    style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.1) 0px, rgba(0,0,0,0.1) 1px, transparent 1px, transparent 2px)', backgroundSize: '100% 3px' }}
                  />
                </React.Fragment>
              )}
            </AnimatePresence>
            
            {/* Global Hud Elements */}
            <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden opacity-[0.03]">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
            </div>

            {/* Header */}
            <header className="h-14 bg-[#111114] border-b border-white/5 flex items-center justify-between px-6 z-20 relative overflow-hidden">
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#00FF41 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
              <div className="flex items-center gap-6 relative z-10">
                <div className="w-10 h-10 bg-black border border-[#00FF41] flex items-center justify-center relative overflow-hidden">
                  <div className="w-6 h-6 border border-[#00FF41]/30 rotate-45 absolute" />
                  <div className="w-2 h-2 bg-[#00FF41] animate-pulse" />
                </div>
                <div className="flex flex-col">
                  <h1 className="text-xl font-black tracking-[0.05em] italic text-white leading-none">Voxel Hunter</h1>
                </div>
              </div>
              
              { (gameState.status === 'PLAYING' || gameState.status === 'PAUSED') && (
                <div className="flex gap-12 items-center relative z-10">
                  <div className="flex flex-col items-end">
                    <span className="text-[8px] text-white/30 font-bold uppercase tracking-[0.3em] mb-1">Night Vision Energy</span>
                    <div className="w-48 h-2 bg-black border border-white/10 p-[2px] flex items-center">
                      <motion.div 
                        initial={false}
                        animate={{ width: `${gameState.nightVisionEnergy}%`, backgroundColor: gameState.nightVisionEnergy < 20 ? '#FF4141' : '#00FF41' }}
                        className="h-full"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col items-end min-w-[80px]">
                    <span className="text-[8px] text-white/30 font-bold uppercase tracking-[0.3em] mb-1">Score</span>
                    <span className="text-xl font-mono leading-none tracking-tighter text-[#FFD700]">
                      {gameState.score.toString().padStart(6, '0')}
                    </span>
                  </div>

                  <div className="flex flex-col items-end min-w-[80px]">
                    <span className="text-[8px] text-white/30 font-bold uppercase tracking-[0.3em] mb-1">Chrono_Sync</span>
                    <span className={`text-xl font-mono leading-none tracking-tighter ${gameState.timeLeft < 10 ? 'text-[#FF4141] animate-pulse' : 'text-white'}`}>
                      {Math.floor(gameState.timeLeft / 60).toString().padStart(2, '0')}:{(gameState.timeLeft % 60).toString().padStart(2, '0')}
                    </span>
                  </div>

                  <button 
                    onClick={() => setGameState(prev => ({ 
                      ...prev, 
                      status: prev.status === 'PAUSED' ? 'PLAYING' : 'PAUSED' 
                    }))}
                    className="w-10 h-10 bg-black border border-white/10 flex items-center justify-center hover:border-[#00FF41] hover:text-[#00FF41] transition-all cursor-pointer group"
                    title={gameState.status === 'PAUSED' ? "Resume" : "Pause"}
                  >
                    {gameState.status === 'PAUSED' ? (
                      <Play size={14} fill="currentColor" />
                    ) : (
                      <Pause size={14} fill="currentColor" />
                    )}
                  </button>
                </div>
              )}
            </header>

            <main className="flex-1 flex p-1 md:p-2 gap-2 relative overflow-hidden bg-black/10">
              <div className="absolute inset-0 pointer-events-none opacity-5" style={{ backgroundImage: 'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)', backgroundSize: '100px 100px' }}></div>
              
              {/* Left Sidebar: Level Progress - Hidden during menus and gameplay */}
              {(gameState.status !== 'PLAYING' && gameState.status !== 'PAUSED' && gameState.status !== 'MENU' && gameState.status !== 'START') && (
                <aside className="w-[172px] flex flex-col gap-3 z-10 shrink-0">
                  <div className="bg-[#111114] border border-white/10 p-3 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-1">
                      <div className="w-1 h-1 bg-[#00FF41]/40" />
                    </div>
                    <p className="text-[9px] text-[#00FF41] font-mono uppercase mb-2 tracking-[0.2em] opacity-60">Status: Scanning_Sector</p>
                    <h2 className="text-3xl font-black italic uppercase text-white leading-none tracking-tighter">LVL_{gameState.levelId.toString().padStart(2, '0')}</h2>
                    <p className="text-[10px] font-mono text-white/40 mt-1 uppercase tracking-tighter">{currentLevel.name}</p>
                    
                    <div className="mt-6">
                      <div className="flex justify-between text-[8px] font-mono text-white/30 uppercase mb-1">
                        <span>Sector_Infiltration</span>
                        <span>{Math.round((gameState.levelId / 5) * 100)}%</span>
                      </div>
                      <div className="h-1 w-full bg-white/5 overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${(gameState.levelId / 5) * 100}%` }}
                          className="h-full bg-[#00FF41]" 
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#111114] border border-white/10 p-1 flex-1 flex flex-col">
                    <div className="p-3 border-b border-white/5 flex justify-between items-center bg-white/5">
                      <p className="text-[9px] text-white/60 font-mono uppercase tracking-[0.3em]">Network_Nodes</p>
                      <div className="flex gap-1">
                        <div className="w-1 h-1 bg-[#00FF41]" />
                        <div className="w-1 h-1 bg-[#00FF41]/20" />
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                      <div className="space-y-1">
                        {LEVELS.map(lvl => {
                          const isUnlocked = gameState.unlockedLevels.includes(lvl.id);
                          return (
                            <div 
                              key={lvl.id} 
                              className={`group flex items-center gap-3 p-2 transition-all cursor-default ${
                                lvl.id === gameState.levelId 
                                  ? 'bg-[#00FF41] text-black' 
                                  : isUnlocked 
                                    ? 'bg-white/5 text-white/40' 
                                    : 'bg-transparent text-white/10 grayscale opacity-40'
                              }`}
                            >
                              <div className={`text-[10px] font-mono ${lvl.id === gameState.levelId ? 'text-black' : 'text-inherit'}`}>
                                {lvl.id.toString().padStart(2, '0')}
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-tighter truncate flex-1">{lvl.name}</span>
                              {lvl.id === gameState.levelId ? (
                                <div className="w-1.5 h-1.5 bg-black" />
                              ) : isUnlocked ? (
                                <div className="w-1.5 h-1.5 bg-[#00FF41]" />
                              ) : (
                                <Lock size={10} className="text-white/20" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="p-2 border-t border-white/5 text-[7px] font-mono text-white/20 uppercase tracking-widest text-center">
                      Connection_Stable // v1.04-X
                    </div>
                  </div>
                </aside>
              )}

              {/* Center: Game Viewport */}
              <section id="app-game-viewport" className="flex-1 relative bg-black border border-white/10 shadow-2xl overflow-hidden group min-h-[350px]">
                
                {/* Viewport Vignette & Data Brackets */}
                <div className="absolute inset-0 pointer-events-none z-10">
                  <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(0,0,0,0.8)]" />
                  
                  {/* Digital Brackets */}
                  <div className="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-[#00FF41]/20" />
                  <div className="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-[#00FF41]/20" />
                  <div className="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-[#00FF41]/20" />
                  <div className="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-[#00FF41]/20" />
                  
                  {/* Top Center Data Line */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-4">
                    <div className="h-[1px] w-12 bg-[#00FF41]/20" />
                    <span className="text-[8px] font-mono text-[#00FF41]/40 uppercase tracking-[0.4em]">Spectrogram_Active</span>
                    <div className="h-[1px] w-12 bg-[#00FF41]/20" />
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {(gameState.status === 'PLAYING' || gameState.status === 'PAUSED') ? (
                    <motion.div 
                      key="canvas"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-0"
                    >
                      <Canvas shadows onCreated={({ scene }) => { scene.userData.levelId = gameState.levelId; }}>
                        <Sky sunPosition={currentLevel.theme.sunPosition || [100, 20, 100]} />
                        {currentLevel.isNight ? (
                          <>
                            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                            <ambientLight intensity={gameState.nightVisionActive ? 0.8 : 0.05} />
                          </>
                        ) : (
                          <>
                            <ambientLight intensity={gameState.nightVisionActive ? 1.5 : 0.6} />
                            <pointLight position={[10, 10, 10]} intensity={1} castShadow />
                          </>
                        )}
                        {gameState.nightVisionActive && (
                          <pointLight position={playerPos ? [playerPos.x, 5, playerPos.z] : [0, 5, 0]} intensity={2} color="#00ff41" distance={30} />
                        )}
                        <fog attach="fog" args={[gameState.nightVisionActive ? '#001a00' : currentLevel.theme.fog, currentLevel.isNight ? 5 : 10, currentLevel.isNight ? 30 : 50]} />
                        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow name="ground">
                          <planeGeometry args={[100, 100]} />
                          <meshStandardMaterial color={currentLevel.theme.ground} />
                        </mesh>
                        <LevelEnv levelId={gameState.levelId} isScanning={isScanning} onRegister={registerObstacle} />
                        {gameState.levelId === 2 && <CityTraffic />}
                        {gameState.levelId === 4 && <JungleMechanics />}
                        <EnvironmentEffects levelId={gameState.levelId} />
                        <CameraShake intensity={shakeIntensity} onDecay={() => setShakeIntensity(0)} />
                        {/* Hiders Map */}
                        {hiders.map((hider) => (
                          !hider.isFound && (
                            <Hider 
                              key={hider.id}
                              id={hider.id}
                              position={hider.position} 
                              color="#ff5722"
                              type={hider.type}
                              playerPos={playerPos}
                              isPaused={gameState.status === 'PAUSED'}
                              onRegister={registerHiderMesh}
                              obstaclesRef={obstaclesRef}
                            />
                          )
                        ))}
                        <Player 
                          onPositionUpdate={(pos: THREE.Vector3) => setPlayerPos(pos)} 
                          isScanning={isScanning} 
                          hiders={hiders}
                          onCapture={handleHiderFound}
                          isPaused={gameState.status === 'PAUSED'}
                          levelId={gameState.levelId}
                          onPause={() => setGameState(prev => prev.status === 'PLAYING' ? { ...prev, status: 'PAUSED' } : prev)}
                          isNight={currentLevel.isNight}
                          nightVisionActive={gameState.nightVisionActive}
                          hiderMeshesRef={hiderMeshesRef}
                          obstaclesRef={obstaclesRef}
                        />
                      </Canvas>

                      <div className="absolute top-8 right-8 z-30 pointer-events-none">
                         <MiniMap hiders={hiders} playerPos={playerPos} boundary={45} hiderMeshesRef={hiderMeshesRef} />
                      </div>

                      <div className="absolute bottom-8 left-8 flex flex-col gap-4 z-30">
                        {/* Target Info Panel */}
                        <div id="target-info-panel" className="bg-black/80 border border-white/10 p-3 flex flex-col min-w-[200px]">
                          <div className="flex justify-between items-center mb-2">
                             <span className="text-[8px] font-mono text-[#00FF41]">TARGET_ACQUISITION</span>
                             <div className="w-1.5 h-1.5 bg-[#00FF41] animate-pulse" />
                          </div>
                          <div className="space-y-2">
                             <div className="flex justify-between items-center text-[10px] font-mono text-white/60">
                                <span>Found:</span>
                                <span className="text-white font-bold">{gameState.hidersFound} / {hiders.length}</span>
                             </div>
                             <div className="w-full h-1 bg-white/5">
                                <motion.div 
                                  animate={{ width: `${(gameState.hidersFound / hiders.length) * 100}%` }}
                                  className="h-full bg-[#00FF41]"
                                />
                             </div>
                          </div>
                        </div>
                      </div>

                      {isScanning && (
                        <div className="absolute inset-0 pointer-events-none z-20">
                          {/* Crosshair */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-12 h-12 border-2 border-[#00FF41] rounded-full opacity-40 animate-ping" />
                            <div className="absolute w-64 h-[1px] bg-[#00FF41]/20" />
                            <div className="absolute w-[1px] h-64 bg-[#00FF41]/20" />
                          </div>
                          
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0.3, 0.6, 0.3] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="absolute inset-0 bg-[#00FF41]/5"
                          />
                          
                          <div className="absolute top-1/2 left-12 -translate-y-1/2 flex flex-col gap-1">
                             {[...Array(6)].map((_, i) => (
                               <div key={i} className="w-4 h-1 bg-[#00FF41]/40" />
                             ))}
                          </div>

                          <div className="absolute bottom-24 right-12 text-right">
                             <p className="text-[10px] font-mono text-[#00FF41] animate-pulse">VOXEL_DENSITY_ANALYSIS_100%</p>
                             <p className="text-[8px] font-mono text-white/20">LATENCY: 12ms // BUFFER: 1024kb</p>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Screens */}
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                  <AnimatePresence mode="wait">
                    {gameState.status === 'MENU' && (
                <motion.div 
                  key="menu"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -20, opacity: 0 }}
                  className="m-auto max-w-4xl w-full bg-[#1A1A1E] border-4 border-black p-6 md:p-8 shadow-[12px_12px_0_0_#000] flex flex-col items-center pointer-events-auto"
                >
                  <h2 className="text-3xl font-black italic tracking-tighter mb-6 uppercase text-center text-white">SELECT SECTOR</h2>
                  
                  <div className="mb-4 w-full flex justify-end items-center px-4">
                    <div className="flex gap-4">
                      <span className="text-[10px] font-mono text-white/40 uppercase">Total_Score</span>
                      <span className="text-[10px] font-mono text-[#FFD700]">{gameState.score.toString().padStart(6, '0')}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-7 gap-px border border-white/10 w-full mb-6">
                    {LEVELS.map(lvl => {
                      const isUnlocked = gameState.unlockedLevels.includes(lvl.id);
                      return (
                        <button 
                          key={lvl.id}
                          disabled={!isUnlocked}
                          onClick={() => setGameState(prev => ({ ...prev, levelId: lvl.id }))}
                          className={`p-3 md:p-4 border-white/10 transition-all flex flex-col items-center gap-2 group relative overflow-hidden ${
                            gameState.levelId === lvl.id 
                            ? 'bg-[#00FF41] text-black' 
                            : isUnlocked 
                              ? 'bg-transparent hover:bg-white/5 text-white/40 cursor-pointer'
                              : 'bg-black/40 text-white/10 cursor-not-allowed grayscale'
                          }`}
                        >
                          <span className="text-[9px] font-mono opacity-50">Sector {lvl.id}</span>
                          <span className={`text-[10px] font-black uppercase text-center leading-tight tracking-wider ${
                            gameState.levelId === lvl.id ? 'text-black' : isUnlocked ? 'text-white' : 'text-white/20'
                          }`}>
                            {lvl.name}
                          </span>
                          {!isUnlocked && (
                            <Lock size={12} className="absolute top-2 right-2 text-white/20" />
                          )}
                          {gameState.levelId === lvl.id && (
                            <motion.div 
                              layoutId="active-node"
                              className="absolute inset-0 border-2 border-black/20 pointer-events-none" 
                            />
                          )}
                          <div className={`w-2 h-2 mt-2 ${
                            gameState.levelId === lvl.id ? 'bg-black' : isUnlocked ? 'bg-white/10' : 'bg-transparent'
                          }`} />
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="bg-black/50 p-4 border-2 border-white/10 w-full mb-6">
                    <p className="text-[9px] text-[#FFD700] font-bold uppercase mb-1 tracking-[0.2em]">Sector Intelligence</p>
                    <p className="text-[11px] font-bold text-white/70 uppercase leading-relaxed tracking-tighter">
                      {currentLevel.description}
                    </p>
                  </div>

                  <button 
                    disabled={!gameState.unlockedLevels.includes(gameState.levelId)}
                    onClick={() => setGameState(prev => ({ ...prev, status: 'START' }))}
                    className={`w-full max-w-sm py-3 border-4 border-black font-black uppercase italic transition-all shadow-[8px_8px_0_0_#000000] text-xs ${
                      gameState.unlockedLevels.includes(gameState.levelId)
                      ? 'bg-[#00FF41] text-black hover:translate-x-1 hover:translate-y-1 hover:shadow-none cursor-pointer'
                      : 'bg-[#00FF41]/20 text-black/40 cursor-not-allowed'
                    }`}
                  >
                    INITIALIZE SECTOR {gameState.levelId}
                  </button>
                </motion.div>
              )}

              {gameState.status === 'START' && (
                <motion.div 
                  key="start"
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 1.1, opacity: 0 }}
                  className="max-w-md w-full bg-[#1A1A1E] border-4 border-black p-5 md:p-6 shadow-[12px_12px_0_0_#000] flex flex-col items-center pointer-events-auto"
                >
                  <div className="w-12 h-12 bg-[#FFD700] border-4 border-black shadow-[4px_4px_0_0_#000] flex items-center justify-center rotate-6 mb-4">
                    <Search size={24} className="text-black" />
                  </div>
                  <h2 className="text-3xl font-black italic tracking-tighter mb-3 text-center leading-none uppercase text-white">SEARCH & SEEK</h2>
                  <p className="text-[#888] text-center mb-4 text-[10px] font-bold leading-relaxed uppercase tracking-tighter max-w-sm">
                    Infiltrate the voxel dimension. Map anomalies and capture targets using Neural Scan.
                  </p>
                  
                  {/* Pro Tip */}
                  <div className="mb-6 p-2.5 border-t border-white/5 w-full bg-black/20">
                    <div className="flex items-center gap-3">
                      <div className="w-1 h-5 bg-[#FFD700]"></div>
                      <div className="flex flex-col">
                        <span className="text-[7px] font-black uppercase tracking-[0.2em] text-[#FFD700]">Pro Tip</span>
                        <p className="text-[9px] text-white/90 italic font-medium leading-tight lowercase">
                          {currentTip}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => initLevel(gameState.levelId)}
                    className="w-full max-w-xs bg-[#00FF41] text-black py-3 border-4 border-black font-black uppercase italic hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all shadow-[6px_6px_0_0_#000000] cursor-pointer text-xs"
                  >
                    Start
                  </button>
                </motion.div>
              )}

              {gameState.status === 'PAUSED' && (
                <motion.div 
                  key="paused"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  className="max-w-sm w-full bg-[#111114]/95 backdrop-blur-md border border-white/10 p-5 shadow-2xl flex flex-col items-center pointer-events-auto"
                >
                  <div className="w-8 h-8 bg-[#00FF41] border border-black flex items-center justify-center mb-4 rotate-45">
                    <Pause size={16} className="text-black -rotate-45" />
                  </div>
                  <h2 className="text-xl font-black italic tracking-widest mb-1.5 uppercase text-center text-white">Game Paused</h2>
                  <p className="text-white/40 text-center mb-6 text-[8px] font-mono leading-relaxed uppercase tracking-widest">
                    Neural interface standby... [SYNC_RECOVERY_READY]
                  </p>
                  <div className="flex flex-col gap-2 w-full">
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, status: 'PLAYING' }))}
                      className="w-full bg-[#00FF41] text-black py-3 border border-black font-black uppercase italic tracking-widest hover:bg-white transition-all cursor-pointer text-[10px]"
                    >
                      Resume
                    </button>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, status: 'MENU' }))}
                      className="w-full bg-white/5 text-white/40 py-3 border border-white/10 font-black uppercase italic tracking-widest hover:bg-[#FF4141] hover:text-white transition-all cursor-pointer text-[10px]"
                    >
                      Exit
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState.status === 'WON' && (
                <motion.div 
                  key="won"
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="max-w-sm w-full bg-[#111114] border border-[#00FF41]/40 p-6 shadow-[0_0_50px_rgba(0,255,65,0.1)] flex flex-col items-center pointer-events-auto"
                >
                   <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #00FF41 0px, #00FF41 1px, transparent 1px, transparent 20px)' }} />
                  
                  <div className="w-12 h-12 bg-[#00FF41] border border-black flex items-center justify-center mb-4">
                    <Trophy size={24} className="text-black" />
                  </div>
                  <h2 className="text-2xl font-black italic tracking-tighter mb-1.5 uppercase text-center text-white">Level Completed</h2>
                  <p className="text-[#00FF41] text-center mb-3 text-[8px] font-mono uppercase tracking-[0.4em]">
                    {gameState.levelId === 7 ? "GLOBAL_DOMINATION_ACHIEVED" : ""}
                  </p>
                  
                  <div className="bg-black/40 border border-white/5 w-full p-2.5 mb-4 flex flex-col items-center">
                    <span className="text-[7px] text-white/40 font-mono uppercase tracking-[0.2em] mb-1">Mission Score</span>
                    <span className="text-2xl font-black text-[#00FF41] italic tracking-tighter">{gameState.score}</span>
                  </div>
                  <div className="flex flex-col gap-2 w-full relative z-10">
                    <button 
                      onClick={handleNextLevel}
                      className="w-full bg-[#00FF41] text-black py-3 border border-black font-black uppercase italic tracking-widest hover:bg-white transition-all cursor-pointer text-[10px]"
                    >
                      {gameState.levelId === 7 ? "ARCHIVE_MISSION" : "Next Level"}
                    </button>
                    <button 
                      onClick={handleRestart}
                      className="w-full bg-white/5 text-white/40 py-3 border border-white/10 font-black uppercase italic tracking-widest hover:bg-[#FFD700] hover:text-black transition-all cursor-pointer text-[10px]"
                    >
                      Replay
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState.status === 'LOST' && (
                <motion.div 
                  key="lost"
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="max-w-sm w-full bg-[#111114] border border-[#FF4141]/40 p-6 shadow-[0_0_50px_rgba(255,65,65,0.1)] flex flex-col items-center pointer-events-auto"
                >
                  <div className="w-12 h-12 bg-[#FF4141] border border-black flex items-center justify-center mb-4">
                    <X size={24} className="text-white" />
                  </div>
                  <h2 className="text-2xl font-black italic tracking-tighter mb-1.5 uppercase text-center text-white">MISSION_FAILED</h2>
                  <p className="text-[#FF4141] text-center mb-4 text-[8px] font-mono uppercase tracking-[0.4em]">
                    SIGNAL_LOST: SECTOR_INFILTRATION_CRITICALLY_FAILED
                  </p>
                  
                  <div className="bg-black/40 border border-white/5 w-full p-3 mb-4 flex flex-col items-center">
                    <span className="text-[8px] text-white/40 font-mono uppercase tracking-[0.2em] mb-1">Final Score</span>
                    <span className="text-2xl font-black text-white italic tracking-tighter">{gameState.score}</span>
                  </div>
                  <div className="flex flex-col gap-2 w-full">
                    <button 
                      onClick={handleRestart}
                      className="w-full bg-[#FF4141] text-white py-3 border border-black font-black uppercase italic tracking-widest hover:bg-white hover:text-black transition-all cursor-pointer text-[10px]"
                    >
                      Retry Level
                    </button>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, status: 'MENU' }))}
                      className="w-full bg-white/5 text-white/40 py-3 border border-white/10 font-black uppercase italic tracking-widest hover:bg-[#00FF41] hover:text-black transition-all cursor-pointer text-[10px]"
                    >
                      Exit to Menu
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Right Sidebar: Hider Stats */}
        <aside className="w-[172px] flex flex-col gap-2 z-10 shrink-0">
          <div id="control-panel" className="bg-[#111114] border border-white/10 p-2 shadow-xl text-[9px]">
            <p className="text-[8px] text-[#00FF41]/60 font-mono uppercase mb-2 tracking-[0.2em]">Control Panel</p>
            
            {/* Action Buttons */}
            <div className="mb-2 space-y-2">
              <button 
                id="btn-scan"
                onClick={() => setIsScanning(!isScanning)}
                className={`w-full py-2 font-mono font-black border transition-all cursor-pointer group relative overflow-hidden text-[9px] ${
                  isScanning 
                  ? 'bg-[#00FF41] text-black border-[#00FF41]' 
                  : 'bg-black/40 text-[#00FF41] border-[#00FF41]/40 hover:border-[#00FF41] hover:bg-black/60'
                }`}
              >
                <div className={`absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-500`} />
                <span className="relative z-10 tracking-[0.1em]">{isScanning ? 'SCAN: ACTIVE' : 'SCAN: STANDBY'}</span>
              </button>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="flex justify-between text-[9px] font-mono uppercase border-b border-white/5 pb-1">
                <span className="text-white/40">Movement</span>
                <span className="text-white/80">Arrow Keys</span>
              </div>
              <div className="flex justify-between text-[9px] font-mono uppercase border-b border-white/5 pb-1">
                <span className="text-white/40">Look</span>
                <span className="text-white/80">Mouse</span>
              </div>
              <div className="flex justify-between text-[9px] font-mono uppercase border-b border-white/5 pb-1">
                <span className="text-white/40">Scan</span>
                <span className="text-white/80">Spacebar</span>
              </div>
              <div className="flex justify-between text-[9px] font-mono uppercase border-b border-white/5 pb-1">
                <span className="text-white/40">Capture</span>
                <span className="text-white/80">Enter</span>
              </div>
              <div className="flex justify-between text-[9px] font-mono uppercase border-b border-white/5 pb-1">
                <span className="text-white/40">Night Vision</span>
                <span className="text-white/80">N</span>
              </div>
              <div className="flex justify-between text-[9px] font-mono uppercase">
                <span className="text-white/40">Pause</span>
                <span className="text-white/80">Esc</span>
              </div>
            </div>
          </div>

          {(gameState.status === 'PLAYING' || gameState.status === 'PAUSED') && (
            <div className="bg-[#111114] border border-white/10 p-4 shadow-xl">
              <p className="text-[10px] text-[#00FF41]/60 font-mono uppercase mb-3 tracking-[0.2em]">Aux Power [NV]</p>
              <div className="w-full h-8 bg-black/40 border border-white/10 p-[1px] flex relative">
                <motion.div 
                  initial={false}
                  animate={{ width: `${gameState.nightVisionEnergy}%` }}
                  className={`h-full transition-colors duration-300 ${gameState.nightVisionEnergy < 25 ? 'bg-[#FF4141]' : 'bg-[#00FF41]'}`} 
                />
                <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-white">
                  {Math.round(gameState.nightVisionEnergy)}%
                </div>
              </div>
              {gameState.nightVisionActive && (
                <p className="text-[8px] text-[#00FF41] font-mono uppercase tracking-widest mt-2 animate-pulse text-center">NV ACTIVE</p>
              )}
            </div>
          )}

          <div className="mt-auto">
            {gameState.status === 'PLAYING' && (
              <button 
                onClick={() => setGameState(prev => ({ ...prev, status: 'MENU' }))}
                className="w-full bg-[#FF4141] text-white font-black p-4 border border-[#FF4141] shadow-xl text-center italic cursor-pointer hover:bg-black hover:text-[#FF4141] transition-all uppercase text-xs tracking-widest"
              >
                EXIT MISSION
              </button>
            )}
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="h-6 bg-[#0a0a0c] border-t border-white/5 flex items-center px-6 justify-center text-[8px] font-mono text-white/20 uppercase tracking-[0.6em] shrink-0">
        <span>Voxel Hunter</span>
      </footer>
    </motion.div>
  )}
</AnimatePresence>
</div>
);
}

