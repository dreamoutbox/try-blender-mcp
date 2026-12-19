//! Minimal mouse-drag orbit and scroll-zoom camera controller with `R` reset.

use bevy::{
    input::mouse::{MouseMotion, MouseScrollUnit, MouseWheel},
    prelude::*,
};

use crate::config::{
    AUTO_ORBIT_SPEED_RAD, INITIAL_PITCH_RAD, INITIAL_RADIUS, INITIAL_TARGET, INITIAL_YAW_RAD,
    MAX_PITCH_RAD, MAX_RADIUS, MIN_PITCH_RAD, MIN_RADIUS, ORBIT_SENSITIVITY, ZOOM_SENSITIVITY,
};

/// Spherical orbit parameters around a world-space target point.
#[derive(Component)]
pub struct OrbitCamera {
    pub target: Vec3,
    pub yaw: f32,
    pub pitch: f32,
    pub radius: f32,
    pub auto_orbit: bool,
}

impl Default for OrbitCamera {
    fn default() -> Self {
        Self {
            target: Vec3::new(INITIAL_TARGET.0, INITIAL_TARGET.1, INITIAL_TARGET.2),
            yaw: INITIAL_YAW_RAD,
            pitch: INITIAL_PITCH_RAD,
            radius: INITIAL_RADIUS,
            auto_orbit: false,
        }
    }
}

impl OrbitCamera {
    /// Computes the camera transform looking toward `self.target`.
    pub fn transform(&self) -> Transform {
        let cos_pitch = self.pitch.cos();
        let offset = Vec3::new(
            self.radius * cos_pitch * self.yaw.sin(),
            self.radius * self.pitch.sin(),
            self.radius * cos_pitch * self.yaw.cos(),
        );
        Transform::from_translation(self.target + offset).looking_at(self.target, Vec3::Y)
    }

    /// Resets spherical coordinates to the default hero framing while keeping `auto_orbit`.
    pub fn reset_view(&mut self) {
        let auto_orbit = self.auto_orbit;
        *self = Self::default();
        self.auto_orbit = auto_orbit;
    }
}

/// Updates the orbit camera from auto-orbit, pointer drag, and scroll wheel input.
/// View reset (`R`) is routed via `viewer_commands` so focus never blocks keyboard shortcuts.
pub fn update_orbit_camera(
    time: Res<Time>,
    mouse_buttons: Res<ButtonInput<MouseButton>>,
    mut motion_reader: MessageReader<MouseMotion>,
    mut wheel_reader: MessageReader<MouseWheel>,
    mut query: Query<(&mut OrbitCamera, &mut Transform)>,
) {
    let mut delta = Vec2::ZERO;
    for event in motion_reader.read() {
        delta += event.delta;
    }

    let mut zoom = 0.0;
    for event in wheel_reader.read() {
        zoom += match event.unit {
            MouseScrollUnit::Line => event.y * ZOOM_SENSITIVITY,
            MouseScrollUnit::Pixel => event.y * 0.01 * ZOOM_SENSITIVITY,
        };
    }

    let dragging = mouse_buttons.pressed(MouseButton::Left);

    for (mut orbit, mut transform) in &mut query {
        let mut changed = false;

        if dragging && delta != Vec2::ZERO {
            orbit.yaw -= delta.x * ORBIT_SENSITIVITY;
            orbit.pitch =
                (orbit.pitch + delta.y * ORBIT_SENSITIVITY).clamp(MIN_PITCH_RAD, MAX_PITCH_RAD);
            changed = true;
        } else if orbit.auto_orbit {
            orbit.yaw += AUTO_ORBIT_SPEED_RAD * time.delta_secs();
            changed = true;
        }
        if zoom != 0.0 {
            orbit.radius = (orbit.radius - zoom).clamp(MIN_RADIUS, MAX_RADIUS);
            changed = true;
        }

        if changed {
            *transform = orbit.transform();
        }
    }
}
