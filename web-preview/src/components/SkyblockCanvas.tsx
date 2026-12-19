import { useEffect, useRef } from "react";
import { SkyblockSceneController } from "../scene/SkyblockSceneController";
import type { AnimationPhase } from "../types/AnimationPhase";
import type { ModelStats } from "../types/ModelStats";
import type { PlaybackSpeed } from "../types/PlaybackSpeed";

interface SkyblockCanvasProps {
  playing: boolean;
  speed: PlaybackSpeed;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  resetToken: number;
  onLoaded: (stats: ModelStats) => void;
  onPhaseChange: (phase: AnimationPhase) => void;
  onError: (message: string) => void;
}

/**
 * React wrapper that mounts and synchronizes the animated Skyblock Three.js viewport.
 */
export function SkyblockCanvas({
  playing,
  speed,
  autoRotate,
  showGrid,
  wireframe,
  resetToken,
  onLoaded,
  onPhaseChange,
  onError,
}: SkyblockCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SkyblockSceneController | null>(null);
  const callbacksRef = useRef({ onLoaded, onPhaseChange, onError });

  useEffect(() => {
    callbacksRef.current = { onLoaded, onPhaseChange, onError };
  }, [onLoaded, onPhaseChange, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }

    const controller = new SkyblockSceneController(container, {
      onLoaded: (stats) => callbacksRef.current.onLoaded(stats),
      onPhaseChange: (phase) => callbacksRef.current.onPhaseChange(phase),
      onError: (message) => callbacksRef.current.onError(message),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setPlaying(playing);
  }, [playing]);

  useEffect(() => {
    controllerRef.current?.setPlaybackSpeed(speed);
  }, [speed]);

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
