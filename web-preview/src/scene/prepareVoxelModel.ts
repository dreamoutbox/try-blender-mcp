import * as THREE from "three";
import type { ModelStats } from "../types/ModelStats";

export interface PreparedVoxelAssets {
  stats: ModelStats;
  lavaMaterials: THREE.MeshStandardMaterial[];
  waterTextures: THREE.Texture[];
}

/**
 * Ensures pixel-art textures stay sharp with nearest-neighbor filtering,
 * configures fluid transparency/shadow behavior, collects live-animated fluid handles,
 * and computes geometry statistics.
 *
 * @param root - Root object loaded from the glTF asset.
 * @returns Mesh stats plus lava/water material references for subtle live effects.
 */
export function prepareVoxelModel(root: THREE.Object3D): PreparedVoxelAssets {
  let meshCount = 0;
  let triangleCount = 0;
  const lavaMaterials: THREE.MeshStandardMaterial[] = [];
  const waterTextures: THREE.Texture[] = [];

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }
    meshCount += 1;
    const isWater = node.name.includes("Water");
    const isLava = node.name.includes("Lava");
    node.castShadow = !isWater && !isLava;
    node.receiveShadow = !isLava;
    triangleCount += countMeshTriangles(node.geometry);

    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const entry of materials) {
      if (!(entry instanceof THREE.MeshStandardMaterial)) {
        continue;
      }
      configurePixelMaterial(entry, isWater, isLava, lavaMaterials, waterTextures);
    }
  });

  const bounds = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  bounds.getSize(size);

  return {
    stats: {
      meshCount,
      triangleCount,
      width: roundDimension(size.x),
      height: roundDimension(size.y),
      depth: roundDimension(size.z),
    },
    lavaMaterials,
    waterTextures,
  };
}

function configurePixelMaterial(
  material: THREE.MeshStandardMaterial,
  isWater: boolean,
  isLava: boolean,
  lavaMaterials: THREE.MeshStandardMaterial[],
  waterTextures: THREE.Texture[],
): void {
  const texture = material.map;
  if (texture !== null) {
    // Preserve crisp Minecraft texels without bilinear blurring.
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestMipmapNearestFilter;
    texture.anisotropy = 1;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
  }

  if (isWater) {
    material.transparent = true;
    material.opacity = 0.82;
    material.depthWrite = false;
    if (texture !== null) {
      waterTextures.push(texture);
    }
  }

  if (isLava) {
    if (material.map !== null && material.emissiveMap === null) {
      material.emissiveMap = material.map;
    }
    material.emissive.setHex(0xffffff);
    material.emissiveIntensity = 1.0;
    lavaMaterials.push(material);
  }
}

function countMeshTriangles(geometry: THREE.BufferGeometry): number {
  if (geometry.index !== null) {
    return geometry.index.count / 3;
  }
  const positions = geometry.getAttribute("position");
  return positions ? positions.count / 3 : 0;
}

function roundDimension(value: number): number {
  return Math.round(value * 100) / 100;
}
