//! Allowed animation playback speed multipliers for the Skyblock viewer.

/// Discrete playback speeds cycled with the `[` and `]` keys.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum PlaybackSpeed {
    Half,
    #[default]
    Normal,
    Double,
}

impl PlaybackSpeed {
    /// Returns the numeric multiplier applied to `AnimationPlayer::set_speed`.
    pub fn factor(self) -> f32 {
        match self {
            Self::Half => 0.5,
            Self::Normal => 1.0,
            Self::Double => 2.0,
        }
    }

    /// Steps down to the next slower playback speed, clamping at `Half`.
    pub fn slower(self) -> Self {
        match self {
            Self::Double => Self::Normal,
            Self::Normal | Self::Half => Self::Half,
        }
    }

    /// Steps up to the next faster playback speed, clamping at `Double`.
    pub fn faster(self) -> Self {
        match self {
            Self::Half => Self::Normal,
            Self::Normal | Self::Double => Self::Double,
        }
    }
}
