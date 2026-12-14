import { useAtom, useStore } from "jotai";
import { useEffect, useRef } from "react";

import { sphereAutoRotateAtom, sphereColorAtom, sphereSizeAtom } from "../state/atoms";
import { mountSphereScene } from "./sphereScene";

export function SpherePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const store = useStore();

  // Сцена создаётся один раз на монтирование страницы и полностью освобождается
  // при уходе с неё. Зависимость только от стора — настройки сюда не входят.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountSphereScene(canvas, store);
  }, [store]);

  return (
    <div className="sphere">
      <div className="sphere__stage">
        <canvas ref={canvasRef} className="sphere__canvas" aria-label="3D-сфера, вращается мышью" />
        <p className="sphere__hint">Тяните мышью, чтобы вращать · колесо — масштаб</p>
      </div>
      <SphereSettings />
    </div>
  );
}

function SphereSettings() {
  const [color, setColor] = useAtom(sphereColorAtom);
  const [size, setSize] = useAtom(sphereSizeAtom);
  const [autoRotate, setAutoRotate] = useAtom(sphereAutoRotateAtom);

  return (
    <aside className="panel" aria-label="Настройки сферы">
      <h2 className="panel__title">Настройки</h2>

      <label className="field">
        <span className="field__label">Цвет</span>
        <span className="color-field">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          <code>{color}</code>
        </span>
      </label>

      <label className="field">
        <span className="field__label">
          Размер <output>{size.toFixed(1)}</output>
        </span>
        <input
          type="range"
          min={0.5}
          max={3}
          step={0.1}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        />
      </label>

      <label className="switch">
        <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
        <span className="switch__track" aria-hidden />
        Автовращение
      </label>
    </aside>
  );
}
