// Live 3D backdrop for the home hero. The models are built in Blender
// (scripts/blender/): the balayong sways, follows the cursor and sheds petals
// and the odd whole blossom, and the Prinsesa ng Baybay turns with it.
import {
  AmbientLight,
  BufferGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { loadStatue, STATUE_HEIGHT } from './statueModel';

const MODEL_URL = '/balayong/balayong.glb';
// How far the plinth reaches towards the viewer, in statue units.
const PLINTH_FRONT = 1.1;

const PX_PER_UNIT = 100;
const FOV = 28;

interface Faller {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  phase: number;
  spin: [number, number, number];
}

export async function mountBalayong(
  host: HTMLElement,
  onReady: (hasStatue: boolean) => void
): Promise<() => void> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // The statue only shows on wide screens, where its slot is in the layout.
  const slot = host
    .closest('section')
    ?.querySelector<HTMLElement>('[data-hero-statue]');
  const [gltf, statueModel] = await Promise.all([
    loader.loadAsync(MODEL_URL),
    slot?.offsetWidth ? loadStatue() : undefined,
  ]);

  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.domElement.style.display = 'block';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  scene.add(new HemisphereLight(0xfff4f7, 0xd9a3b3, 2));
  scene.add(new AmbientLight(0xffffff, 0.35));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(-4, 6, 8);
  scene.add(sun);

  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  let petalGeometry: BufferGeometry | undefined;
  let blossomGeometry: BufferGeometry | undefined;
  let loose: Object3D | undefined;

  gltf.scene.traverse(object => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as MeshStandardMaterial;
    material.side = DoubleSide;
    materials.add(material);
    geometries.add(mesh.geometry);
    mesh.frustumCulled = false;
    const name = `${mesh.name} ${mesh.parent?.name ?? ''}`;
    if (name.includes('petal')) {
      petalGeometry = mesh.geometry;
      loose = mesh;
    }
    if (name.includes('blossom_pale')) blossomGeometry = mesh.geometry;
  });
  loose?.removeFromParent();
  const material = materials.values().next().value as Material;

  // The branch from the upper right, and a smaller mirrored one low on the left.
  const right = new Group();
  right.add(gltf.scene);
  const left = new Group();
  left.add(gltf.scene.clone(true));
  scene.add(right, left);

  const statue = new Group();
  if (statueModel) {
    statue.add(statueModel.object);
    scene.add(statue);
  }

  // Stand the statue where the flat artwork sits in the layout.
  const placeStatue = () => {
    if (!slot || !statueModel) return;
    const box = slot.getBoundingClientRect();
    const view = host.getBoundingClientRect();
    statue.visible = box.width > 0;
    const scale = box.height / PX_PER_UNIT / STATUE_HEIGHT;
    statue.scale.setScalar(scale);
    // The front of the plinth is nearer the camera than the layout plane, so
    // perspective would push it past the bottom edge. Draw the base in by the
    // same amount, with a little room for the tilt that follows the cursor.
    const nearer = 1 - (PLINTH_FRONT * scale) / camera.position.z;
    const base = (view.top + view.height / 2 - box.bottom) / PX_PER_UNIT;
    statue.position.set(
      (box.left + box.width / 2 - view.left - view.width / 2) / PX_PER_UNIT,
      (base + 0.12) * nearer + (STATUE_HEIGHT / 2) * scale,
      0
    );
  };

  const small = window.matchMedia('(max-width: 767px)').matches;

  const makeFallers = (count: number, size: number): Faller[] =>
    Array.from({ length: count }, () => ({
      x: Math.random() * 2 - 1,
      y: Math.random() * 2 - 1,
      z: Math.random() * 6 - 3,
      size: size * (0.7 + Math.random() * 0.6),
      speed: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      spin: [
        0.4 + Math.random() * 1.2,
        0.3 + Math.random(),
        0.2 + Math.random() * 0.8,
      ],
    }));

  const rain = (geometry: BufferGeometry | undefined, fallers: Faller[]) => {
    if (!geometry) return undefined;
    const mesh = new InstancedMesh(geometry, material, fallers.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, fallers };
  };

  const showers = [
    rain(petalGeometry, makeFallers(small ? 26 : 60, 0.24)),
    rain(blossomGeometry, makeFallers(small ? 3 : 8, 0.2)),
  ].filter(shower => shower !== undefined);

  let halfW = 1;
  let halfH = 1;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    halfW = w / PX_PER_UNIT / 2;
    halfH = h / PX_PER_UNIT / 2;
    camera.aspect = w / h;
    camera.position.z = halfH / Math.tan((FOV * Math.PI) / 360);
    camera.updateProjectionMatrix();

    // The model is about 9 units across.
    const scale = Math.min(Math.max(w * 0.44, 380), 680) / 900;
    right.scale.setScalar(scale);
    right.position.set(halfW - 3.7 * scale, halfH - 2.5 * scale, -0.5);
    const mirrored = scale * 0.62;
    left.visible = w >= 768;
    left.scale.set(-mirrored, mirrored, mirrored);
    left.position.set(-halfW + 1.3 * mirrored, -halfH + 1.9 * mirrored, -1);
    placeStatue();
  };
  const resizer = new ResizeObserver(resize);
  resizer.observe(host);
  resize();

  const target = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    target.x = (event.clientX / window.innerWidth) * 2 - 1;
    target.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const dummy = new Object3D();
  let frame = 0;
  let last = performance.now();
  let time = 0;

  const render = (now: number) => {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += delta;

    const ease = 1 - Math.exp(-delta * 4);
    const gust = (target.x - pointer.x) * 1.6;
    pointer.x += (target.x - pointer.x) * ease;
    pointer.y += (target.y - pointer.y) * ease;

    camera.position.x = pointer.x * 0.7;
    camera.position.y = -pointer.y * 0.4;
    camera.lookAt(0, 0, 0);

    right.rotation.set(
      pointer.y * 0.12,
      pointer.x * 0.22,
      Math.sin(time * 0.7) * 0.014 + pointer.x * 0.02
    );
    statue.rotation.set(pointer.y * 0.05, pointer.x * 0.38, 0);
    left.rotation.set(
      pointer.y * 0.1,
      pointer.x * 0.2,
      -0.12 + Math.sin(time * 0.6 + 2) * 0.018
    );

    for (const { mesh, fallers } of showers) {
      fallers.forEach((f, i) => {
        f.y -= (f.speed * delta) / Math.max(halfH, 1);
        f.x += ((gust + 0.12) * delta) / Math.max(halfW, 1);
        if (f.y < -1.15) {
          f.y = 1.15;
          f.x = Math.random() * 2 - 1;
        }
        if (f.x > 1.15) f.x = -1.15;
        if (f.x < -1.15) f.x = 1.15;
        dummy.position.set(
          f.x * halfW + Math.sin(time * 0.9 + f.phase) * 0.35,
          f.y * halfH,
          f.z
        );
        dummy.rotation.set(
          time * f.spin[0] + f.phase,
          time * f.spin[1],
          Math.sin(time * f.spin[2] + f.phase)
        );
        dummy.scale.setScalar(f.size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const start = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(render);
  };
  const visibility = new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? start() : stop()
  );
  visibility.observe(host);
  onReady(Boolean(slot && statueModel));

  return () => {
    stop();
    visibility.disconnect();
    resizer.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    statueModel?.dispose();
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(item => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}
