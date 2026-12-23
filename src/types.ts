// The shapes of the things in the game.

export type Ctx = CanvasRenderingContext2D;
export type Point = [number, number];

/** An entry in the gadget table (TT). */
export interface Gadget {
  name: string;
  cost: number;
  range: number;
  rate: number;
  dmg: number;
  desc: string;
  up: string[];
  splash?: number;
  orb?: string;
  base?: string;
  mix?: string[];
  mats?: Materials;
  income?: number;
  every?: number;
}

/** A gadget's numbers right now, after upgrades and boosts. Many only exist on some gadgets. */
export interface Stats extends Omit<Gadget, "desc" | "up"> {
  width?: number;
  roll?: number;
  twisters?: number;
  waves?: number;
  rippleDepth?: number;
  ray?: number;
  slices?: number;
  desc?: string;
  up?: string[];
  [stat: string]: any;
}

/** An entry in the gummy table (ET). */
export interface Gummy {
  hp: number;
  spd: number;
  r: number;
  col: string;
  bounty: number;
  leak: number;
  split?: string;
  n?: number;
  boss?: string;
  armor?: number;
  noslow?: number;
  insane?: number;
  bandit?: number;
  thief?: number;
  every?: number;
  shield?: number;
  jump?: number;
  regen?: number;
  dummy?: number;
  [extra: string]: any;
}

export interface MapDef {
  name: string;
  path: Point[];
  tiles: string[];
  road: string[];
  level?: string;
  coins?: number;
  speed?: number;
  hp?: number;
  range?: number;
  looks?: string;
  unlock?: { text: string; ok: () => unknown };
  [extra: string]: any;
}

export interface ModeDef {
  name: string;
  about: string;
  coins: number;
  cookies: number;
  hp: number;
  speed: number;
}

export type Materials = Record<string, number>;

/** A gadget placed on the board. Only the first block is always there; the rest are timers some gadgets use. */
export interface Tower {
  windup?: number; // Bread Volcano: time left shaking before it pops
  bread?: { k: "loaf" | "slice" | "roll"; x0: number; y0: number; x1: number; y1: number; d: number; age: number; next?: number; life?: number }[];
  globes?: { x: number; y: number; left: number }[]; // Mega Snow Globe traps
  icicles?: { x0: number; y0: number; x1: number; y1: number; age: number; gen: number }[]; // and its flying ice shards
  echoes?: { x: number; y: number; r: number; gen: number }[]; // Mega-Wave Robot little ripples
  rings?: number[]; // Mega-Wave Robot: size of each energy ring
  nados?: { d: number; left: number; tick: number }[]; // Salt and Pepper Wizard tornadoes
  id: number;
  type: string;
  x: number;
  y: number;
  lvl: number;
  cd: number;
  ang: number;
  flash: number;
  spent: number;
  owner: number;
  path?: string;
  fused?: boolean;
  parts?: string[];
  partPaths?: string[];
  sub?: Tower[] | null;
  target?: string;
  temp?: number;
  stolen?: number;
  hose?: { x: number; y: number }[];
  dragon?: { d: number; mul: number; seen: Set<Enemy> } | null;
  slots?: { time: number; win: boolean; mul: number; reels: string[]; [k: string]: any } | null;
  flood?: { time: number; [k: string]: any } | null;
  sm?: { cd: number; flash: number; [k: string]: any };
  lock?: number | null;
  [timer: string]: any;
}

/** A gummy on the track. */
export interface Enemy {
  id: number;
  type: string;
  d: number;
  x: number;
  y: number;
  hp: number;
  max: number;
  dead?: boolean;
  [effect: string]: any;
}

/** A short-lived picture: a number that floats up, a flash, a ring. */
export interface Fx {
  k?: string;
  life: number;
  max?: number;
  x?: any;
  y?: any;
  r?: any;
  s?: any;
  c?: any;
  [extra: string]: any;
}

/** Something flying: a peppercorn, a piece of toast, a puddle, an orb. */
export interface Thing {
  x?: any;
  y?: any;
  life?: any;
  [extra: string]: any;
}

export interface Mods {
  dmg: number;
  speed: number;
  range: number;
  coins: number;
  walk: number;
  boom: number;
  hp: number;
  leak: number;
  thieves: number;
  bandits: number;
  twin: number;
  [extra: string]: number;
}

/** Everything about the game being played. */
export interface GameState {
  coins: number;
  lives: number;
  wave: number;
  running: boolean;
  queue: any[];
  spawnT: number;
  en: Enemy[];
  add: Enemy[];
  tw: Tower[];
  pr: Thing[];
  fx: Fx[];
  lava: Thing[];
  orbs: Thing[];
  waste: Thing[];
  wheat: Thing[];
  pud: Thing[];
  ice: Thing[];
  hail: Thing[];
  bergs: Thing[];
  trk: Thing[];
  sel: Tower | null;
  place: string | null;
  speed: number;
  auto: boolean;
  over: boolean;
  won: boolean;
  t: number;
  shake: number;
  nid: number;
  autoT: number;
  hpMul: number;
  pcd: Record<string, number>;
  petcd: Record<string, number>;
  paused: boolean;
  mods: number[];
  bads: number[];
  mb: Mods;
  /** co-op: each player's coins, and whose turn it is */
  pc?: number[];
  turn?: number;
  [extra: string]: any;
}

/** Progress that is remembered on this device. */
export interface Records {
  kills: number;
  bossKills: number;
  odysseys: number;
  bank: number;
  played: Record<string, number>;
  announced: Record<string, number>;
  done: Record<string, number>;
  skills: Record<string, number>;
  mats: Materials;
  forge: Record<string, number>;
  [extra: string]: any;
}

export interface Net {
  role: "host" | "guest" | null;
  ch: RTCDataChannel | null;
  pc: RTCPeerConnection | null;
  es: EventSource | null;
  acc: number;
  last: number;
  ready?: boolean;
}

/** One step on an upgrade path: fn changes the gadget's numbers, desc is what the menu says. */
export interface UpgradeStep {
  name: string;
  desc: (...args: any[]) => string;
  fn: (s: Stats, ...args: any[]) => unknown;
  cost?: number;
}

/** A tap or click on one of the menus. */
export type TapEvent = Event & { target: any };

/** One straight piece of the track the gummies walk along. */
export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  l: number;
  s: number;
}
