import type { ModelStats } from "../types/ModelStats";
import { ViewerStatus } from "../types/ViewerStatus";

interface ViewerHudProps {
  status: ViewerStatus;
  errorMessage: string | null;
  stats: ModelStats | null;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  onToggleAutoRotate: () => void;
  onToggleGrid: () => void;
  onToggleWireframe: () => void;
  onResetCamera: () => void;
}

/**
 * Compact overlay displaying model status, viewport toggles, and mesh statistics.
 */
export function ViewerHud({
  status,
  errorMessage,
  stats,
  autoRotate,
  showGrid,
  wireframe,
  onToggleAutoRotate,
  onToggleGrid,
  onToggleWireframe,
  onResetCamera,
}: ViewerHudProps) {
  return (
    <div className="hud-layer">
      <header className="hud-card hud-header">
        <div>
          <h1 className="hud-title">Minecraft Oak Tree</h1>
          <p className="hud-subtitle">Blender 5.3 voxel model via glTF 2.0</p>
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

      {status === ViewerStatus.Loading && (
        <div className="hud-card hud-banner" role="status">
          Loading model...
        </div>
      )}

      {status === ViewerStatus.Error && (
        <div className="hud-card hud-banner hud-error" role="alert">
          {errorMessage ?? "Unable to load 3D model."}
        </div>
      )}

      <footer className="hud-card hud-controls">
        <button
          type="button"
          className={autoRotate ? "control-btn active" : "control-btn"}
          onClick={onToggleAutoRotate}
        >
          Auto-Rotate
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
    </div>
  );
}
