//! Thread-safe command queue allowing the HTML overlay to control the Bevy scene directly.

use std::sync::Mutex;

use wasm_bindgen::prelude::*;

use crate::playback_speed::PlaybackSpeed;

/// Actions sent from clickable HTML HUD controls into the Bevy ECS update loop.
#[derive(Debug, Clone, Copy)]
pub enum ViewerCommand {
    TogglePlay,
    SetSpeed(PlaybackSpeed),
    ToggleOrbit,
    ToggleGrid,
    ResetView,
}

static COMMAND_QUEUE: Mutex<Vec<ViewerCommand>> = Mutex::new(Vec::new());

/// Drains all pending HUD commands queued since the previous frame.
pub fn drain_commands() -> Vec<ViewerCommand> {
    let Ok(mut queue) = COMMAND_QUEUE.lock() else {
        return Vec::new();
    };
    std::mem::take(&mut *queue)
}

fn push_command(command: ViewerCommand) {
    if let Ok(mut queue) = COMMAND_QUEUE.lock() {
        queue.push(command);
    }
}

/// Toggles animation playback between playing and paused.
#[wasm_bindgen]
pub fn toggle_play() {
    push_command(ViewerCommand::TogglePlay);
}

/// Sets animation playback speed (`0.5`, `1.0`, or `2.0`).
#[wasm_bindgen]
pub fn set_speed(factor: f32) {
    let speed = if factor <= 0.6 {
        PlaybackSpeed::Half
    } else if factor >= 1.5 {
        PlaybackSpeed::Double
    } else {
        PlaybackSpeed::Normal
    };
    push_command(ViewerCommand::SetSpeed(speed));
}

/// Toggles gentle turntable auto-orbit rotation around the Skyblock island.
#[wasm_bindgen]
pub fn toggle_orbit() {
    push_command(ViewerCommand::ToggleOrbit);
}

/// Toggles visibility of the 1-block reference grid.
#[wasm_bindgen]
pub fn toggle_grid() {
    push_command(ViewerCommand::ToggleGrid);
}

/// Resets the orbit camera back to the default hero framing.
#[wasm_bindgen]
pub fn reset_view() {
    push_command(ViewerCommand::ResetView);
}
