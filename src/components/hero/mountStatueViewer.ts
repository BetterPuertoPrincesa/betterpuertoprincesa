// A still 3D statue that turns when dragged. It draws only when something
// changes, so an idle page costs nothing.
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { loadStatue, STATUE_HEIGHT } from './statueModel';

const FOV = 24;

export async function mountStatueViewer(host: HTMLElement) {
  const statue = await loadStatue();
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.style.display = 'block';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.add(statue.object);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  let angle = 0;

  const draw = () => {
    statue.object.rotation.y = angle;
    statue.setSunHidden(Math.cos(angle) < 0.2);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // Fit the height, or the width of a narrow box, with a margin.
    const half = Math.max(STATUE_HEIGHT / 2, 1.5 / camera.aspect) * 1.15;
    camera.position.z = half / Math.tan((FOV * Math.PI) / 360) + 1;
    camera.updateProjectionMatrix();
    draw();
  };
  const resizer = new ResizeObserver(resize);
  resizer.observe(host);
  resize();

  let lastX: number | null = null;
  const onDown = (event: PointerEvent) => {
    lastX = event.clientX;
    host.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    if (lastX === null) return;
    angle += ((event.clientX - lastX) / host.clientWidth) * Math.PI * 1.5;
    lastX = event.clientX;
    draw();
  };
  const onUp = () => {
    lastX = null;
  };
  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    angle += step * (Math.PI / 12);
    draw();
  };
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  host.addEventListener('keydown', onKey);

  return () => {
    resizer.disconnect();
    host.removeEventListener('pointerdown', onDown);
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerup', onUp);
    host.removeEventListener('pointercancel', onUp);
    host.removeEventListener('keydown', onKey);
    statue.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
