import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

/** LRU-style cache with 50 slot cap */
const cache = new Map<string, GLTF>();
const MAX_CACHE = 50;

/**
 * Load and cache a GLB asset.
 * Returns a cloned scene ready for independent use in multiple instances.
 */
export async function loadGLB(url: string): Promise<GLTF> {
  if (cache.has(url)) {
    const cached = cache.get(url)!;
    return { ...cached, scene: cached.scene.clone(true) };
  }

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        if (cache.size >= MAX_CACHE) {
          const firstKey = cache.keys().next().value;
          if (firstKey !== undefined) cache.delete(firstKey);
        }
        cache.set(url, gltf);
        resolve({ ...gltf, scene: gltf.scene.clone(true) });
      },
      undefined,
      (error) => reject(error)
    );
  });
}

/**
 * Recolor all MeshStandardMaterial instances on a scene by material name pattern.
 */
export function recolorByMaterialName(
  scene: THREE.Object3D,
  namePattern: RegExp,
  newColor: string
): void {
  const color = new THREE.Color(newColor);
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        if (mat instanceof THREE.MeshStandardMaterial && namePattern.test(mat.name)) {
          mat.color.set(color);
        }
      }
    }
  });
}

/**
 * Apply color overrides from an AvatarLoadout to a loaded GLB scene.
 * Uses the material naming convention from the Blender pipeline.
 */
export function applyLoadoutColors(
  scene: THREE.Object3D,
  colors: Record<string, string>
): void {
  const colorMap: Array<[RegExp, string | undefined]> = [
    [/skin|Skin/i, colors.skin],
    [/hair|Hair/i, colors.hair],
    [/Suit|Blazer|Jacket|Hoodie|Top/i, colors.top],
    [/Pants|Trouser|Jean|Denim|Bottom/i, colors.bottom],
    [/Shoe|Oxford|Sneaker/i, colors.shoes],
    [/Gold|Accent|Frame|Glasses/i, colors.accent],
  ];

  for (const [pattern, hex] of colorMap) {
    if (hex) recolorByMaterialName(scene, pattern, hex);
  }
}

/**
 * Dispose all geometries and materials on a scene tree.
 */
export function disposeGLB(scene: THREE.Object3D): void {
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        (mat as THREE.Material)?.dispose();
      }
    }
  });
}
