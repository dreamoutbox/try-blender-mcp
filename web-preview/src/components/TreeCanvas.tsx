import { useEffect, useRef } from "react";
import { TreeSceneController } from "../scene/TreeSceneController";
import type { ModelStats } from "../types/ModelStats";

interface TreeCanvasProps {
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  resetToken: number;
  onLoaded: (stats: ModelStats) => void;
  onError: (message: string) => void;
}

/**
 * React wrapper that mounts and synchronizes the Three.js Minecraft tree viewport.
 */
export function TreeCanvas({
  autoRotate,
  showGrid,
  wireframe,
  resetToken,
  onLoaded,
  onError,
}: TreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TreeSceneController | null>(null);
  const callbacksRef = useRef({ onLoaded, onError });

  useEffect(() => {
    callbacksRef.current = { onLoaded, onError };
  }, [onLoaded, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }

    const controller = new TreeSceneController(container, {
      onLoaded: (stats) => callbacksRef.current.onLoaded(stats),
      onError: (message) => callbacksRef.current.onError(message),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    controllerRef.current?.setGridVisible(showGrid);
  }, [showGrid]);

  useEffect(() => {
    controllerRef.current?.setWireframe(wireframe);
  }, [wireframe]);

  useEffect(() => {
    if (resetToken > 0) {
      controllerRef.current?.resetCamera();
    }
  }, [resetToken]);

  return <div ref={containerRef} className="viewer-canvas" />;
}
