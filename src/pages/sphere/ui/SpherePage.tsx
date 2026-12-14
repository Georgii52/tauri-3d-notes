import { useStore } from "jotai";
import { useEffect, useRef } from "react";

import { mountSphereScene } from "../lib/scene";
import { SphereSettings } from "./SphereSettings";

export function SpherePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const store = useStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountSphereScene(canvas, store);
  }, [store]);

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_260px] grid-rows-[minmax(0,1fr)]">
      <div className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_40%,var(--card),var(--background)_70%)]">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 size-full touch-none outline-none"
          aria-label="3D-сфера, вращается мышью"
        />
        <p className="pointer-events-none absolute inset-x-0 bottom-3.5 text-center text-xs text-muted-foreground">
          Тяните мышью, чтобы вращать · колесо — масштаб
        </p>
      </div>
      <SphereSettings />
    </div>
  );
}
