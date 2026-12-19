//! Shared constants for the floating Skyblock scene, camera, lighting, clouds, and animation timing.

pub const MODEL_ASSET_PATH: &str = "models/skyblock-scene.glb";
pub const CANVAS_SELECTOR: &str = "#bevy-canvas";

pub const SKY_COLOR_RGB: (f32, f32, f32) = (0.624, 0.816, 1.0);
pub const FOG_COLOR_RGB: (f32, f32, f32) = (0.796, 0.902, 1.0);
pub const FOG_START: f32 = 30.0;
pub const FOG_END: f32 = 95.0;

pub const INITIAL_TARGET: (f32, f32, f32) = (-0.2, 1.9, -0.2);
pub const INITIAL_YAW_RAD: f32 = 0.68;
pub const INITIAL_PITCH_RAD: f32 = 0.42;
pub const INITIAL_RADIUS: f32 = 18.8;
pub const MIN_RADIUS: f32 = 5.0;
pub const MAX_RADIUS: f32 = 42.0;
pub const MIN_PITCH_RAD: f32 = -0.35;
pub const MAX_PITCH_RAD: f32 = 1.48;
pub const ORBIT_SENSITIVITY: f32 = 0.0065;
pub const AUTO_ORBIT_SPEED_RAD: f32 = 0.25;
pub const ZOOM_SENSITIVITY: f32 = 0.9;

pub const AMBIENT_BRIGHTNESS: f32 = 200.0;
pub const SUN_ILLUMINANCE: f32 = 10_000.0;
pub const SUN_POSITION: (f32, f32, f32) = (11.0, 20.0, 14.0);

pub const ANIMATION_FPS: f32 = 30.0;
pub const LOOP_DURATION_SECS: f32 = 10.0;
/// Blender strike frames aligned with Steve's pickaxe impacts on GeneratedStone.
pub const STRIKE_FRAMES: [f32; 3] = [14.0, 32.0, 50.0];
pub const BREAK_FRAME: f32 = 50.0;
/// GeneratedStone center converted from Blender Z-up (-1, -1, 0.5) to Bevy Y-up.
pub const STONE_CENTER: (f32, f32, f32) = (-1.0, 0.5, 1.0);

pub const LAVA_BASE_EMISSIVE: f32 = 1.8;
pub const LAVA_PULSE_AMPLITUDE: f32 = 0.6;
pub const LAVA_PULSE_SPEED: f32 = 3.4;

pub const CLOUD_DRIFT_SPEED: f32 = 0.42;
pub const CLOUD_WRAP_X: f32 = 44.0;
pub const CLOUD_HEIGHT: f32 = 1.0;

pub const GRID_SIZE: i32 = 16;
pub const GRID_Y: f32 = 0.008;
