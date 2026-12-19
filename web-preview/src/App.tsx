import { useCallback, useState } from "react";
import { TreeCanvas } from "./components/TreeCanvas";
import { ViewerHud } from "./components/ViewerHud";
import type { ModelStats } from "./types/ModelStats";
import { ViewerStatus } from "./types/ViewerStatus";
import "./App.css";

/**
 * Root viewer component coordinating the Three.js canvas and HUD controls.
 */
export function App() {
  const [status, setStatus] = useState<ViewerStatus>(ViewerStatus.Loading);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<ModelStats | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  const handleLoaded = useCallback((loadedStats: ModelStats) => {
    setStats(loadedStats);
    setErrorMessage(null);
    setStatus(ViewerStatus.Ready);
  }, []);

  const handleError = useCallback((message: string) => {
    setErrorMessage(message);
    setStatus(ViewerStatus.Error);
  }, []);

  return (
    <main className="viewer-shell">
      <TreeCanvas
        autoRotate={autoRotate}
        showGrid={showGrid}
        wireframe={wireframe}
        resetToken={resetToken}
        onLoaded={handleLoaded}
        onError={handleError}
      />
      <ViewerHud
        status={status}
        errorMessage={errorMessage}
        stats={stats}
        autoRotate={autoRotate}
        showGrid={showGrid}
        wireframe={wireframe}
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        onToggleWireframe={() => setWireframe((prev) => !prev)}
        onResetCamera={() => setResetToken((prev) => prev + 1)}
      />
    </main>
  );
}

export default App;
