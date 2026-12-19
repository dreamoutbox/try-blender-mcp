import type { AnimationPhase } from "../types/AnimationPhase";
import type { ModelStats } from "../types/ModelStats";
import { PLAYBACK_SPEED_OPTIONS, type PlaybackSpeed } from "../types/PlaybackSpeed";
import { ViewerStatus } from "../types/ViewerStatus";

interface ViewerHudProps {
  status: ViewerStatus;
  phase: AnimationPhase;
  errorMessage: string | null;
  stats: ModelStats | null;
  hudVisible: boolean;
  toggleKeyLabel: string;
  playing: boolean;
  speed: PlaybackSpeed;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  onToggleHud: () => void;
  onTogglePlaying: () => void;
  onCycleSpeed: () => void;
  onToggleAutoRotate: () => void;
  onToggleGrid: () => void;
  onToggleWireframe: () => void;
  onResetCamera: () => void;
}

/**
 * Compact overlay displaying Skyblock status, Steve's live activity, playback controls,
 * and a persistent bottom-right hint for toggling HUD visibility.
 */
export function ViewerHud({
  status,
  phase,
  errorMessage,
  stats,
  hudVisible,
  toggleKeyLabel,
  playing,
  speed,
  autoRotate,
  showGrid,
  wireframe,
  onToggleHud,
  onTogglePlaying,
  onCycleSpeed,
  onToggleAutoRotate,
  onToggleGrid,
  onToggleWireframe,
  onResetCamera,
}: ViewerHudProps) {
  return (
    <div className="hud-layer">
      {hudVisible && (
        <header className="hud-card hud-header">
          <div>
            <h1 className="hud-title">Minecraft Skyblock</h1>
            <p className="hud-subtitle">
              {status === ViewerStatus.Ready ? phase : "Blender 5.3 animated glTF 2.0 scene"}
            </p>
          </div>
          {stats !== null && (
            <dl className="stats-row">
              <div>
                <dt>Meshes</dt>
                <dd>{stats.meshCount}</dd>
              </div>
              <div>
                <dt>Triangles</dt>
                <dd>{stats.triangleCount}</dd>
              </div>
              <div>
                <dt>Size (m)</dt>
                <dd>
                  {stats.width} x {stats.height} x {stats.depth}
                </dd>
              </div>
            </dl>
          )}
        </header>
      )}

      {status === ViewerStatus.Loading && (
        <div className="hud-card hud-banner" role="status">
          Loading Skyblock scene...
        </div>
      )}

      {status === ViewerStatus.Error && (
        <div className="hud-card hud-banner hud-error" role="alert">
          {errorMessage ?? "Unable to load 3D scene."}
        </div>
      )}

      {hudVisible && (
        <footer className="hud-card hud-controls">
          <button
            type="button"
            className={playing ? "control-btn active" : "control-btn"}
            onClick={onTogglePlaying}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className="control-btn"
            onClick={onCycleSpeed}
            title={`Options: ${PLAYBACK_SPEED_OPTIONS.join("x, ")}x`}
          >
            Speed: {speed}x
          </button>
          <button
            type="button"
            className={autoRotate ? "control-btn active" : "control-btn"}
            onClick={onToggleAutoRotate}
          >
            Orbit Camera
          </button>
          <button
            type="button"
            className={showGrid ? "control-btn active" : "control-btn"}
            onClick={onToggleGrid}
          >
            Block Grid
          </button>
          <button
            type="button"
            className={wireframe ? "control-btn active" : "control-btn"}
            onClick={onToggleWireframe}
          >
            Wireframe
          </button>
          <button type="button" className="control-btn" onClick={onResetCamera}>
            Reset View
          </button>
        </footer>
      )}

      <a className="viewer-link" href="../">
        Switch to Rust Bevy
      </a>

      <button type="button" className="hud-hint" onClick={onToggleHud}>
        Press <kbd>{toggleKeyLabel}</kbd> to {hudVisible ? "hide" : "show"} HUD
      </button>
    </div>
  );
}
