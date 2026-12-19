import {
  ET,
  FIRST_BOSS_HP,
  MAPS,
  MODES,
  ST,
  posAt,
  rushEase,
  saveStats,
  shared,
} from "../game";

export function mk(type: string, d: number) {
  if (type !== "dummy") {
    ST.seen = ST.seen || {};
    if (!ST.seen[type]) {
      ST.seen[type] = 1;
      saveStats();
    }
  }
  const first = type === "boss" && shared.G.wave <= 10;
  const T = ET[type],
    hp = type === "dummy" ? T.hp : T.hp * shared.G.hpMul * (first ? FIRST_BOSS_HP : 1) * rushEase() * (MAPS[shared.mapKey].hp || 1) * MODES[shared.modeKey].hp * (shared.G.mb ? shared.G.mb.hp || 1 : 1) * (shared.modeKey === "bossrush" && ST.asc && T.boss ? 2.2 : 1);
  const [x, y] = posAt(d);
  return {
    id: shared.G.nid++,
    big: shared.modeKey === "bossrush" && ST.asc && T.boss ? 1.4 : 0, // ascended Boss Rush: giant bosses
    type,
    hp,
    max: hp,
    d,
    x,
    y,
    slowT: 0,
    slowF: 1,
    flash: 0,
    dx: 1,
  };
}
