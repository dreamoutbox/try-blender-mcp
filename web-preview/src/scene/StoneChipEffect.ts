import * as THREE from "three";

interface ChipParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
  maxLife: number;
}

const MAX_CHIPS = 28;
const GRAVITY = -16.0;
const CHIP_SIZE = 0.14;
const CHIP_COLORS = [0x787878, 0x8f8f8f, 0xa8a8a8, 0x616161] as const;

/**
 * Manages blocky stone debris chips that burst out whenever Steve's pickaxe hits stone.
 */
export class StoneChipEffect {
  public readonly group: THREE.Group;
  private readonly geometry: THREE.BoxGeometry;
  private readonly materials: THREE.MeshStandardMaterial[];
  private readonly active: ChipParticle[] = [];

  constructor() {
    this.group = new THREE.Group();
    this.geometry = new THREE.BoxGeometry(CHIP_SIZE, CHIP_SIZE, CHIP_SIZE);
    this.materials = CHIP_COLORS.map(
      (color) =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.95,
          metalness: 0.0,
        }),
    );
  }

  /**
   * Emits a burst of tumbling stone chips centered near the mined block.
   *
   * @param origin - World-space center of the stone block.
   * @param count - Number of debris chips to emit.
   */
  public burst(origin: THREE.Vector3, count: number): void {
    for (let i = 0; i < count; i += 1) {
      if (this.active.length >= MAX_CHIPS) {
        this.removeOldest();
      }
      const material = this.materials[i % this.materials.length];
      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.65,
        origin.y + (Math.random() - 0.3) * 0.55,
        origin.z + 0.35 + Math.random() * 0.25,
      );
      mesh.castShadow = true;
      this.group.add(mesh);

      this.active.push({
        mesh,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 4.2,
          2.6 + Math.random() * 3.4,
          1.4 + Math.random() * 3.2,
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
        ),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  /** Updates active particle positions, rotation, gravity, and fade-out scale. */
  public update(deltaSeconds: number): void {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const chip = this.active[i];
      chip.life += deltaSeconds;
      if (chip.life >= chip.maxLife) {
        this.group.remove(chip.mesh);
        this.active.splice(i, 1);
        continue;
      }
      chip.velocity.y += GRAVITY * deltaSeconds;
      chip.mesh.position.addScaledVector(chip.velocity, deltaSeconds);
      chip.mesh.rotation.x += chip.spin.x * deltaSeconds;
      chip.mesh.rotation.y += chip.spin.y * deltaSeconds;
      chip.mesh.rotation.z += chip.spin.z * deltaSeconds;
      const remaining = 1 - chip.life / chip.maxLife;
      chip.mesh.scale.setScalar(Math.max(0.01, remaining));
    }
  }

  /** Releases shared geometry and material GPU resources. */
  public dispose(): void {
    this.active.length = 0;
    this.group.clear();
    this.geometry.dispose();
    for (const material of this.materials) {
      material.dispose();
    }
  }

  private removeOldest(): void {
    const oldest = this.active.shift();
    if (oldest !== undefined) {
      this.group.remove(oldest.mesh);
    }
  }
}
