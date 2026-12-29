---
sitemap: false
slug: holosoma-global
permalink: /superx-docs/holosoma-global.html
layout: superx_docs
title: Holosoma-Global
summary: A whole-body tracker for the Unitree G1 that follows a reference motion at the right place in the room. Its position comes from motion capture or from Super Odometry.
pkg: holosoma
meta:
  Robot: Unitree G1, 29 joints
links:
  GitHub: https://github.com/amazon-far/holosoma/tree/release/holosoma-tracker
  Project page: https://amazon-far.github.io/holosoma-tracker/
  Paper: https://arxiv.org/abs/2611.40248
---

> **External project.** Holosoma-Global is part of Holosoma-Tracker, released by Amazon FAR. It is not a SuperX package. Shibo Zhao is a contributor. SuperX can supply the world pose it needs.

> Read the [model card](https://github.com/amazon-far/holosoma/blob/release/holosoma-tracker/src/holosoma_tracker/MODEL_CARD.md) before you use the checkpoints.

## Local or global?

| | Holosoma-Local | Holosoma-Global |
|---|---|---|
| Follows the reference | In the robot's own heading frame | In the world frame |
| Needs a world pose | No | Yes |
| Over a long motion | Position drifts | Position is corrected |
| Use it for | Teleoperation, gestures | Reaching a table, writing, placing an object |

## Checkpoints

| File | Position source |
|---|---|
| `holosoma_local.onnx` | None |
| `holosoma_global_mocap.onnx` | Motion capture, or the simulator |
| `holosoma_global_superodom.onnx` | Trained for Super Odometry. Keeps tracking as a local tracker when no pose is available |

Each ONNX file outputs 29 joint targets at 50 Hz. It carries its own settings: joint order, gains, action scales, default pose and observation layout.

## Install

In an IsaacSim environment of the `release/holosoma-tracker` branch:

```bash
git clone -b release/holosoma-tracker https://github.com/amazon-far/holosoma
cd holosoma
bash scripts/setup_isaacsim.sh
source scripts/source_isaacsim_setup.sh
bash scripts/setup_tracker.sh
holosoma-tracker-fetch-checkpoints all --dest checkpoints
```

To run the simulator and the policy you also need the MuJoCo and inference environments: `scripts/setup_mujoco.sh` and `scripts/setup_inference.sh`.

## Try it in simulation

Use two terminals on the same machine.

**Terminal 1: MuJoCo**, publishing the robot's position:

```bash
source scripts/source_mujoco_setup.sh
python src/holosoma/holosoma/run_sim.py simulator:mujoco-tracker-sim2sim robot:g1-29dof-model15 \
    --simulator.config.bridge.publish-odom True
```

**Terminal 2: the tracker**

```bash
source scripts/source_inference_setup.sh
python3 src/holosoma_inference/holosoma_inference/run_policy.py inference:g1-29dof-holosoma-global \
    --task.model-path checkpoints/holosoma_global_mocap.onnx \
    --task.ref-motion-path src/holosoma/holosoma/data/motions/g1_29dof/whole_body_tracking/sub3_largebox_003_mj.npz \
    --task.root-source sim \
    --task.no-use-joystick \
    --task.use-sim-time \
    --task.interface lo
```

Then, in this order:

1. Policy terminal: press `Enter`. The robot holds a stiff pose, still hanging.
2. Policy terminal: press `i` and wait 20 s while it moves to the first pose.
3. MuJoCo window: press `8` until the feet touch the ground.
4. Policy terminal: press `]` to start the policy and the motion.
5. MuJoCo window: press `9` to remove the gantry.

Press `m` to restart the motion and `o` to stop. Check that the simulator's log reads close to `1.00x` real time: the tracker plays at wall-clock speed, so a slow simulator makes fast motions fail.

## Position sources

Set with `--task.root-source`:

| Value | Meaning |
|---|---|
| `mocap` | A `geometry_msgs/PoseStamped` topic for the pelvis, set with `--task.mocap-pose-topic` |
| `sim` | The simulator's own position |
| `local` | None. The robot follows joints and heading, not position |

The robot's orientation always comes from its own IMU. The tracker refuses to start without a live position. If a sample gets older than 0.5 s while tracking, it damps the joints and exits.

## Reference motions

A reference is a 50 Hz `.npz` file with `fps`, `joint_names`, `joint_pos`, `body_names`, `body_quat_w` and, for the global tracker, `body_pos_w`. The pelvis must be one of the bodies. Resample other motions to 50 Hz first. The motion is aligned to wherever the robot stands when the policy starts.

## On the real robot

> Hang the robot on a gantry for first tests, and keep the emergency stop in reach. The tracker does not check a reference for feasibility or collisions.

Leave out `--task.use-sim-time` and set `--task.interface` to the network port connected to the robot. Follow the public [real-robot guide](https://github.com/amazon-far/holosoma/blob/main/src/holosoma_inference/docs/workflows/real-robot-wbt.md) for the network, the controller buttons and the start sequence.

## Results

On the real G1 with Super Odometry's pose, Holosoma-Global had about **5× less root drift** than the local tracker. Simulation benchmarks for every checkpoint are in the [model card](https://github.com/amazon-far/holosoma/blob/release/holosoma-tracker/src/holosoma_tracker/MODEL_CARD.md) before you use the checkpoints.

## Train

Training runs in two stages: motion capture first, then fine-tuning for Super Odometry. The released model used 32 GPUs per stage. Commands and the dataset recipe are in the [package README](https://github.com/amazon-far/holosoma/blob/release/holosoma-tracker/src/holosoma_tracker/README.md).

## Cite

```bibtex
@misc{cao2026holosomatracker,
  title         = {Holosoma-Tracker: Open, Reproducible, and Deployable Humanoid Whole-body Tracking},
  author        = {Cao, Jinkun and Zhao, Shibo and Setapen, Adam and Shi, Guanya and Liu, Karen and Abbeel, Pieter and Duan, Rocky and Sferrazza, Carmelo},
  year          = {2026},
  eprint        = {2611.40248},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2611.40248}
}
```
