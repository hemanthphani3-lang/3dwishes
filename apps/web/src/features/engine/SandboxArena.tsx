import { Grid, Text } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { GRAPHICS_PRESETS, useEngineStore } from '../../stores/useEngineStore';
import { PlayerController } from './physics/PlayerController';
import { InteractionRaycaster } from './interaction/InteractionRaycaster';

interface TestExhibitProps {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
  accentColor: string;
}

function TestExhibit({
  id,
  label,
  description,
  position,
  accentColor,
}: TestExhibitProps) {
  const focusedId = useEngineStore((s) => s.focusedInteractable?.id);
  const isFocused = focusedId === id;

  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <group
        userData={{
          interactableId: id,
          interactableLabel: label,
          interactableDescription: description,
        }}
      >
        {/* Pedestal */}
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 1.1, 0.9]} />
          <meshStandardMaterial color="#EAE2D5" roughness={0.7} />
        </mesh>

        {/* Interactive Display Object */}
        <mesh position={[0, 1.4, 0]} castShadow>
          <boxGeometry args={[0.55, 0.55, 0.55]} />
          <meshStandardMaterial
            color={isFocused ? '#C8A97E' : accentColor}
            emissive={isFocused ? '#8C6239' : '#000000'}
            emissiveIntensity={isFocused ? 0.35 : 0}
            roughness={0.35}
            metalness={0.25}
          />
        </mesh>

        <Text
          position={[0, 2.05, 0]}
          fontSize={0.18}
          color="#2C2219"
          anchorX="center"
          anchorY="middle"
        >
          {label}
        </Text>
      </group>
    </RigidBody>
  );
}

/**
 * Lightweight M2 Sandbox Environment validating:
 * - Solid floor & elevated ramp ground detection
 * - Perimeter & interior solid wall collisions
 * - Player spawn point & respawn
 * - First/third-person cameras & raycast interaction occlusion
 */
export function SandboxArena() {
  const graphicsQuality = useEngineStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  return (
    <>
      {/* Balanced Warm Ivory Lighting */}
      <ambientLight intensity={0.65} color="#FAF8F5" />
      <hemisphereLight args={['#FDFBF7', '#D5C7B5', 0.45]} />
      <directionalLight
        position={[12, 18, 10]}
        intensity={1.1}
        color="#FFF8EC"
        castShadow={preset.shadows}
        shadow-mapSize={[preset.shadowMapSize, preset.shadowMapSize]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={50}
      />

      {/* Player & Raycaster */}
      <PlayerController spawnPosition={[0, 0.2, 7]} spawnRotation={[0, 0, 0]} />
      <InteractionRaycaster />

      {/* Solid Ground Floor (Top surface exactly at y = 0) */}
      <RigidBody type="fixed" position={[0, -0.5, 0]} colliders={false}>
        <CuboidCollider args={[12, 0.5, 12]} />
        <mesh receiveShadow>
          <boxGeometry args={[24, 1, 24]} />
          <meshStandardMaterial color="#FAF8F5" roughness={0.85} />
        </mesh>
      </RigidBody>

      <Grid
        position={[0, 0.01, 0]}
        args={[24, 24]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#D5C7B5"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#B8A38D"
        fadeDistance={35}
        infiniteGrid={false}
      />

      {/* Spawn Pad Indicator */}
      <mesh position={[0, 0.015, 7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0.7, 0.9, 32]} />
        <meshStandardMaterial color="#8C6239" roughness={0.5} />
      </mesh>

      {/* Perimeter Solid Walls (prevent falling out of arena) */}
      {/* North Wall */}
      <RigidBody type="fixed" position={[0, 2, -12]} colliders="cuboid">
        <mesh receiveShadow castShadow>
          <boxGeometry args={[24, 4, 0.6]} />
          <meshStandardMaterial color="#EAE2D5" roughness={0.8} />
        </mesh>
      </RigidBody>
      {/* South Wall */}
      <RigidBody type="fixed" position={[0, 2, 12]} colliders="cuboid">
        <mesh receiveShadow castShadow>
          <boxGeometry args={[24, 4, 0.6]} />
          <meshStandardMaterial color="#EAE2D5" roughness={0.8} />
        </mesh>
      </RigidBody>
      {/* East Wall */}
      <RigidBody type="fixed" position={[12, 2, 0]} colliders="cuboid">
        <mesh receiveShadow castShadow>
          <boxGeometry args={[0.6, 4, 24]} />
          <meshStandardMaterial color="#EAE2D5" roughness={0.8} />
        </mesh>
      </RigidBody>
      {/* West Wall */}
      <RigidBody type="fixed" position={[-12, 2, 0]} colliders="cuboid">
        <mesh receiveShadow castShadow>
          <boxGeometry args={[0.6, 4, 24]} />
          <meshStandardMaterial color="#EAE2D5" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Interior Collision Divider Wall (tests solid wall blocking & raycast occlusion) */}
      <RigidBody type="fixed" position={[0, 1.5, 0]} colliders="cuboid">
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.5, 3, 0.5]} />
          <meshStandardMaterial color="#D5C7B5" roughness={0.75} />
        </mesh>
      </RigidBody>

      {/* Solid Architectural Column */}
      <RigidBody type="fixed" position={[-5.5, 1.75, 2]} colliders="cuboid">
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.4, 3.5, 1.4]} />
          <meshStandardMaterial color="#B8A38D" roughness={0.65} />
        </mesh>
      </RigidBody>

      {/* Elevated Platform + Walkable Ramp (validates continuous ground detection) */}
      <RigidBody type="fixed" position={[6.5, 0.3, -3]} colliders="cuboid">
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4, 0.6, 4]} />
          <meshStandardMaterial color="#E5DBC9" roughness={0.75} />
        </mesh>
      </RigidBody>
      <RigidBody
        type="fixed"
        position={[6.5, 0.22, 0.6]}
        rotation={[0.18, 0, 0]}
        colliders="cuboid"
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.2, 3.5]} />
          <meshStandardMaterial color="#D5C7B5" roughness={0.75} />
        </mesh>
      </RigidBody>

      {/* 3 Interactable Test Exhibits */}
      <TestExhibit
        id="exhibit-alpha"
        label="Exhibit Alpha"
        description="Validates front-facing raycast detection and E-key / Touch interaction triggers."
        position={[-3.5, 0, 3.5]}
        accentColor="#263D33"
      />
      <TestExhibit
        id="exhibit-beta"
        label="Exhibit Beta"
        description="Positioned behind the central divider wall to verify solid-wall raycast occlusion."
        position={[0, 0, -3.5]}
        accentColor="#8C6239"
      />
      <TestExhibit
        id="exhibit-gamma"
        label="Exhibit Gamma"
        description="Mounted atop the elevated platform to validate ramp climbing and ground detection."
        position={[6.5, 0.6, -3]}
        accentColor="#46372A"
      />
    </>
  );
}
