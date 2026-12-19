//! Blocky Minecraft-style clouds drifting smoothly around the floating Skyblock island.

use bevy::prelude::*;

use crate::config::{CLOUD_DRIFT_SPEED, CLOUD_HEIGHT, CLOUD_WRAP_X};

/// Marker component for drifting sky cloud slabs.
#[derive(Component)]
pub struct SkyCloud;

struct CloudSpec {
    x: f32,
    y: f32,
    z: f32,
    width: f32,
    depth: f32,
}

const CLOUD_LAYOUT: [CloudSpec; 6] = [
    CloudSpec {
        x: -16.0,
        y: 12.5,
        z: -18.0,
        width: 9.0,
        depth: 5.0,
    },
    CloudSpec {
        x: 10.0,
        y: 14.0,
        z: -22.0,
        width: 12.0,
        depth: 6.0,
    },
    CloudSpec {
        x: -24.0,
        y: 11.0,
        z: 8.0,
        width: 8.0,
        depth: 4.0,
    },
    CloudSpec {
        x: 20.0,
        y: 12.0,
        z: 12.0,
        width: 10.0,
        depth: 5.0,
    },
    CloudSpec {
        x: -4.0,
        y: -9.0,
        z: -16.0,
        width: 11.0,
        depth: 5.0,
    },
    CloudSpec {
        x: 14.0,
        y: -11.0,
        z: 4.0,
        width: 8.0,
        depth: 4.0,
    },
];

/// Spawns translucent flat white voxel cloud blocks surrounding the island.
pub fn spawn_sky_clouds(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    let material = materials.add(StandardMaterial {
        base_color: Color::srgba(1.0, 1.0, 1.0, 0.9),
        alpha_mode: AlphaMode::Blend,
        perceptual_roughness: 1.0,
        ..default()
    });

    for spec in CLOUD_LAYOUT {
        commands.spawn((
            SkyCloud,
            Mesh3d(meshes.add(Cuboid::new(spec.width, CLOUD_HEIGHT, spec.depth))),
            MeshMaterial3d(material.clone()),
            Transform::from_xyz(spec.x, spec.y, spec.z),
        ));
    }
}

/// Moves every cloud slab along +X
/// and wraps seamlessly across the sky bounds.
pub fn drift_sky_clouds(time: Res<Time>, mut query: Query<&mut Transform, With<SkyCloud>>) {
    let step = CLOUD_DRIFT_SPEED * time.delta_secs();
    for mut transform in &mut query {
        transform.translation.x += step;
        if transform.translation.x > CLOUD_WRAP_X {
            transform.translation.x = -CLOUD_WRAP_X;
        }
    }
}
