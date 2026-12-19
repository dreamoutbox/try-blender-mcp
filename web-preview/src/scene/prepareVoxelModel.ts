import * as THREE from "three";
import type { ModelStats } from "../types/ModelStats";

/**
 * Ensures pixel-art textures remain crisp with nearest-neighbor filtering,
 * enables shadow casting/receiving, and computes geometry statistics.
 *
 * @param root - Root object loaded from the glTF asset.
 * @returns Mesh count, triangle count, and axis-aligned bounding box dimensions.
 */
export function prepareVoxelModel(root: THREE.Object3D): ModelStats {
  let meshCount = 0;
  let triangleCount = 0;

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }
    meshCount += 1;
    node.castShadow = true;
    node.receiveShadow = true;
    triangleCount += countMeshTriangles(node.geometry);
    enforceNearestFiltering(node.material);
  });

  const bounds = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  bounds.getSize(size);

  return {
    meshCount,
    triangleCount,
    width: roundDimension(size.x),
    height: roundDimension(size.y),
    depth: roundDimension(size.z),
  };
}

function countMeshTriangles(geometry: THREE.BufferGeometry): number {
  if (geometry.index !== null) {
    return geometry.index.count / 3;
  }
  const positions = geometry.getAttribute("position");
  return positions ? positions.count / 3 : 0;
}

function enforceNearestFiltering(material: THREE.Material | THREE.Material[]): void {
  const materials = Array.isArray(material) ? material : [material];
  for (const entry of materials) {
    if (!(entry instanceof THREE.MeshStandardMaterial)) {
      continue;
    }
    const texture = entry.map;
    if (texture === null) {
      continue;
    }
    // Keep 16x16 Minecraft texels sharp at close range without bilinear blurring.
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestMipmapNearestFilter;
    texture.anisotropy = 1;
    texture.needsUpdate = true;
  }
}

function roundDimension(value: number): number {
  return Math.round(value * 100) / 100;
}
