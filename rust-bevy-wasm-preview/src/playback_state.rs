//! Runtime playback state shared across animation, particle, and environment systems.

use bevy::prelude::Resource;

use crate::playback_speed::PlaybackSpeed;

/// Tracks user-controlled animation playback state and loop timing.
#[derive(Resource)]
pub struct PlaybackState {
    pub playing: bool,
    pub speed: PlaybackSpeed,
    pub show_grid: bool,
    pub elapsed_secs: f32,
    pub loop_time: f32,
    pub prev_loop_time: f32,
}

impl Default for PlaybackState {
    fn default() -> Self {
        Self {
            playing: true,
            speed: PlaybackSpeed::Normal,
            show_grid: false,
            elapsed_secs: 0.0,
            loop_time: 0.0,
            prev_loop_time: 0.0,
        }
    }
}
