import { useEffect, useRef } from 'react';
import type * as THREE from 'three';

/**
 * Three.js GPU Memory and Buffer Management.
 * Reliably cleans up textures, geometries, and materials to avoid WebGL context loss
 * and VRAM exhaustion on mobile browsers.
 */

export interface WebGLMemoryTelemetry {
  geometries: number;
  textures: number;
  programs?: number;
  drawCalls: number;
  triangles: number;
  points: number;
  lines: number;
}

/**
 * Recursively disposes all GPU-allocated resources within a Three.js material.
 */
export function disposeMaterial(material: THREE.Material): void {
  // Dispose all potential texture maps attached to the material
  const mat = material as unknown as Record<string, unknown>;
  const textureKeys = [
    'map',
    'alphaMap',
    'aoMap',
    'bumpMap',
    'displacementMap',
    'emissiveMap',
    'envMap',
    'lightMap',
    'metalnessMap',
    'normalMap',
    'roughnessMap',
    'gradientMap',
  ];

  for (const key of textureKeys) {
    const value = mat[key];
    if (value && typeof value === 'object' && 'dispose' in value && typeof (value as { dispose: () => void }).dispose === 'function') {
      try {
        (value as { dispose: () => void }).dispose();
      } catch {
        // Safe catch for already-disposed resources
      }
    }
  }

  try {
    material.dispose();
  } catch {
    // Ignore already disposed materials
  }
}

/**
 * Recursively traverses a Three.js Object3D hierarchy and disposes of all
 * geometries, materials, and textures attached to its descendants.
 */
export function disposeThreeObject(obj: THREE.Object3D): void {
  if (!obj) return;

  obj.traverse((child) => {
    // 1. Dispose geometry
    if ('geometry' in child) {
      const meshChild = child as { geometry?: THREE.BufferGeometry };
      if (meshChild.geometry && typeof meshChild.geometry.dispose === 'function') {
        try {
          meshChild.geometry.dispose();
        } catch {
          // Ignore already disposed geometry
        }
      }
    }

    // 2. Dispose material(s)
    if ('material' in child) {
      const meshChild = child as { material?: THREE.Material | THREE.Material[] };
      if (meshChild.material) {
        if (Array.isArray(meshChild.material)) {
          meshChild.material.forEach(disposeMaterial);
        } else {
          disposeMaterial(meshChild.material);
        }
      }
    }
  });

  // Remove from parent if still attached
  if (obj.parent) {
    obj.parent.remove(obj);
  }
}

/**
 * Extracts live GPU memory telemetry from a Three.js WebGLRenderer.
 */
export function getWebGLMemoryTelemetry(renderer: THREE.WebGLRenderer): WebGLMemoryTelemetry {
  const info = renderer.info;
  return {
    geometries: info.memory.geometries,
    textures: info.memory.textures,
    programs: info.programs?.length ?? 0,
    drawCalls: info.render.calls,
    triangles: info.render.triangles,
    points: info.render.points,
    lines: info.render.lines,
  };
}

/**
 * React hook that registers an Object3D ref and guarantees its GPU resources
 * are recursively disposed when the component unmounts.
 */
export function useAutoDispose3D<T extends THREE.Object3D>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    return () => {
      if (ref.current) {
        disposeThreeObject(ref.current);
      }
    };
  }, []);

  return ref;
}
