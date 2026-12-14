import { useAtom, type PrimitiveAtom } from "jotai";

import { Label } from "@/shared/ui/label";
import { Slider } from "@/shared/ui/slider";
import { Switch } from "@/shared/ui/switch";

import {
  ambientLightIntensityAtom,
  keyLightAngleAtom,
  keyLightIntensityAtom,
  sphereAutoRotateAtom,
  sphereColorAtom,
  sphereSizeAtom,
} from "../model/settings";

const percent = (v: number) => `${Math.round(v * 100)}%`;

export function SphereSettings() {
  const [color, setColor] = useAtom(sphereColorAtom);
  const [autoRotate, setAutoRotate] = useAtom(sphereAutoRotateAtom);

  return (
    <aside
      className="flex flex-col gap-5 overflow-y-auto border-l bg-muted/40 p-5"
      aria-label="Настройки сферы"
    >
      <h2 className="text-base font-semibold">Сфера</h2>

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

      <SliderField
        id="sphere-size"
        label="Размер"
        source={sphereSizeAtom}
        min={0.5}
        max={3}
        step={0.1}
        format={(v) => v.toFixed(1)}
      />

      <div className="flex items-center gap-3">
        <Switch
          id="sphere-autorotate"
          checked={autoRotate}
          onCheckedChange={setAutoRotate}
        />
        <Label htmlFor="sphere-autorotate">Автовращение</Label>
      </div>

      <h2 className="mt-2 text-base font-semibold">Освещение</h2>

      <SliderField
        id="light-intensity"
        label="Основной свет"
        source={keyLightIntensityAtom}
        min={0}
        max={2}
        step={0.05}
        format={percent}
      />
      <SliderField
        id="light-ambient"
        label="Рассеянный свет"
        source={ambientLightIntensityAtom}
        min={0}
        max={1.5}
        step={0.05}
        format={percent}
      />
      <SliderField
        id="light-angle"
        label="Направление"
        source={keyLightAngleAtom}
        min={0}
        max={360}
        step={5}
        format={(v) => `${v}°`}
      />
    </aside>
  );
}

function SliderField({
  id,
  label,
  source,
  min,
  max,
  step,
  format,
}: {
  id: string;
  label: string;
  source: PrimitiveAtom<number>;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}) {
  const [value, setValue] = useAtom(source);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        <span className="text-sm tabular-nums">{format(value)}</span>
      </div>
      <Slider
        id={id}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([next]) => {
          if (next !== undefined) setValue(next);
        }}
      />
    </div>
  );
}
