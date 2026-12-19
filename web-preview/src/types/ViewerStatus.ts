/**
 * Closed set of lifecycle states for the 3D model viewer.
 * Implemented as a const object to satisfy TypeScript `erasableSyntaxOnly`.
 */
export const ViewerStatus = {
  Loading: "loading",
  Ready: "ready",
  Error: "error",
} as const;

export type ViewerStatus = (typeof ViewerStatus)[keyof typeof ViewerStatus];
