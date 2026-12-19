//! Library entrypoint for compiling the Skyblock Bevy viewer to WebAssembly.

mod config;
mod orbit_camera;
mod playback_speed;
mod playback_state;
mod sky_clouds;
mod skyblock_scene;
mod stone_chips;
mod viewer_commands;

use bevy::{
    asset::AssetMetaCheck,
    prelude::*,
    window::{PresentMode, WindowResolution},
};
use wasm_bindgen::prelude::*;

use crate::config::{AMBIENT_BRIGHTNESS, CANVAS_SELECTOR, SKY_COLOR_RGB};
use crate::orbit_camera::update_orbit_camera;
use crate::playback_state::PlaybackState;
use crate::sky_clouds::{drift_sky_clouds, spawn_sky_clouds};
use crate::skyblock_scene::{
    draw_block_grid, handle_playback_shortcuts, setup_skyblock_scene, spawn_loaded_skyblock,
    update_scene_effects,
};
use crate::stone_chips::{setup_stone_chips, trigger_strike_chips, update_stone_chips};

/// Builds and runs the Bevy application mounted onto `#bevy-canvas`.
#[wasm_bindgen(start)]
pub fn start_app() {
    console_error_panic_hook::set_once();

    App::new()
        .insert_resource(ClearColor(Color::srgb(
            SKY_COLOR_RGB.0,
            SKY_COLOR_RGB.1,
            SKY_COLOR_RGB.2,
        )))
        .insert_resource(GlobalAmbientLight {
            color: Color::srgb(0.90, 0.96, 1.0),
            brightness: AMBIENT_BRIGHTNESS,
            ..default()
        })
        .init_resource::<PlaybackState>()
        .add_plugins(
            DefaultPlugins
                .set(AssetPlugin {
                    // Skip .meta sidecar fetches so static hosts like GitHub Pages do not log 404s.
                    meta_check: AssetMetaCheck::Never,
                    ..default()
                })
                .set(ImagePlugin::default_nearest())
                .set(WindowPlugin {
                    primary_window: Some(Window {
                        title: "Minecraft Skyblock — Rust Bevy WASM".into(),
                        canvas: Some(CANVAS_SELECTOR.into()),
                        fit_canvas_to_parent: true,
                        prevent_default_event_handling: false,
                        present_mode: PresentMode::AutoVsync,
                        resolution: WindowResolution::new(1280, 720),
                        ..default()
                    }),
                    ..default()
                }),
        )
        .add_systems(
            Startup,
            (setup_skyblock_scene, spawn_sky_clouds, setup_stone_chips),
        )
        .add_systems(
            Update,
            (
                spawn_loaded_skyblock,
                handle_playback_shortcuts,
                update_orbit_camera,
                drift_sky_clouds,
                update_scene_effects,
                trigger_strike_chips,
                update_stone_chips,
                draw_block_grid,
            ),
        )
        .run();
}
