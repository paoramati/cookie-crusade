// Game state that more than one module changes. An imported variable is read-only,
// so these live on one object instead.
export const shared: {
  AIM: any;
  G: any;
  OBST: any;
  PATH: any;
  PLEN: any;
  TS: any;
  aim: any;
  best: any;
  coopOn: any;
  drag: any;
  lastKey: any;
  mapKey: any;
  modeKey: any;
  mute: any;
  noClickUntil: any;
  pc: any;
  ptr: any;
} = {} as any;
