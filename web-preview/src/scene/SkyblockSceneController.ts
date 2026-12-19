import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AnimationPhase, resolveAnimationPhase } from "../types/AnimationPhase";
import type { ModelStats } from "../types/ModelStats";
import { PlaybackSpeed } from "../types/PlaybackSpeed";
import { SCENE_CONFIG } from "./SceneConfig";
import { StoneChipEffect } from "./StoneChipEffect";
import { createSkyClouds, updateSkyClouds } from "./createSkyClouds";
import { prepareVoxelModel } from "./prepareVoxelModel";

export interface SkyblockSceneCallbacks {
  onLoaded: (stats: ModelStats) => void;
  onPhaseChange: (phase: AnimationPhase) => void;
  onError: (message: string) => void;
}

/**
 * Manages the floating Minecraft Skyblock Three.js scene, synchronized glTF animation mixer,
 * drifting voxel clouds, lava/water motion, and pickaxe stone chip particle bursts.
 */
export class SkyblockSceneController {
  private readonly container: HTMLElement;
  private readonly callbacks: SkyblockSceneCallbacks;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly gridHelper: THREE.GridHelper;
  private readonly clouds: THREE.Group;
  private readonly stoneChips: StoneChipEffect;
  private readonly stoneOrigin: THREE.Vector3;
  private readonly resizeObserver: ResizeObserver;
  private readonly clock = new THREE.Clock();

  private loadedModel: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private actions: THREE.AnimationAction[] = [];
  private loopDuration = 10.0;
  private prevLoopTime = 0;
  private currentPhase: AnimationPhase = AnimationPhase.Mining;
  private lavaMaterials: THREE.MeshStandardMaterial[] = [];
  private waterTextures: THREE.Texture[] = [];
  private isPlaying = true;
  private playbackSpeed: PlaybackSpeed = PlaybackSpeed.Normal;
  private elapsedSeconds = 0;
  private animationFrameId: number | null = null;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SkyblockSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.scene = this.createScene();
    this.camera = this.createCamera();
    this.renderer = this.createRenderer();
    this.controls = this.createControls();
    this.gridHelper = this.createEnvironment();
    this.clouds = createSkyClouds();
    this.scene.add(this.clouds);

    this.stoneChips = new StoneChipEffect();
    this.scene.add(this.stoneChips.group);
    const [sx, sy, sz] = SCENE_CONFIG.stoneCenter;
    this.stoneOrigin = new THREE.Vector3(sx, sy, sz);

    container.appendChild(this.renderer.domElement);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.handleResize();

