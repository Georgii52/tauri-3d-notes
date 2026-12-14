import { atom } from "jotai";

export const sphereColorAtom = atom("#5b7cfa");
export const sphereSizeAtom = atom(1.6);
export const sphereAutoRotateAtom = atom(true);

export const keyLightIntensityAtom = atom(0.85);
export const ambientLightIntensityAtom = atom(0.55);
/** Направление основного света по горизонтали, в градусах. */
export const keyLightAngleAtom = atom(135);
