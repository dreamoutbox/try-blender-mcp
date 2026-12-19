/**
 * Named stages of Steve's 10-second Skyblock animation loop.
 */
export const AnimationPhase = {
  Mining: "Mining stone",
  WalkingToChest: "Walking around island",
  InspectingTree: "Checking oak tree",
  Returning: "Returning to generator",
} as const;

export type AnimationPhase = (typeof AnimationPhase)[keyof typeof AnimationPhase];

/**
 * Resolves the human-readable phase label for a given playback time inside the loop.
 *
 * @param loopSeconds - Current elapsed time inside the loop (0 to duration).
 * @param fps - Animation frame rate used when authoring the Blender timeline.
 */
export function resolveAnimationPhase(loopSeconds: number, fps: number): AnimationPhase {
  const frame = loopSeconds * fps;
  if (frame < 58) {
    return AnimationPhase.Mining;
  }
  if (frame < 148) {
    return AnimationPhase.WalkingToChest;
  }
  if (frame < 172) {
    return AnimationPhase.InspectingTree;
  }
  return AnimationPhase.Returning;
}
