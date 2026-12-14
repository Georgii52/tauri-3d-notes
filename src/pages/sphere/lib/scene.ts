import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { Scene } from "@babylonjs/core/scene";
import type { Atom } from "jotai";

import {
  ambientLightIntensityAtom,
  keyLightAngleAtom,
  keyLightIntensityAtom,
  sphereAutoRotateAtom,
  sphereColorAtom,
  sphereSizeAtom,
} from "../model/settings";
import type { AppStore } from "@/shared/model/store";

const AUTO_ROTATE_SPEED_RAD_PER_S = 0.35;

// Без сетки вращение однотонной сферы не видно.
function createGridTexture(scene: Scene): DynamicTexture {
  const width = 1024;
  const height = 512;
  const texture = new DynamicTexture(
    "sphereGrid",
    { width, height },
    scene,
    true,
  );
  const ctx = texture.getContext();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(20, 24, 40, 0.28)";
  ctx.lineWidth = 3;

  const meridians = 24;
  for (let i = 0; i <= meridians; i++) {
    const x = (i / meridians) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  const parallels = 12;
  for (let i = 1; i < parallels; i++) {
    const y = (i / parallels) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  texture.update();
  return texture;
}

// Настройки не параметры: сцена подписана на атомы через store.sub и меняет
// материал/масштаб точечно, без пересоздания сцены и ререндера React.
export function mountSphereScene(
  canvas: HTMLCanvasElement,
  store: AppStore,
): () => void {
  const engine = new Engine(
    canvas,
    true,
    { stencil: false, preserveDrawingBuffer: false },
    true,
  );
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);

  const camera = new ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    Math.PI / 2.4,
    6,
    Vector3.Zero(),
    scene,
  );
  // false = preventDefault: колесо над canvas не скроллит страницу.
  camera.attachControl(canvas, false);
  camera.lowerRadiusLimit = 2.5;
  camera.upperRadiusLimit = 14;
  camera.wheelDeltaPercentage = 0.01;
  camera.panningSensibility = 0;

  const ambient = new HemisphericLight("ambient", new Vector3(0, 1, 0), scene);
  ambient.groundColor = new Color3(0.15, 0.15, 0.22);

  const key = new DirectionalLight("key", new Vector3(0, -1.4, 0), scene);

  const material = new StandardMaterial("sphereMaterial", scene);
  material.diffuseTexture = createGridTexture(scene);
  material.specularColor = new Color3(0.45, 0.45, 0.45);
  material.specularPower = 48;

  const sphere = CreateSphere("sphere", { diameter: 1, segments: 64 }, scene);
  sphere.material = material;

  const bind = <T>(source: Atom<T>, apply: (value: T) => void) => {
    apply(store.get(source));
    return store.sub(source, () => apply(store.get(source)));
  };

  let autoRotate = false;
  const unsubscribe = [
    bind(sphereColorAtom, (hex) => {
      material.diffuseColor = Color3.FromHexString(hex);
    }),
    bind(sphereSizeAtom, (size) => {
      sphere.scaling.setAll(size);
    }),
    bind(sphereAutoRotateAtom, (on) => {
      autoRotate = on;
    }),
    bind(keyLightIntensityAtom, (value) => {
      key.intensity = value;
    }),
    bind(ambientLightIntensityAtom, (value) => {
      ambient.intensity = value;
    }),
    bind(keyLightAngleAtom, (degrees) => {
      const rad = (degrees * Math.PI) / 180;
      key.direction.set(Math.cos(rad), -1.4, Math.sin(rad));
    }),
  ];

  scene.onBeforeRenderObservable.add(() => {
    if (autoRotate)
      camera.alpha +=
        (AUTO_ROTATE_SPEED_RAD_PER_S * engine.getDeltaTime()) / 1000;
  });

  engine.runRenderLoop(() => scene.render());

  // Смена размера очищает canvas: рисуем кадр сразу, не дожидаясь цикла,
  // иначе во время ресайза окна сфера мигает.
  const resizeObserver = new ResizeObserver(() => {
    engine.resize();
    scene.render();
  });
  resizeObserver.observe(canvas);

  if (import.meta.env.DEV) console.info("[sphere] engine created");

  return () => {
    unsubscribe.forEach((off) => off());
    resizeObserver.disconnect();
    engine.stopRenderLoop();
    camera.detachControl();
    scene.dispose();
    engine.dispose();
    if (import.meta.env.DEV) console.info("[sphere] scene and engine disposed");
  };
}
