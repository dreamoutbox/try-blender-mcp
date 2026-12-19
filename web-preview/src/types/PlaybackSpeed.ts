/**
 * Allowed animation playback speeds for the Skyblock viewer.
 */
export const PlaybackSpeed = {
  Half: 0.5,
  Normal: 1,
  Double: 2,
} as const;

export type PlaybackSpeed = (typeof PlaybackSpeed)[keyof typeof PlaybackSpeed];

export const PLAYBACK_SPEED_OPTIONS: readonly PlaybackSpeed[] = [
  PlaybackSpeed.Half,
  PlaybackSpeed.Normal,
  PlaybackSpeed.Double,
];
