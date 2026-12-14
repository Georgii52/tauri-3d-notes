import { useAtom } from "jotai";

import { Label } from "@/shared/ui/label";
import { Slider } from "@/shared/ui/slider";
import { Switch } from "@/shared/ui/switch";

import {
  sphereAutoRotateAtom,
  sphereColorAtom,
  sphereSizeAtom,
} from "../model/settings";

export function SphereSettings() {
  const [color, setColor] = useAtom(sphereColorAtom);
  const [size, setSize] = useAtom(sphereSizeAtom);
  const [autoRotate, setAutoRotate] = useAtom(sphereAutoRotateAtom);

  return (
    <aside
      className="flex flex-col gap-6 border-l bg-muted/40 p-5"
      aria-label="Настройки сферы"
    >
      <h2 className="text-base font-semibold">Настройки</h2>

      <div className="grid gap-2.5">
        <Label htmlFor="sphere-color">Цвет</Label>
        <div className="flex items-center gap-2.5">
          <input
            id="sphere-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-8 w-11 cursor-pointer rounded-md border bg-transparent p-0.5"
          />
          <code className="text-xs text-muted-foreground">{color}</code>
        </div>
      </div>

      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="sphere-size">Размер</Label>
          <span className="text-sm tabular-nums">{size.toFixed(1)}</span>
        </div>
        <Slider
          id="sphere-size"
          min={0.5}
          max={3}
          step={0.1}
          value={[size]}
          onValueChange={([value]) => {
            if (value !== undefined) setSize(value);
          }}
        />
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="sphere-autorotate"
          checked={autoRotate}
          onCheckedChange={setAutoRotate}
        />
        <Label htmlFor="sphere-autorotate">Автовращение</Label>
      </div>
    </aside>
  );
}
