//! Loads the animated Skyblock glTF scene, wires all animation clips, and drives live effects.

use bevy::{
    gltf::Gltf,
    pbr::DistanceFog,
    prelude::*,
    world_serialization::WorldInstanceReady,
};

use crate::config::{
    FOG_COLOR_RGB, FOG_END, FOG_START, GRID_SIZE, GRID_Y, LAVA_BASE_EMISSIVE,
    LAVA_PULSE_AMPLITUDE, LAVA_PULSE_SPEED, LOOP_DURATION_SECS, MODEL_ASSET_PATH, SUN_ILLUMINANCE,
    SUN_POSITION,
};
use crate::orbit_camera::OrbitCamera;
use crate::playback_state::PlaybackState;
use crate::viewer_commands::{ViewerCommand, drain_commands};

/// Tracks the pending glTF handle until its scene and animation clips finish loading.
#[derive(Resource)]
pub struct PendingSkyblockGltf {
    pub handle: Handle<Gltf>,
    pub spawned: bool,
}

/// Stores the unified animation graph referencing every exported glTF clip.
#[derive(Resource)]
pub struct SkyblockAnimationData {
    pub graph_handle: Handle<AnimationGraph>,
    pub clip_indices: Vec<AnimationNodeIndex>,
}

/// Marker resource flagging lava materials for live emissive pulsing.
#[derive(Resource, Default)]
pub struct LavaMaterials {
    pub handles: Vec<Handle<StandardMaterial>>,
}

/// Marker component for optional block grid line segments toggled with `G`.
#[derive(Component)]
pub struct BlockGridOverlay;

/// Spawns the camera, directional sun light, optional block grid, and kicks off glTF loading.
pub fn setup_skyblock_scene(mut commands: Commands, asset_server: Res<AssetServer>) {
    let orbit = OrbitCamera::default();
    commands.spawn((
        Camera3d::default(),
        orbit.transform(),
        DistanceFog {
            color: Color::srgb(FOG_COLOR_RGB.0, FOG_COLOR_RGB.1, FOG_COLOR_RGB.2),
            falloff: FogFalloff::Linear {
                start: FOG_START,
                end: FOG_END,
            },
            ..default()
        },
        orbit,
    ));

    commands.spawn((
        DirectionalLight {
            illuminance: SUN_ILLUMINANCE,
            shadow_maps_enabled: true,
            ..default()
        },
        Transform::from_xyz(SUN_POSITION.0, SUN_POSITION.1, SUN_POSITION.2)
            .looking_at(Vec3::ZERO, Vec3::Y),
    ));

    commands.insert_resource(PendingSkyblockGltf {
        handle: asset_server.load(MODEL_ASSET_PATH),
        spawned: false,
    });
    commands.init_resource::<LavaMaterials>();
    commands.spawn((BlockGridOverlay, Transform::default(), Visibility::Hidden));
}

/// Spawns the glTF scene and builds one `AnimationGraph` with every clip once loaded.
pub fn spawn_loaded_skyblock(
    mut commands: Commands,
    gltfs: Res<Assets<Gltf>>,
    mut graphs: ResMut<Assets<AnimationGraph>>,
    mut pending: ResMut<PendingSkyblockGltf>,
) {
    if pending.spawned {
        return;
    }
    let Some(gltf) = gltfs.get(&pending.handle) else {
        return;
    };

    let (graph, indices) = AnimationGraph::from_clips(gltf.animations.iter().cloned());
    let graph_handle = graphs.add(graph);
    commands.insert_resource(SkyblockAnimationData {
        graph_handle,
        clip_indices: indices,
    });

    if let Some(scene_handle) = gltf.scenes.first() {
        commands
            .spawn(WorldAssetRoot(scene_handle.clone()))
            .observe(start_scene_animations);
    }

    pending.spawned = true;
}

/// Attaches the animation graph to every `AnimationPlayer` and registers lava materials.
fn start_scene_animations(
    scene_ready: On<WorldInstanceReady>,
    mut commands: Commands,
    children: Query<&Children>,
    parents: Query<&ChildOf>,
    names: Query<&Name>,
    mesh_mats: Query<&MeshMaterial3d<StandardMaterial>>,
    anim_data: Option<Res<SkyblockAnimationData>>,
    mut lava_mats: ResMut<LavaMaterials>,
    mut players: Query<&mut AnimationPlayer>,
) {
    for descendant in children.iter_descendants(scene_ready.entity) {
        if let Some(anim_data) = &anim_data
            && let Ok(mut player) = players.get_mut(descendant)
        {
            for &index in &anim_data.clip_indices {
                player.play(index).repeat();
            }
            commands
                .entity(descendant)
                .insert(AnimationGraphHandle(anim_data.graph_handle.clone()));
        }

        if let Ok(mat_handle) = mesh_mats.get(descendant) {
            let is_lava_self = names
                .get(descendant)
                .is_ok_and(|name| name.as_str().contains("Lava"));
            let is_lava_parent = parents
                .get(descendant)
                .ok()
                .and_then(|parent| names.get(parent.parent()).ok())
                .is_some_and(|name| name.as_str().contains("Lava"));
            if is_lava_self || is_lava_parent {
                lava_mats.handles.push(mat_handle.0.clone());
            }
        }
    }
}

