import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { useStudioStore } from './useStudioStore';

export function StudioGizmo() {
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const scene = useStudioStore((s) => s.scene);
  const gizmoMode = useStudioStore((s) => s.gizmoMode);
  const gridSnap = useStudioStore((s) => s.gridSnap);
  const rotationSnap = useStudioStore((s) => s.rotationSnap);
  const isPreviewMode = useStudioStore((s) => s.isPreviewMode);
  const updateObjectTransform = useStudioStore((s) => s.updateObjectTransform);
  const setIsDraggingGizmo = useStudioStore((s) => s.setIsDraggingGizmo);

  const selectedObject = scene?.objects.find((o) => o.id === selectedObjectId);
  const transformRef = useRef<any>(null);
  const targetGroupRef = useRef<THREE.Group>(null);

  // Synchronize target group transform with selectedObject
  useEffect(() => {
    if (targetGroupRef.current && selectedObject) {
      const { position, rotation, scale } = selectedObject.transform;
      targetGroupRef.current.position.set(position[0], position[1], position[2]);
      targetGroupRef.current.rotation.set(rotation[0], rotation[1], rotation[2]);
      targetGroupRef.current.scale.set(scale[0], scale[1], scale[2]);
    }
  }, [selectedObjectId, selectedObject?.transform]);

  useEffect(() => {
    const controls = transformRef.current;
    if (!controls) return;

    const handleDraggingChanged = (event: any) => {
      const isDragging = Boolean(event?.value);
      setIsDraggingGizmo(isDragging);

      // On drag release, push commit to history stack
      if (!isDragging && targetGroupRef.current && selectedObjectId) {
        const group = targetGroupRef.current;
        updateObjectTransform(
          selectedObjectId,
          {
            position: [
              Math.round(group.position.x * 100) / 100,
              Math.round(group.position.y * 100) / 100,
              Math.round(group.position.z * 100) / 100,
            ],
            rotation: [
              Math.round(group.rotation.x * 100) / 100,
              Math.round(group.rotation.y * 100) / 100,
              Math.round(group.rotation.z * 100) / 100,
            ],
            scale: [
              Math.round(group.scale.x * 100) / 100,
              Math.round(group.scale.y * 100) / 100,
              Math.round(group.scale.z * 100) / 100,
            ],
          },
          true // commit snapshot to undo history
        );
      }
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);
    return () => {
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
    };
  }, [selectedObjectId, setIsDraggingGizmo, updateObjectTransform]);

  if (!selectedObject || isPreviewMode) {
    return null;
  }

  const handleObjectChange = () => {
    if (!targetGroupRef.current || !selectedObjectId) return;
    const group = targetGroupRef.current;
    updateObjectTransform(
      selectedObjectId,
      {
        position: [group.position.x, group.position.y, group.position.z],
        rotation: [group.rotation.x, group.rotation.y, group.rotation.z],
        scale: [group.scale.x, group.scale.y, group.scale.z],
      },
      false // do not push history on continuous drag ticks
    );
  };

  const rotSnapRad = rotationSnap > 0 ? THREE.MathUtils.degToRad(rotationSnap) : null;
  const transSnapVal = gridSnap > 0 ? gridSnap : null;

  return (
    <>
      <group ref={targetGroupRef}>
        {/* Subtle glowing selection indicator ring */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.76, 32]} />
          <meshBasicMaterial
            color="#D4AF37"
            side={THREE.DoubleSide}
            transparent
            opacity={0.7}
          />
        </mesh>
      </group>
      <TransformControls
        ref={transformRef}
        object={targetGroupRef as any}
        mode={gizmoMode}
        translationSnap={transSnapVal}
        rotationSnap={rotSnapRad}
        size={0.75}
        onObjectChange={handleObjectChange}
      />
    </>
  );
}
