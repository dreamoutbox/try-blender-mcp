import { useCallback, useEffect, useState } from "react";
import { SkyblockCanvas } from "./components/SkyblockCanvas";
import { ViewerHud } from "./components/ViewerHud";
import { AnimationPhase } from "./types/AnimationPhase";
import type { ModelStats } from "./types/ModelStats";
import { PLAYBACK_SPEED_OPTIONS, PlaybackSpeed } from "./types/PlaybackSpeed";
import { ViewerStatus } from "./types/ViewerStatus";
import "./App.css";

const HUD_TOGGLE_KEY = "h";

/**
 * Root viewer component coordinating the animated Skyblock canvas and HUD controls.
 */
export function App() {
  const [status, setStatus] = useState<ViewerStatus>(ViewerStatus.Loading);
  const [phase, setPhase] = useState<AnimationPhase>(AnimationPhase.Mining);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<ModelStats | null>(null);
  const [hudVisible, setHudVisible] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(PlaybackSpeed.Normal);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  const toggleHud = useCallback(() => {
    setHudVisible((prev) => !prev);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (event.key.toLowerCase() === HUD_TOGGLE_KEY) {
        toggleHud();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleHud]);

  const handleLoaded = useCallback((loadedStats: ModelStats) => {
    setStats(loadedStats);
    setErrorMessage(null);
    setStatus(ViewerStatus.Ready);
  }, []);

  const handleError = useCallback((message: string) => {
    setErrorMessage(message);
    setStatus(ViewerStatus.Error);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setSpeed((current) => {
      const index = PLAYBACK_SPEED_OPTIONS.indexOf(current);
      const nextIndex = (index + 1) % PLAYBACK_SPEED_OPTIONS.length;
      return PLAYBACK_SPEED_OPTIONS[nextIndex];
    });
  }, []);

  return (
    <main className="viewer-shell">
      <SkyblockCanvas
        playing={playing}
        speed={speed}
        autoRotate={autoRotate}
        showGrid={showGrid}
        wireframe={wireframe}
        resetToken={resetToken}
        onLoaded={handleLoaded}
        onPhaseChange={setPhase}
        onError={handleError}
      />
      <ViewerHud
        status={status}
        phase={phase}
        errorMessage={errorMessage}
        stats={stats}
        hudVisible={hudVisible}
        toggleKeyLabel={HUD_TOGGLE_KEY.toUpperCase()}
        playing={playing}
        speed={speed}
        autoRotate={autoRotate}
        showGrid={showGrid}
        wireframe={wireframe}
        onToggleHud={toggleHud}
        onTogglePlaying={() => setPlaying((prev) => !prev)}
        onCycleSpeed={handleCycleSpeed}
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        onToggleWireframe={() => setWireframe((prev) => !prev)}
        onResetCamera={() => setResetToken((prev) => prev + 1)}
      />
    </main>
  );
}

export default App;
