//! Allowed animation playback speed multipliers for the Skyblock viewer.

/// Discrete playback speeds controlled via `viewer_commands`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum PlaybackSpeed {
    Half,
    #[default]
    Normal,
    Double,
}

impl PlaybackSpeed {
    /// Returns the numeric multiplier applied to `ActiveAnimation::set_speed`.
    pub fn factor(self) -> f32 {
        match self {
            Self::Half => 0.5,
            Self::Normal => 1.0,
            Self::Double => 2.0,
        }
    }
}
