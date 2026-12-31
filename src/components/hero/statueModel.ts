// The Prinsesa ng Baybay model and its drawn look, shared by the home hero and
// the landmark page.
import {
  BackSide,
  BufferGeometry,
  DoubleSide,
  Material,
  Mesh,
  ShaderMaterial,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const STATUE_URL = '/balayong/prinsesa.glb';
// Height of the model, sunburst included, in scene units.
export const STATUE_HEIGHT = 4.2;

const VERTEX = `
  varying vec3 vNormal;
  varying vec3 vColor;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vColor = color.rgb;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// Soft grey tones as in the drawing, chosen by which way each surface faces.
// Colours are written as sRGB. The sunburst (no blue in it) stays flat yellow.
const FRAGMENT = `
  uniform bool hideSun;
  varying vec3 vNormal;
  varying vec3 vColor;
  void main() {
    bool isSun = vColor.b < 0.5;
    if (isSun && hideSun) discard;
    vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
    float light = dot(n, normalize(vec3(-0.72, 0.48, 0.5)));
    float tone = mix(0.6, 0.8, smoothstep(-0.05, 0.3, light));
    vec3 stone = vec3(mix(tone, 1.0, smoothstep(0.45, 0.9, light)));
    vec3 sun = vec3(0.945, 0.776, 0.118) * (abs(n.z) > 0.6 ? 1.0 : 0.82);
    gl_FragColor = vec4(isSun ? sun : stone, 1.0);
  }
`;
// A thin ink line round the figure: the back faces, pushed outwards.
const OUTLINE_VERTEX = `
  uniform float width;
  varying vec3 vColor;
  void main() {
    vColor = color.rgb;
    vec3 grown = position + normalize(normal) * width;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(grown, 1.0);
  }
`;
const OUTLINE_FRAGMENT = `
  uniform bool hideSun;
  varying vec3 vColor;
  void main() {
    if (hideSun && vColor.b < 0.5) discard;
    gl_FragColor = vec4(vec3(0.42), 1.0);
  }
`;

export async function loadStatue() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: object } = await loader.loadAsync(STATUE_URL);
  const hideSun = { value: false };
  const geometries: BufferGeometry[] = [];
  const paint = new ShaderMaterial({
    vertexColors: true,
    side: DoubleSide,
    uniforms: { hideSun },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  const materials: Material[] = [paint];

  const parts: Mesh[] = [];
  object.traverse(child => {
    if ((child as Mesh).isMesh) parts.push(child as Mesh);
  });
  for (const mesh of parts) {
    materials.push(mesh.material as Material);
    geometries.push(mesh.geometry);
    mesh.material = paint;
    // The stored mesh is scaled, so the line width is divided back out.
    const ink = new ShaderMaterial({
      vertexColors: true,
      side: BackSide,
      uniforms: { hideSun, width: { value: 0.006 / mesh.scale.x } },
      vertexShader: OUTLINE_VERTEX,
      fragmentShader: OUTLINE_FRAGMENT,
    });
    materials.push(ink);
    const line = new Mesh(mesh.geometry, ink);
    line.position.copy(mesh.position);
    line.quaternion.copy(mesh.quaternion);
    line.scale.copy(mesh.scale);
    mesh.parent?.add(line);
  }

  return {
    object,
    // The sunburst sits behind her, so it is hidden when seen from the back.
    setSunHidden(hidden: boolean) {
      hideSun.value = hidden;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
    },
  };
}
