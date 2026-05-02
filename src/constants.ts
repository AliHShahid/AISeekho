import { LevelConfig } from './types';

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Office Storey',
    description: 'Find 4 colleagues hiding among cubicles and desks.',
    theme: {
      ground: '#e0e0e0',
      sky: '#b0d0ff',
      fog: '#f0f0f0',
      weather: 'CLEAR',
      sunPosition: [100, 20, 100],
    },
    hiderCount: 4,
  },
  {
    id: 2,
    name: 'Metropolis',
    description: 'The city is bustling. Check behind buildings and houses.',
    theme: {
      ground: '#404040',
      sky: '#110022',
      fog: '#110022',
      weather: 'CLOUDY',
      sunPosition: [0, -1, 0],
    },
    hiderCount: 4,
    isNight: true,
  },
  {
    id: 3,
    name: 'Grand Stadium',
    description: 'A massive stadium. They could be anywhere in the stands.',
    theme: {
      ground: '#2e7d32',
      sky: '#81d4fa',
      fog: '#e1f5fe',
      weather: 'RAIN',
      sunPosition: [100, 20, 100],
    },
    hiderCount: 4,
  },
  {
    id: 4,
    name: 'Deep Jungle',
    description: 'Dense trees and vines. Visibility is low. Watch out for shifting sands!',
    theme: {
      ground: '#1b5e20',
      sky: '#4db6ac',
      fog: '#263238',
      weather: 'CLOUDY',
      sunPosition: [0, 50, 0],
    },
    hiderCount: 4,
  },
  {
    id: 5,
    name: 'Midnight Desert',
    description: 'Endless sand and cacti. A rare night anomaly has occurred.',
    theme: {
      ground: '#2c1e1e',
      sky: '#000000',
      fog: '#050505',
      weather: 'SANDSTORM',
      sunPosition: [100, 20, 100],
    },
    hiderCount: 4,
    isNight: true,
  },
  {
    id: 6,
    name: 'Space Station',
    description: 'Zero-G anomalies detected. Find hiders among the solar arrays and lab equipment.',
    theme: {
      ground: '#1a1a1a',
      sky: '#000005',
      fog: '#000000',
      weather: 'CLEAR',
      sunPosition: [0, 0, 0], // Deep space lighting
    },
    hiderCount: 5,
  },
  {
    id: 7,
    name: 'Haunted Mansion',
    description: 'Eerie shadows and portraits. Explore the grand hall and hidden passages.',
    theme: {
      ground: '#3d2b1f',
      sky: '#050510',
      fog: '#101015',
      weather: 'CLOUDY',
      sunPosition: [0, -1, 0],
    },
    hiderCount: 6,
    isNight: true,
  },
];

export const INITIAL_TIME = 60; // 60 seconds per level

export const GAME_TIPS = [
  "Press [SPACE] to toggle your Seek Scanner. It highlights hiders!",
  "Hiders will run away if you scan near them. Catch them before they hide again!",
  "Running low on time? Move quickly! Use [WASD] to navigate.",
  "Captured all hiders? The next floor unlocks automatically.",
  "Look behind office desks and city buildings; they love small corners.",
  "Your scanner is your best tool. Use it frequently to spot movement.",
  "Watch the timer! You have limited time to clear each sector.",
  "SHADOW hiders are nearly invisible from afar. Get close to reveal them!",
  "SPLITTER hiders divide when scanned. Be ready to chase multiple targets!",
  "Rare anomalies detected: Keep an eye out for darker signatures."
];
