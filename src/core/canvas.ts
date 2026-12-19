import {
  shared,
} from "../game";

export const W = 960,
  H = 600,
  S = 2,
  MAXL = 3;
// The page is fixed markup, so an element asked for by id is taken to be there.
export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
// True on touch-first devices (phones, tablets). Used for touch-only extras.
export const COARSE = () => matchMedia("(hover: none) and (pointer: coarse)").matches;
export const buzz = (pattern: number | number[]) => {
  try {
    if (COARSE() && navigator.vibrate) navigator.vibrate(pattern);
  } catch (err) {}
};
shared.TS = 1;
 // on small touch screens, text and health bars are drawn bigger
export const cv = $<HTMLCanvasElement>("cv"),
  cx = cv.getContext("2d")!;
cv.width = W * S;
cv.height = H * S;
