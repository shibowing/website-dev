---
sitemap: false
slug: localization
permalink: /superx-docs/localization.html
layout: superx_docs
title: Localize in a known map
summary: Give Super Odometry a point-cloud map and a starting pose, and it reports the robot's pose inside that map.
pkg: so
meta:
  Part of: Super Odometry
  Map format: PCD point cloud
links:
  Demo dataset: https://drive.google.com/drive/folders/1WOTj4j9t5LkKkdajFlj6bZcdmPcsJipz
  Source guide: https://github.com/superxslam/SuperOdom/blob/ros2/doc/LOCALIZATION.md
---

## Set it up

### 1. Turn on localization mode

In `super_odometry/config/<sensor>.yaml`, set the mode and the robot's starting pose in the map:

```yaml
localization_mode: true
read_pose_file: false   # true reads the starting pose from a text file
init_x: 0.0
init_y: 0.0
init_z: 0.0
init_roll: 0.0
init_pitch: 0.0
init_yaw: 0.0
```

### 2. Point to the map

In the launch file for your sensor, set `map_dir` on the laser mapping node. The path is joined to your home folder.

```python
"map_dir": os.path.join(home_directory, "path/to/your/map.pcd"),
```

Leave out the leading slash. With one, Python ignores the home folder and treats the path as absolute.

### 3. Launch as usual

```bash
ros2 launch super_odometry livox_mid360.launch.py
```

## Map size limit

By default the map can extend this far from the starting position:

| Axis | Range |
|---|---|
| X | ± 525 m |
| Y | ± 525 m |
| Z | ± 275 m |

For a larger map, raise the grid size in `LocalMap.h` and rebuild. The grid has 21 × 21 × 11 cells of 50 m.

```cpp
static constexpr const int laserCloudWidth = 21;
static constexpr const int laserCloudHeight = 21;
static constexpr int laserCloudDepth = 11;
static constexpr double voxelResulation = 50;
```

## Try it first

The [demo dataset](https://drive.google.com/drive/folders/1WOTj4j9t5LkKkdajFlj6bZcdmPcsJipz) works with the default starting pose. More sequences with maps and ground truth are listed on [Datasets](/superx-docs/datasets.html#superloc-localization-sequences).
