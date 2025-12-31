export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
}

export interface Point {
  x: number;
  y: number;
}

export interface Ghost {
  y: number;
  velocity: number;
  rotation: number;
  frame: number;
}

export enum ObstacleType {
  VINE = 'VINE',
  RUIN = 'RUIN',
}

export interface Obstacle {
  x: number;
  gapTop: number;
  gapHeight: number;
  width: number;
  type: ObstacleType;
  passed: boolean;
}

export interface Coin {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  frame: number;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0.0 to 1.0
  color: string;
  size: number;
}

export interface GameSettings {
  difficulty: 'NORMAL' | 'NIGHTMARE';
}
