import { useMemo } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import { MUSEUM_ARCHITECTURE } from '@experience-platform/template-memory-museum';

/**
 * Creates procedural limestone/travertine checker tiles texture for museum floor
 */
function createMuseumFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const tileSize = 128;
    for (let x = 0; x < 1024; x += tileSize) {
      for (let y = 0; y < 1024; y += tileSize) {
        const isAlt = (x / tileSize + y / tileSize) % 2 === 0;
        ctx.fillStyle = isAlt ? '#ECE5D8' : '#E2D9C8';
        ctx.fillRect(x, y, tileSize, tileSize);

        // Marble grain noise
        ctx.fillStyle = 'rgba(180, 165, 145, 0.08)';
        ctx.fillRect(x + 10, y + 10, tileSize - 20, tileSize - 20);

        // Mortar grout line
        ctx.strokeStyle = '#C5B7A1';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 12);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function MemoryMuseumShell() {
  const floorTexture = useMemo(() => createMuseumFloorTexture(), []);
  const { dimensions, columns, palette } = MUSEUM_ARCHITECTURE;
  const { width, length, height } = dimensions;

  // Center coordinates:
  // X: 0 (from -width/2 to width/2)
  // Z: -4 (from z = -20 to z = +12, length = 32, midpoint is -4)
  const centerX = 0;
  const centerZ = -4;

  return (
    <group>
      {/* 1. Ground Floor with Rapier Fixed Collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, -0.1, centerZ]}>
          <boxGeometry args={[width, 0.2, length]} />
          <meshStandardMaterial
            map={floorTexture}
            roughness={0.4}
            metalness={0.05}
          />
        </mesh>
      </RigidBody>

      {/* 2. Ceiling / Coffered Roof */}
      <mesh position={[centerX, height + 0.1, centerZ]}>
        <boxGeometry args={[width, 0.2, length]} />
        <meshStandardMaterial color={palette.ceilingColor} roughness={0.9} />
      </mesh>

      {/* Skylight Inset Panes */}
      <mesh position={[centerX, height - 0.05, centerZ]}>
        <planeGeometry args={[width * 0.45, length * 0.6]} />
        <meshStandardMaterial
          color="#FFF8E7"
          roughness={0.1}
          metalness={0.2}
          emissive="#FFF2D6"
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* 3. Perimeter Walls with Rapier Fixed Colliders */}
      {/* North Wall (Z = -20) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, height / 2, -20 - 0.2]}>
          <boxGeometry args={[width + 0.8, height, 0.4]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.85} />
        </mesh>
        {/* North Wall Wainscoting */}
        <mesh position={[centerX, 0.6, -20 + 0.02]}>
          <boxGeometry args={[width, 1.2, 0.04]} />
          <meshStandardMaterial color={palette.wainscotColor} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* South Wall (Z = +12) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, height / 2, 12 + 0.2]}>
          <boxGeometry args={[width + 0.8, height, 0.4]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.85} />
        </mesh>
        {/* South Wall Wainscoting */}
        <mesh position={[centerX, 0.6, 12 - 0.02]}>
          <boxGeometry args={[width, 1.2, 0.04]} />
          <meshStandardMaterial color={palette.wainscotColor} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* West Wall (X = -10) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[-10 - 0.2, height / 2, centerZ]}>
          <boxGeometry args={[0.4, height, length + 0.8]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.85} />
        </mesh>
        {/* West Wall Wainscoting */}
        <mesh position={[-10 + 0.02, 0.6, centerZ]}>
          <boxGeometry args={[0.04, 1.2, length]} />
          <meshStandardMaterial color={palette.wainscotColor} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* East Wall (X = +10) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[10 + 0.2, height / 2, centerZ]}>
          <boxGeometry args={[0.4, height, length + 0.8]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.85} />
        </mesh>
        {/* East Wall Wainscoting */}
        <mesh position={[10 - 0.02, 0.6, centerZ]}>
          <boxGeometry args={[0.04, 1.2, length]} />
          <meshStandardMaterial color={palette.wainscotColor} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* Crown Moldings on Perimeter */}
      <mesh position={[centerX, height - 0.15, -20 + 0.05]}>
        <boxGeometry args={[width, 0.3, 0.1]} />
        <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
      </mesh>
      <mesh position={[centerX, height - 0.15, 12 - 0.05]}>
        <boxGeometry args={[width, 0.3, 0.1]} />
        <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
      </mesh>
      <mesh position={[-10 + 0.05, height - 0.15, centerZ]}>
        <boxGeometry args={[0.1, 0.3, length]} />
        <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
      </mesh>
      <mesh position={[10 - 0.05, height - 0.15, centerZ]}>
        <boxGeometry args={[0.1, 0.3, length]} />
        <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
      </mesh>

      {/* 4. Classical Fluted Columns */}
      {columns.map((col, idx) => (
        <RigidBody key={idx} type="fixed" colliders="cuboid">
          {/* Base Plinth */}
          <mesh castShadow receiveShadow position={[col.x, 0.25, col.z]}>
            <boxGeometry args={[0.9, 0.5, 0.9]} />
            <meshStandardMaterial color={palette.columnColor} roughness={0.7} />
          </mesh>
          {/* Column Shaft */}
          <mesh castShadow position={[col.x, height / 2, col.z]}>
            <cylinderGeometry args={[0.32, 0.35, height - 1.0, 20]} />
            <meshStandardMaterial color={palette.columnColor} roughness={0.65} />
          </mesh>
          {/* Capital Top */}
          <mesh castShadow position={[col.x, height - 0.25, col.z]}>
            <boxGeometry args={[0.95, 0.5, 0.95]} />
            <meshStandardMaterial color={palette.columnColor} roughness={0.7} />
          </mesh>
        </RigidBody>
      ))}

      {/* 5. Architectural Archway Dividing Foyer and Gallery at Z = 5.5 */}
      <RigidBody type="fixed" colliders="cuboid">
        {/* Left Foyer Pier */}
        <mesh castShadow receiveShadow position={[-5.5, height / 2, 5.5]}>
          <boxGeometry args={[9, height, 0.45]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.8} />
        </mesh>
        {/* Right Foyer Pier */}
        <mesh castShadow receiveShadow position={[5.5, height / 2, 5.5]}>
          <boxGeometry args={[9, height, 0.45]} />
          <meshStandardMaterial color={palette.wallColor} roughness={0.8} />
        </mesh>
        {/* Arch Header Beam */}
        <mesh castShadow position={[0, height - 0.8, 5.5]}>
          <boxGeometry args={[4.2, 1.6, 0.5]} />
          <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
        </mesh>
      </RigidBody>
    </group>
  );
}