/// Handles both keyboard shortcuts and clickable HTML HUD commands cleanly.
pub fn handle_playback_shortcuts(
    keys: Res<ButtonInput<KeyCode>>,
    mut playback: ResMut<PlaybackState>,
    mut players: Query<&mut AnimationPlayer>,
    mut grids: Query<&mut Visibility, With<BlockGridOverlay>>,
    mut cameras: Query<(&mut OrbitCamera, &mut Transform)>,
) {
    let mut toggle_play = keys.just_pressed(KeyCode::Space);
    let mut toggle_grid = keys.just_pressed(KeyCode::KeyG);
    let mut reset_cam = false;

    if keys.just_pressed(KeyCode::BracketLeft) {
        playback.speed = playback.speed.slower();
    }
    if keys.just_pressed(KeyCode::BracketRight) {
        playback.speed = playback.speed.faster();
    }

    for command in drain_commands() {
        match command {
            ViewerCommand::TogglePlay => toggle_play = true,
            ViewerCommand::SetSpeed(speed) => playback.speed = speed,
            ViewerCommand::ToggleGrid => toggle_grid = true,
            ViewerCommand::ResetView => reset_cam = true,
        }
    }

    if toggle_play {
        playback.playing = !playback.playing;
    }

    if toggle_grid {
        playback.show_grid = !playback.show_grid;
        let visibility = if playback.show_grid {
            Visibility::Visible
        } else {
            Visibility::Hidden
        };
        for mut vis in &mut grids {
            *vis = visibility;
        }
    }

    if reset_cam {
        for (mut orbit, mut transform) in &mut cameras {
            *orbit = OrbitCamera::default();
            *transform = orbit.transform();
        }
    }

    let target_speed = playback.speed.factor();
    for mut player in &mut players {
        if playback.playing {
            player.resume_all();
        } else {
            player.pause_all();
        }
        // Always assign absolute speed; `adjust_speeds` multiplies every frame and blows up.
        for (_, animation) in player.playing_animations_mut() {
            animation.set_speed(target_speed);
        }
    }
}

/// Advances loop timing for stone chip bursts and pulses the lava emissive glow.
pub fn update_scene_effects(
    time: Res<Time>,
    mut playback: ResMut<PlaybackState>,
    lava_mats: Res<LavaMaterials>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    let effective_dt = if playback.playing {
        time.delta_secs().min(0.05) * playback.speed.factor()
    } else {
        0.0
    };

    playback.elapsed_secs += effective_dt;
    playback.prev_loop_time = playback.loop_time;
    playback.loop_time = (playback.loop_time + effective_dt) % LOOP_DURATION_SECS;

    let pulse = LAVA_BASE_EMISSIVE
        + (playback.elapsed_secs * LAVA_PULSE_SPEED).sin() * LAVA_PULSE_AMPLITUDE;
    for handle in &lava_mats.handles {
        if let Some(mut material) = materials.get_mut(handle) {
            material.emissive = LinearRgba::rgb(pulse, pulse * 0.48, pulse * 0.12);
        }
    }
}

/// Draws the optional 1-block reference grid at `y = 0` when toggled on with `G`.
pub fn draw_block_grid(playback: Res<PlaybackState>, mut gizmos: Gizmos) {
    if !playback.show_grid {
        return;
    }
    let half = (GRID_SIZE / 2) as f32;
    let color = Color::srgba(0.24, 0.45, 0.14, 0.65);
    for i in -GRID_SIZE / 2..=GRID_SIZE / 2 {
        let offset = i as f32;
        gizmos.line(
            Vec3::new(-half, GRID_Y, offset),
            Vec3::new(half, GRID_Y, offset),
            color,
        );
        gizmos.line(
            Vec3::new(offset, GRID_Y, -half),
            Vec3::new(offset, GRID_Y, half),
            color,
        );
    }
}
