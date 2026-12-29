---
sitemap: false
slug: super-odometry
permalink: /superx-docs/super-odometry.html
layout: superx_docs
title: Super Odometry
summary: Real-time pose and mapping from a lidar, with or without an IMU. It also reports when the geometry around the robot is too weak to trust.
pkg: so
meta:
  Sensors: Livox, Ouster, Velodyne
  ROS: ROS 2 Humble
links:
  Project page: /
  GitHub: https://github.com/superxslam/SuperOdom
  Paper (IROS 2021): https://arxiv.org/abs/2104.14938
  SuperLoc paper (ICRA 2025): https://arxiv.org/abs/2412.02901
---

## What it does

- **Two sensor modes:** lidar only, or lidar with IMU.
- **Two run modes:** build a map as you go, or [localize in a map you already have](/superx-docs/localization.html).
- **Alignment risk:** an uncertainty value for each of the six directions of motion, so you can see which one the surroundings do not constrain.

## Install

The Docker route in the [Quick start](/superx-docs/quickstart.html) is the recommended one. To install natively you need ROS 2 Humble, PCL, Eigen and these three libraries:

| Library | Version to check out |
|---|---|
| [Sophus](https://github.com/strasdat/Sophus) | `97e7161` |
| [GTSAM](https://github.com/borglab/gtsam) | `4abef92`, built with `-DGTSAM_USE_SYSTEM_EIGEN=ON -DGTSAM_BUILD_WITH_MARCH_NATIVE=OFF` |
| [Ceres Solver](https://github.com/ceres-solver/ceres-solver) | `f68321e7de8929fbcdb95dd42877531e64f72f66` |

## Run

```bash
source install/setup.bash
ros2 launch super_odometry livox_mid360.launch.py   # Livox Mid-360
ros2 launch super_odometry os1_128.launch.py        # Ouster OS1-128
ros2 launch super_odometry vlp_16.launch.py         # Velodyne VLP-16
```

## Use your own robot

### 1. Set the topics

Edit `super_odometry/config/<sensor>.yaml`:

```yaml
imu_topic: "/your/imu/topic"
laser_topic: "/your/laser/topic"
```

For lidar-only mode, leave the IMU topic empty:

```yaml
imu_topic: ""
```

### 2. Set the lidar-to-IMU calibration

Edit `super_odometry/config/<brand>/<sensor>_calibration.yaml`. Both values go **from the laser frame to the IMU frame**.

```yaml
extrinsicRotation_imu_laser: !!opencv-matrix
  rows: 3
  cols: 3
  dt: d
  data: [1., 0., 0.,
         0., 1., 0.,
         0., 0., 1.]
extrinsicTranslation_imu_laser: !!opencv-matrix
  rows: 3
  cols: 1
  dt: d
  data: [-0.011, -0.02329, 0.04412]
```

### 3. Check the main settings

Values below are from `livox_mid360.yaml`.

| Setting | Default | Meaning |
|---|---|---|
| `sensor` | `livox` | Lidar driver type |
| `world_frame` | `map` | Name of the world frame |
| `sensor_frame` | `sensor` | Name of the sensor frame |
| `min_range` | `0.2` | Drop points closer than this, in metres |
| `max_iterations` | `5` | Alignment iterations per scan |
| `max_surface_features` | `4000` | Limit on surface points used per scan |
| `localization_mode` | `false` | Use a known map instead of building one |
| `save_ply` | `false` | Save the point cloud. Uses memory and can slow the run |
| `acc_n`, `gyr_n`, `acc_w`, `gyr_w` | see file | IMU noise. Take these from your IMU's datasheet or calibration |

## Outputs

Topic names below have no prefix by default. Set the `PROJECT_NAME` parameter to add one.

| Topic | Type | Content |
|---|---|---|
| `/state_estimation` | `nav_msgs/Odometry` | Pose from the IMU stage |
| `/state_estimation_health` | `std_msgs/Bool` | Health flag for that estimate |
| `/laser_odometry` | `nav_msgs/Odometry` | Pose from scan matching |
| `/registered_scan` | `sensor_msgs/PointCloud2` | The current scan in the world frame |
| `/laser_cloud_map` | `sensor_msgs/PointCloud2` | Map points |
| `/super_odometry_stats` | `super_odometry_msgs/OptimizationStats` | Optimization details per scan |
| `uncertainty_X`, `_Y`, `_Z`, `_roll`, `_pitch`, `_yaw` | `std_msgs/Float32` | Alignment risk per direction |

## View it in Rerun

RViz is covered in the [Quick start](/superx-docs/quickstart.html#5-run-it). To use Rerun instead:

```bash
pip install rerun-sdk
cd ~/ros2_ws/src/SuperOdom/script/visualizers
python3 rerun_visualizer.py
```

Then run `rerun` on your own machine.

## Troubleshooting

| What you see | Check |
|---|---|
| The build cannot find Livox messages | Build `livox_ros_driver2` with `./build.sh humble` before `colcon build` |
| Nothing is published | Compare `imu_topic` and `laser_topic` with `ros2 topic list` |
| The map tilts or tears as soon as the robot turns | The lidar-to-IMU rotation, and that it goes from laser to IMU |
| RViz does not open | Run `xhost +local:docker` on the host before starting the container |
| Your bag is in ROS 1 format | [Convert it to ROS 2](https://docs.openvins.com/dev-ros1-to-ros2.html) first |
| Your Velodyne bag holds raw packets | [Convert them to `PointCloud2`](https://github.com/superxslam/ICCV2023_SLAM_Challenge?tab=readme-ov-file#instructions-for-running-velodyne-driver) first |

## Cite

```bibtex
@inproceedings{zhao2021super,
  title={Super odometry: IMU-centric LiDAR-visual-inertial estimator for challenging environments},
  author={Zhao, Shibo and Zhang, Hengrui and Wang, Peng and Nogueira, Lucas and Scherer, Sebastian},
  booktitle={2021 IEEE/RSJ International Conference on Intelligent Robots and Systems (IROS)},
  pages={8729--8736},
  year={2021},
  organization={IEEE}
}

@inproceedings{zhao2025superloc,
  title={SuperLoc: The Key to Robust LiDAR-Inertial Localization Lies in Predicting Alignment Risks},
  author={Zhao, Shibo and Zhu, Honghao and Gao, Yuanjun and Kim, Beomsoo and Qiu, Yuheng and Johnson, Aaron M. and Scherer, Sebastian},
  booktitle={2025 IEEE International Conference on Robotics and Automation (ICRA)},
  year={2025},
  url={https://arxiv.org/abs/2412.02901}
}
```
