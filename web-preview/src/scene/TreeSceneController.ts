import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ModelStats } from "../types/ModelStats";
import { SCENE_CONFIG } from "./SceneConfig";
import { prepareVoxelModel } from "./prepareVoxelModel";

/**
 * Callbacks notified by {@link TreeSceneController} during model loading.
 */
export interface TreeSceneCallbacks {
  onLoaded: (stats: ModelStats) => void;
  onError: (message: string) => void;
}

/**
 * Manages the Three.js scene, camera, lighting, orbit controls, and glTF tree asset.
 *
 * Example:
 * ```ts
 * const controller = new TreeSceneController(container, { onLoaded, onError });
 * controller.setAutoRotate(true);
 * controller.dispose();
 * ```
 */
export class TreeSceneController {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly gridHelper: THREE.GridHelper;
  private readonly resizeObserver: ResizeObserver;
  private loadedModel: THREE.Object3D | null = null;
  private animationFrameId: number | null = null;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: TreeSceneCallbacks) {
    this.container = container;
    this.scene = this.createScene();
    this.camera = this.createCamera();
    this.renderer = this.createRenderer();
    this.controls = this.createControls();
    this.gridHelper = this.createEnvironment();

    container.appendChild(this.renderer.domElement);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.handleResize();

    this.loadTreeModel(callbacks);
    this.startLoop();
  }

  /** Enables or disables smooth camera turntable rotation around the tree. */
  public setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
  }

  /** Shows or hides the 1-block ground grid overlay. */
  public setGridVisible(visible: boolean): void {
    this.gridHelper.visible = visible;
  }

  /** Toggles wireframe shading across every material on the loaded tree. */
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
    controls.autoRotate = true;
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

    const groundGeometry = new THREE.PlaneGeometry(SCENE_CONFIG.groundSize, SCENE_CONFIG.groundSize);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: SCENE_CONFIG.groundColor,
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(
      SCENE_CONFIG.gridSize,
      SCENE_CONFIG.gridDivisions,
      SCENE_CONFIG.gridCenterColor,
      SCENE_CONFIG.gridLineColor,
    );
    grid.position.y = 0.005;
    this.scene.add(grid);
    return grid;
  }

  private loadTreeModel(callbacks: TreeSceneCallbacks): void {
    const loader = new GLTFLoader();
    loader.load(
      SCENE_CONFIG.modelUrl,
      (gltf) => {
        if (this.disposed) {
          return;
        }
        const model = gltf.scene;
        const stats = prepareVoxelModel(model);
        this.loadedModel = model;
        this.scene.add(model);
        callbacks.onLoaded(stats);
      },
      undefined,
      (error) => {
        if (this.disposed) {
          return;
        }
        const message = error instanceof Error ? error.message : "Failed to load minecraft-tree.glb";
        callbacks.onError(message);
      },
    );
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
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.animationFrameId = requestAnimationFrame(tick);
    };
    this.animationFrameId = requestAnimationFrame(tick);
  }
}
