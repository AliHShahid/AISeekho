export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type HiderType = 'NORMAL' | 'SHADOW' | 'SPLITTER' | 'SUB_SPLITTER';

export interface HiderData {
  id: string;
  type: HiderType;
  position: [number, number, number];
  rotation?: [number, number, number];
  isMoving?: boolean;
  isFound: boolean;
  speedMultiplier: number;
}

export type WeatherType = 'CLEAR' | 'CLOUDY' | 'RAIN' | 'SANDSTORM';

export interface LevelConfig {
  id: LevelId;
  name: string;
  description: string;
  theme: {
    ground: string;
    sky: string;
    fog: string;
    weather?: WeatherType;
    sunPosition?: [number, number, number];
  };
  hiderCount: number;
  isNight?: boolean;
}

export type GameStatus = 'LOADING' | 'MENU' | 'START' | 'PLAYING' | 'PAUSED' | 'WON' | 'LOST';

export interface GameState {
  levelId: LevelId;
  status: GameStatus;
  hidersFound: number;
  timeLeft: number;
  nightVisionActive: boolean;
  nightVisionEnergy: number;
  score: number;
  unlockedLevels: LevelId[];
}
