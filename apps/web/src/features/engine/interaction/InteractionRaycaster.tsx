import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useEngineStore, type InteractableTarget } from '../../../stores/useEngineStore';
import { consumeInteract } from '../input/inputState';

const MAX_INTERACT_DISTANCE = 4.2;

// Pre-allocated raycaster & reticle center coordinates (0, 0)
const raycaster = new THREE.Raycaster();
const reticleCenter = new THREE.Vector2(0, 0);

function findInteractableMeta(obj: THREE.Object3D | null): {
  id: string;
  label: string;
  description: string;
} | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.ignoreRaycast) {
      return null;
    }
    if (typeof curr.userData?.interactableId === 'string') {
      return {
        id: curr.userData.interactableId,
        label: String(curr.userData.interactableLabel || 'Object'),
        description: String(curr.userData.interactableDescription || ''),
      };
    }
    curr = curr.parent;
  }
  return null;
}

function shouldIgnoreMesh(obj: THREE.Object3D): boolean {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.ignoreRaycast) return true;
    curr = curr.parent;
  }
  return false;
}

export function InteractionRaycaster() {
  const { camera, scene } = useThree();
  const timerRef = useRef<number>(0);
  const currentTargetRef = useRef<InteractableTarget | null>(null);

  const setFocusedInteractable = useEngineStore((s) => s.setFocusedInteractable);
  const recordInteraction = useEngineStore((s) => s.recordInteraction);

  useFrame((_, delta) => {
    // Handle immediate queued interaction press
    if (consumeInteract() && currentTargetRef.current) {
      recordInteraction(currentTargetRef.current);
    }

    // Raycast at ~20Hz to keep frame budget clean
    timerRef.current += delta;
    if (timerRef.current < 0.05) return;
    timerRef.current = 0;

    raycaster.far = MAX_INTERACT_DISTANCE;
    raycaster.setFromCamera(reticleCenter, camera);

    const hits = raycaster.intersectObjects(scene.children, true);
    let nextTarget: InteractableTarget | null = null;

    for (const hit of hits) {
      if (!hit.object.visible || shouldIgnoreMesh(hit.object)) {
        continue;
      }

      // First visible occluder stops the ray; if it's interactable, focus it; if it's a wall, block!
      const meta = findInteractableMeta(hit.object);
      if (meta) {
        nextTarget = {
          id: meta.id,
          label: meta.label,
          description: meta.description,
          distance: Math.round(hit.distance * 100) / 100,
        };
      }
      break;
    }

    currentTargetRef.current = nextTarget;
    setFocusedInteractable(nextTarget);
  });

  return null;
}
