//! Blocky stone debris chips that burst from `GeneratedStone` on each pickaxe hit.

use bevy::prelude::*;

use crate::config::{ANIMATION_FPS, BREAK_FRAME, STONE_CENTER, STRIKE_FRAMES};
use crate::playback_state::PlaybackState;

const GRAVITY: f32 = -16.0;
const CHIP_SIZE: f32 = 0.14;
const CHIP_COLORS: [(f32, f32, f32); 4] = [
    (0.47, 0.47, 0.47),
    (0.56, 0.56, 0.56),
    (0.66, 0.66, 0.66),
    (0.38, 0.38, 0.38),
];

/// Active physics state for a single tumbling stone chip cube.
#[derive(Component)]
pub struct StoneChip {
    pub velocity: Vec3,
    pub spin: Vec3,
    pub age: f32,
    pub max_age: f32,
}

/// Shared mesh and gray palette materials reused across chip bursts.
#[derive(Resource)]
pub struct StoneChipAssets {
    pub mesh: Handle<Mesh>,
    pub materials: Vec<Handle<StandardMaterial>>,
    pub seed: u32,
}

/// Initializes shared stone chip geometry and material handles on startup.
pub fn setup_stone_chips(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    let mesh = meshes.add(Cuboid::new(CHIP_SIZE, CHIP_SIZE, CHIP_SIZE));
    let mat_handles = CHIP_COLORS
        .into_iter()
        .map(|(r, g, b)| {
            materials.add(StandardMaterial {
                base_color: Color::srgb(r, g, b),
                perceptual_roughness: 0.95,
                ..default()
            })
        })
        .collect();

    commands.insert_resource(StoneChipAssets {
        mesh,
        materials: mat_handles,
        seed: 17,
    });
}

/// Spawns chip bursts whenever playback crosses Steve's pickaxe impact timestamps.
pub fn trigger_strike_chips(
    mut commands: Commands,
    playback: Res<PlaybackState>,
    mut chip_assets: ResMut<StoneChipAssets>,
) {
    if !playback.playing {
        return;
    }

    let prev = playback.prev_loop_time;
    let curr = playback.loop_time;
    let origin = Vec3::new(STONE_CENTER.0, STONE_CENTER.1, STONE_CENTER.2);

    for frame in STRIKE_FRAMES {
        let strike_secs = frame / ANIMATION_FPS;
        let crossed = if prev <= curr {
            prev < strike_secs && curr >= strike_secs
        } else {
            prev < strike_secs || curr >= strike_secs
        };
        if !crossed {
            continue;
        }
        let count = if (frame - BREAK_FRAME).abs() < 0.01 { 14 } else { 6 };
        spawn_burst(&mut commands, &mut chip_assets, origin, count);
    }
}

/// Integrates chip velocity, gravity, spin, and shrink-out lifetime.
pub fn update_stone_chips(
    mut commands: Commands,
    time: Res<Time>,
    playback: Res<PlaybackState>,
    mut query: Query<(Entity, &mut Transform, &mut StoneChip)>,
) {
    if !playback.playing {
        return;
    }
    let dt = time.delta_secs().min(0.05) * playback.speed.factor();
    for (entity, mut transform, mut chip) in &mut query {
        chip.age += dt;
        if chip.age >= chip.max_age {
            commands.entity(entity).despawn();
            continue;
        }
        chip.velocity.y += GRAVITY * dt;
        transform.translation += chip.velocity * dt;
        transform.rotate_x(chip.spin.x * dt);
        transform.rotate_y(chip.spin.y * dt);
        transform.rotate_z(chip.spin.z * dt);
        let scale = (1.0 - chip.age / chip.max_age).max(0.01);
        transform.scale = Vec3::splat(scale);
    }
}

fn next_unit(seed: &mut u32) -> f32 {
    // Simple deterministic LCG so chip bursts avoid pulling an external rand crate into WASM.
    *seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
    (*seed as f32) / (u32::MAX as f32)
}

fn spawn_burst(commands: &mut Commands, assets: &mut StoneChipAssets, origin: Vec3, count: usize) {
    for i in 0..count {
        let rx = next_unit(&mut assets.seed) - 0.5;
        let ry = next_unit(&mut assets.seed) - 0.3;
        let rz = next_unit(&mut assets.seed);
        let material = assets.materials[i % assets.materials.len()].clone();
        commands.spawn((
            StoneChip {
                velocity: Vec3::new(rx * 4.4, 2.8 + ry * 3.4, 1.4 + rz * 3.0),
                spin: Vec3::new(rx * 11.0, ry * 11.0, (rz - 0.5) * 11.0),
                age: 0.0,
                max_age: 0.55 + rz * 0.35,
            },
            Mesh3d(assets.mesh.clone()),
            MeshMaterial3d(material),
            Transform::from_translation(origin + Vec3::new(rx * 0.65, ry * 0.55, 0.35 + rz * 0.25)),
        ));
    }
}
