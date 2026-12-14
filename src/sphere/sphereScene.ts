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

import { sphereAutoRotateAtom, sphereColorAtom, sphereSizeAtom } from "../state/atoms";
import type { AppStore } from "../state/store";

/** Радиан в секунду. */
const AUTO_ROTATE_SPEED = 0.35;

/** Сетка меридианов и параллелей: без неё вращение однотонной сферы не видно. */
function createGridTexture(scene: Scene): DynamicTexture {
  const width = 1024;
  const height = 512;
  const texture = new DynamicTexture("sphereGrid", { width, height }, scene, true);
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

/**
 * Создаёт Engine и Scene на canvas и возвращает функцию полной очистки.
 *
 * Настройки (цвет, размер, автовращение) не передаются параметрами: сцена сама
 * подписывается на атомы через `store.sub` и точечно меняет материал, масштаб
 * и флаг вращения. При изменении настроек сцена не пересоздаётся, React не
 * перерисовывает компонент.
 */
export function mountSphereScene(canvas: HTMLCanvasElement, store: AppStore): () => void {
  const engine = new Engine(canvas, true, { stencil: false, preserveDrawingBuffer: false }, true);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);

  const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.4, 6, Vector3.Zero(), scene);
  // noPreventDefault = false: колесо и drag над canvas не уходят дальше и не скроллят страницу.
  camera.attachControl(canvas, false);
  camera.lowerRadiusLimit = 2.5;
  camera.upperRadiusLimit = 14;
  camera.wheelDeltaPercentage = 0.01;
  camera.panningSensibility = 0;

  const ambient = new HemisphericLight("ambient", new Vector3(0, 1, 0), scene);
  ambient.intensity = 0.55;
  ambient.groundColor = new Color3(0.15, 0.15, 0.22);

  const key = new DirectionalLight("key", new Vector3(-1, -1.4, 1), scene);
  key.intensity = 0.85;

  const material = new StandardMaterial("sphereMaterial", scene);
  material.diffuseTexture = createGridTexture(scene);
  material.specularColor = new Color3(0.45, 0.45, 0.45);
  material.specularPower = 48;

  const sphere = CreateSphere("sphere", { diameter: 1, segments: 64 }, scene);
  sphere.material = material;

  const applyColor = () => {
    material.diffuseColor = Color3.FromHexString(store.get(sphereColorAtom));
  };
  const applySize = () => {
    sphere.scaling.setAll(store.get(sphereSizeAtom));
  };
  let autoRotate = store.get(sphereAutoRotateAtom);

  applyColor();
  applySize();

  const unsubscribe = [
    store.sub(sphereColorAtom, applyColor),
    store.sub(sphereSizeAtom, applySize),
    store.sub(sphereAutoRotateAtom, () => {
      autoRotate = store.get(sphereAutoRotateAtom);
    }),
  ];

  scene.onBeforeRenderObservable.add(() => {
    if (autoRotate) camera.alpha += (AUTO_ROTATE_SPEED * engine.getDeltaTime()) / 1000;
  });

  engine.runRenderLoop(() => scene.render());

  // Следим за самим canvas, а не за window: размер меняется и от окна, и от раскладки.
  const resizeObserver = new ResizeObserver(() => engine.resize());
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