    this.loadSkyblockModel();
    this.startLoop();
  }

  /** Pauses or resumes Steve's animation loop and chip effects. */
  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    if (this.mixer !== null) {
      this.mixer.timeScale = playing ? this.playbackSpeed : 0;
    }
  }

  /** Updates the animation playback speed multiplier. */
  public setPlaybackSpeed(speed: PlaybackSpeed): void {
    this.playbackSpeed = speed;
    if (this.mixer !== null && this.isPlaying) {
      this.mixer.timeScale = speed;
    }
  }

  /** Enables or disables gentle turntable camera rotation. */
  public setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
  }

  /** Shows or hides the 1-block reference grid at island top level. */
  public setGridVisible(visible: boolean): void {
    this.gridHelper.visible = visible;
  }

  /** Toggles wireframe shading across all meshes in the loaded Skyblock scene. */
  public setWireframe(enabled: boolean): void {
    if (this.loadedModel === null) {
      return;
    }
    this.loadedModel.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) {
        return;
      }
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        if (material instanceof THREE.MeshStandardMaterial) {
          material.wireframe = enabled;
        }
      }
    });
  }

  /** Restores camera position and target to the default hero framing. */
  public resetCamera(): void {
    const [cx, cy, cz] = SCENE_CONFIG.initialCameraPosition;
    const [tx, ty, tz] = SCENE_CONFIG.initialTarget;
    this.camera.position.set(cx, cy, cz);
    this.controls.target.set(tx, ty, tz);
    this.controls.update();
  }

  /** Stops rendering, disconnects observers, and releases GPU resources. */
  public dispose(): void {
    this.disposed = true;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.stoneChips.dispose();
    this.mixer?.stopAllAction();
    this.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) {
        return;
      }
      node.geometry.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        material.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private createScene(): THREE.Scene {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SCENE_CONFIG.skyColor);
    scene.fog = new THREE.Fog(SCENE_CONFIG.fogColor, SCENE_CONFIG.fogNear, SCENE_CONFIG.fogFar);
    return scene;
  }

  private createCamera(): THREE.PerspectiveCamera {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(
      SCENE_CONFIG.cameraFov,
      width / height,
      SCENE_CONFIG.cameraNear,
      SCENE_CONFIG.cameraFar,
    );
    const [x, y, z] = SCENE_CONFIG.initialCameraPosition;
    camera.position.set(x, y, z);
    return camera;
  }

  private createRenderer(): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = SCENE_CONFIG.toneMappingExposure;
    return renderer;
  }

  private createControls(): OrbitControls {
    const controls = new OrbitControls(this.camera, this.renderer.domElement);
    const [tx, ty, tz] = SCENE_CONFIG.initialTarget;
    controls.target.set(tx, ty, tz);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = SCENE_CONFIG.minDistance;
    controls.maxDistance = SCENE_CONFIG.maxDistance;
    controls.maxPolarAngle = SCENE_CONFIG.maxPolarAngle;
    controls.autoRotate = false;
    controls.autoRotateSpeed = SCENE_CONFIG.autoRotateSpeed;
    controls.update();
    return controls;
  }

  private createEnvironment(): THREE.GridHelper {
    const hemiLight = new THREE.HemisphereLight(
      SCENE_CONFIG.hemisphereSkyColor,
      SCENE_CONFIG.hemisphereGroundColor,
      SCENE_CONFIG.hemisphereIntensity,
    );
    this.scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(SCENE_CONFIG.sunColor, SCENE_CONFIG.sunIntensity);
    const [sx, sy, sz] = SCENE_CONFIG.sunPosition;
    sunLight.position.set(sx, sy, sz);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(SCENE_CONFIG.shadowMapSize, SCENE_CONFIG.shadowMapSize);
    sunLight.shadow.camera.left = -SCENE_CONFIG.shadowBounds;
    sunLight.shadow.camera.right = SCENE_CONFIG.shadowBounds;
    sunLight.shadow.camera.top = SCENE_CONFIG.shadowBounds;
    sunLight.shadow.camera.bottom = -SCENE_CONFIG.shadowBounds;
    this.scene.add(sunLight);

    const grid = new THREE.GridHelper(
      SCENE_CONFIG.gridSize,
      SCENE_CONFIG.gridDivisions,
      SCENE_CONFIG.gridCenterColor,
      SCENE_CONFIG.gridLineColor,
    );
    grid.position.y = 0.006;
    grid.visible = false;
    this.scene.add(grid);
    return grid;
  }

  private loadSkyblockModel(): void {
    const loader = new GLTFLoader();
    loader.load(
      SCENE_CONFIG.modelUrl,
      (gltf) => {
        if (this.disposed) {
          return;
        }
        const model = gltf.scene;
        const prepared = prepareVoxelModel(model);
        this.loadedModel = model;
        this.lavaMaterials = prepared.lavaMaterials;
        this.waterTextures = prepared.waterTextures;
        this.scene.add(model);

        this.setupAnimations(model, gltf.animations);
        this.callbacks.onLoaded(prepared.stats);
        this.callbacks.onPhaseChange(this.currentPhase);
      },
      undefined,
      (error) => {
        if (this.disposed) {
          return;
        }
        const message =
          error instanceof Error ? error.message : "Failed to load skyblock-scene.glb";
        this.callbacks.onError(message);
      },
    );
  }

  private setupAnimations(model: THREE.Object3D, clips: THREE.AnimationClip[]): void {
    if (clips.length === 0) {
      return;
    }
    const mixer = new THREE.AnimationMixer(model);
    let maxDuration = 0;
    this.actions = clips.map((clip) => {
      maxDuration = Math.max(maxDuration, clip.duration);
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.play();
      return action;
    });
    this.loopDuration = Math.max(maxDuration, 0.001);
    mixer.timeScale = this.isPlaying ? this.playbackSpeed : 0;
    this.mixer = mixer;
  }

  private updateEffects(deltaSeconds: number): void {
    updateSkyClouds(this.clouds, deltaSeconds);

    const effectiveDelta = this.isPlaying ? deltaSeconds * this.playbackSpeed : 0;
    this.elapsedSeconds += effectiveDelta;

    const pulse =
      SCENE_CONFIG.lavaBaseEmissive +
      Math.sin(this.elapsedSeconds * SCENE_CONFIG.lavaPulseSpeed) * SCENE_CONFIG.lavaPulseAmplitude;
    for (const mat of this.lavaMaterials) {
      mat.emissiveIntensity = pulse;
    }
    for (const texture of this.waterTextures) {
      texture.offset.x = (this.elapsedSeconds * SCENE_CONFIG.waterScrollSpeed) % 1;
    }

    this.stoneChips.update(effectiveDelta);

    if (this.actions.length === 0) {
      return;
    }
    const currentLoopTime = this.actions[0].time % this.loopDuration;
    this.checkStrikeBursts(this.prevLoopTime, currentLoopTime);
    this.prevLoopTime = currentLoopTime;

    const phase = resolveAnimationPhase(currentLoopTime, SCENE_CONFIG.animationFps);
    if (phase !== this.currentPhase) {
      this.currentPhase = phase;
      this.callbacks.onPhaseChange(phase);
    }
  }

  private checkStrikeBursts(prevTime: number, currentTime: number): void {
    if (!this.isPlaying) {
      return;
    }
    for (const strikeFrame of SCENE_CONFIG.strikeFrames) {
      const strikeTime = strikeFrame / SCENE_CONFIG.animationFps;
      const crossed =
        prevTime <= currentTime
          ? prevTime < strikeTime && currentTime >= strikeTime
          : prevTime < strikeTime || currentTime >= strikeTime;
      if (crossed) {
        const chipCount = strikeFrame === SCENE_CONFIG.breakFrame ? 14 : 6;
        this.stoneChips.burst(this.stoneOrigin, chipCount);
      }
    }
  }

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) {
        return;
      }
      const deltaSeconds = Math.min(this.clock.getDelta(), 0.05);
      this.mixer?.update(deltaSeconds);
      this.updateEffects(deltaSeconds);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
  }
}
