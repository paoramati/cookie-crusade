import type { Ctx, GameState, Point } from "./types";

// Game state that more than one module changes. An imported variable is read-only,
// so these live on one object instead.
export const shared: {
  AIM: string;
  G: GameState;
  OBST: { x: number; y: number; r: number; [k: string]: any }[];
  PATH: Point[];
  PLEN: number;
  TS: number;
  aim: { [k: string]: any } | null;
  best: number;
  coopOn: boolean;
  drag: { [k: string]: any } | null;
  lastKey: string;
  mapKey: string;
  modeKey: string;
  mute: boolean;
  noClickUntil: number;
  pc: Ctx;
  ptr: { x: number; y: number } | null;
} = {} as any;
