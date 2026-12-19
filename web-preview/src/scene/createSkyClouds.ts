import * as THREE from "three";
import { SCENE_CONFIG } from "./SceneConfig";

interface CloudSpec {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
}

const CLOUD_LAYOUT: readonly CloudSpec[] = [
  { x: -16, y: 12.5, z: -18, width: 9, depth: 5 },
  { x: 10, y: 14.0, z: -22, width: 12, depth: 6 },
  { x: -24, y: 11.0, z: 8, width: 8, depth: 4 },
  { x: 20, y: 12.0, z: 12, width: 10, depth: 5 },
  { x: -4, y: -9.0, z: -16, width: 11, depth: 5 },
  { x: 14, y: -11.0, z: 4, width: 8, depth: 4 },
];

const CLOUD_HEIGHT = 1.0;

/**
 * Creates a group of flat blocky Minecraft-style clouds surrounding the floating island.
 */
export function createSkyClouds(): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: SCENE_CONFIG.cloudColor,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: SCENE_CONFIG.cloudOpacity,
  });

  for (const spec of CLOUD_LAYOUT) {
    const geometry = new THREE.BoxGeometry(spec.width, CLOUD_HEIGHT, spec.depth);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(spec.x, spec.y, spec.z);
    group.add(mesh);
  }

  return group;
}

/**
 * Advances each cloud horizontally and wraps seamlessly across the skybox bounds.
 *
 * @param group - Cloud container created by {@link createSkyClouds}.
 * @param deltaSeconds - Frame delta time in seconds.
 */
export function updateSkyClouds(group: THREE.Group, deltaSeconds: number): void {
  const limit = SCENE_CONFIG.cloudWrapX;
  for (const child of group.children) {
    child.position.x += SCENE_CONFIG.cloudDriftSpeed * deltaSeconds;
    if (child.position.x > limit) {
      child.position.x = -limit;
    }
  }
}
