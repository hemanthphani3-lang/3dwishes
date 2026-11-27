import { useMemo } from 'react';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import { MUSEUM_ARCHITECTURE, MUSEUM_MATERIALS } from '@experience-platform/template-memory-museum';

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
        ctx.fillStyle = isAlt ? '#EDE6DB' : '#E2D9C8';
        ctx.fillRect(x, y, tileSize, tileSize);

        // Marble grain noise & subtle veins
        ctx.fillStyle = 'rgba(180, 165, 145, 0.12)';
        ctx.fillRect(x + 8, y + 8, tileSize - 16, tileSize - 16);

        // Veining line
        ctx.strokeStyle = 'rgba(160, 145, 125, 0.15)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 20);
        ctx.lineTo(x + tileSize - 15, y + tileSize - 20);
        ctx.stroke();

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

const SCONCE_Z_POSITIONS = [3.0, -3.0, -9.0, -15.0];
const PILASTER_Z_POSITIONS = [3.0, -3.0, -9.0, -15.0];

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
            roughness={MUSEUM_MATERIALS.travertineFloor.roughness}
            metalness={MUSEUM_MATERIALS.travertineFloor.metalness}
          />
        </mesh>
      </RigidBody>

      {/* 2. Northern Sanctuary Elevated Dais / Platform */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, 0.06, -18.0]}>
          <boxGeometry args={[13.5, 0.12, 3.8]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.daisMarble.color}
            roughness={MUSEUM_MATERIALS.daisMarble.roughness}
            metalness={MUSEUM_MATERIALS.daisMarble.metalness}
          />
        </mesh>
        {/* Dais Front Bronze Bullnose Trim */}
        <mesh position={[centerX, 0.12, -16.1]}>
          <boxGeometry args={[13.6, 0.03, 0.05]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.brushedBronze.color}
            roughness={MUSEUM_MATERIALS.brushedBronze.roughness}
            metalness={MUSEUM_MATERIALS.brushedBronze.metalness}
          />
        </mesh>
      </RigidBody>

      {/* 3. Ceiling / Coffered Roof */}
      <mesh position={[centerX, height + 0.1, centerZ]}>
        <boxGeometry args={[width, 0.2, length]} />
        <meshStandardMaterial color={palette.ceilingColor} roughness={0.9} />
      </mesh>

      {/* Skylight Inset Panes */}
      <mesh position={[centerX, height - 0.05, centerZ]}>
        <planeGeometry args={[width * 0.45, length * 0.6]} />
        <meshStandardMaterial
          color={MUSEUM_MATERIALS.skylightGlass.color}
          roughness={MUSEUM_MATERIALS.skylightGlass.roughness}
          metalness={MUSEUM_MATERIALS.skylightGlass.metalness}
          emissive={MUSEUM_MATERIALS.skylightGlass.emissive}
          emissiveIntensity={MUSEUM_MATERIALS.skylightGlass.emissiveIntensity}
        />
      </mesh>

      {/* Skylight Architectural Bronze Mullions Grid */}
      <group position={[centerX, height - 0.03, centerZ]}>
        {/* Lengthwise central beam */}
        <mesh>
          <boxGeometry args={[0.15, 0.06, length * 0.6]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.brushedBronze.color}
            roughness={0.4}
            metalness={0.8}
          />
        </mesh>
        {/* Crosswise beams */}
        {[-6, 0, 6].map((zOffset) => (
          <mesh key={zOffset} position={[0, 0, zOffset]}>
            <boxGeometry args={[width * 0.45, 0.06, 0.15]} />
            <meshStandardMaterial
              color={MUSEUM_MATERIALS.brushedBronze.color}
              roughness={0.4}
              metalness={0.8}
            />
          </mesh>
        ))}
      </group>

      {/* 4. Perimeter Walls with Rapier Fixed Colliders */}
      {/* North Wall (Z = -20) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, height / 2, -20 - 0.2]}>
          <boxGeometry args={[width + 0.8, height, 0.4]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.limestoneWall.color} roughness={0.85} />
        </mesh>
        {/* North Wall Wainscoting */}
        <mesh position={[centerX, 0.6, -20 + 0.02]}>
          <boxGeometry args={[width, 1.2, 0.04]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.wainscoting.color} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* South Wall (Z = +12) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[centerX, height / 2, 12 + 0.2]}>
          <boxGeometry args={[width + 0.8, height, 0.4]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.limestoneWall.color} roughness={0.85} />
        </mesh>
        {/* South Wall Wainscoting */}
        <mesh position={[centerX, 0.6, 12 - 0.02]}>
          <boxGeometry args={[width, 1.2, 0.04]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.wainscoting.color} roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* West Wall (X = -10) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[-10 - 0.2, height / 2, centerZ]}>
          <boxGeometry args={[0.4, height, length + 0.8]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.limestoneWall.color} roughness={0.85} />
        </mesh>
        {/* West Wall Wainscoting */}
        <mesh position={[-10 + 0.02, 0.6, centerZ]}>
          <boxGeometry args={[0.04, 1.2, length]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.wainscoting.color} roughness={0.7} />
        </mesh>
        {/* West Wall Picture Hanging Rail */}
        <mesh position={[-10 + 0.04, 3.2, centerZ]}>
          <boxGeometry args={[0.04, 0.06, length]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.brushedBronze.color}
            roughness={0.4}
            metalness={0.85}
          />
        </mesh>
      </RigidBody>

      {/* East Wall (X = +10) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh receiveShadow position={[10 + 0.2, height / 2, centerZ]}>
          <boxGeometry args={[0.4, height, length + 0.8]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.limestoneWall.color} roughness={0.85} />
        </mesh>
        {/* East Wall Wainscoting */}
        <mesh position={[10 - 0.02, 0.6, centerZ]}>
          <boxGeometry args={[0.04, 1.2, length]} />
          <meshStandardMaterial color={MUSEUM_MATERIALS.wainscoting.color} roughness={0.7} />
        </mesh>
        {/* East Wall Picture Hanging Rail */}
        <mesh position={[10 - 0.04, 3.2, centerZ]}>
          <boxGeometry args={[0.04, 0.06, length]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.brushedBronze.color}
            roughness={0.4}
            metalness={0.85}
          />
        </mesh>
      </RigidBody>

      {/* Architectural Wall Pilasters (Bay Dividers) */}
      {PILASTER_Z_POSITIONS.map((z) => (
        <group key={`pilasters-${z}`}>
          {/* West Wall Pilaster */}
          <mesh position={[-9.92, height / 2, z]}>
            <boxGeometry args={[0.12, height, 0.4]} />
            <meshStandardMaterial color={palette.columnColor} roughness={0.7} />
          </mesh>
          {/* East Wall Pilaster */}
          <mesh position={[9.92, height / 2, z]}>
            <boxGeometry args={[0.12, height, 0.4]} />
            <meshStandardMaterial color={palette.columnColor} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* 5. Wall Sconces with Warm Architectural Point Illumination */}
      {SCONCE_Z_POSITIONS.map((z) => (
        <group key={`sconces-${z}`}>
          {/* West Wall Sconce */}
          <group position={[-9.82, 2.7, z]}>
            {/* Bronze Wall Mount Plate */}
            <mesh position={[-0.08, 0, 0]}>
              <boxGeometry args={[0.04, 0.35, 0.16]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.brushedBronze.color}
                roughness={0.4}
                metalness={0.85}
              />
            </mesh>
            {/* Curved Arm */}
            <mesh position={[0.05, -0.05, 0]}>
              <boxGeometry args={[0.22, 0.04, 0.04]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.brushedBronze.color}
                roughness={0.4}
                metalness={0.85}
              />
            </mesh>
            {/* Glowing Lantern Shade */}
            <mesh position={[0.15, 0.05, 0]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.sconceLantern.color}
                roughness={0.2}
                emissive={MUSEUM_MATERIALS.sconceLantern.emissive}
                emissiveIntensity={MUSEUM_MATERIALS.sconceLantern.emissiveIntensity}
              />
            </mesh>
            {/* Soft Warm Point Light */}
            <pointLight
              color="#FFE4B5"
              intensity={0.65}
              distance={7}
              decay={2}
              position={[0.25, 0.05, 0]}
            />
          </group>

          {/* East Wall Sconce */}
          <group position={[9.82, 2.7, z]}>
            {/* Bronze Wall Mount Plate */}
            <mesh position={[0.08, 0, 0]}>
              <boxGeometry args={[0.04, 0.35, 0.16]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.brushedBronze.color}
                roughness={0.4}
                metalness={0.85}
              />
            </mesh>
            {/* Curved Arm */}
            <mesh position={[-0.05, -0.05, 0]}>
              <boxGeometry args={[0.22, 0.04, 0.04]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.brushedBronze.color}
                roughness={0.4}
                metalness={0.85}
              />
            </mesh>
            {/* Glowing Lantern Shade */}
            <mesh position={[-0.15, 0.05, 0]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshStandardMaterial
                color={MUSEUM_MATERIALS.sconceLantern.color}
                roughness={0.2}
                emissive={MUSEUM_MATERIALS.sconceLantern.emissive}
                emissiveIntensity={MUSEUM_MATERIALS.sconceLantern.emissiveIntensity}
              />
            </mesh>
            {/* Soft Warm Point Light */}
            <pointLight
              color="#FFE4B5"
              intensity={0.65}
              distance={7}
              decay={2}
              position={[-0.25, 0.05, 0]}
            />
          </group>
        </group>
      ))}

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

      {/* 6. Classical Fluted Columns */}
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

      {/* 7. Architectural Archway Dividing Foyer and Gallery at Z = 5.5 */}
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
        {/* Arch Header Beam with classical keystone profile */}
        <mesh castShadow position={[0, height - 0.8, 5.5]}>
          <boxGeometry args={[4.2, 1.6, 0.5]} />
          <meshStandardMaterial color={palette.trimColor} roughness={0.6} />
        </mesh>
        {/* Arch Keystoned Trim */}
        <mesh castShadow position={[0, height - 1.2, 5.52]}>
          <boxGeometry args={[0.6, 0.7, 0.54]} />
          <meshStandardMaterial
            color={MUSEUM_MATERIALS.brushedBronze.color}
            roughness={0.4}
            metalness={0.8}
          />
        </mesh>
      </RigidBody>
    </group>
  );
}
