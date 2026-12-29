---
sitemap: false
slug: quickstart
permalink: /superx-docs/quickstart.html
layout: superx_docs
title: Quick start
summary: Run Super Odometry on a recorded lidar dataset, inside Docker. By the end you will see the robot's path and the map in RViz.
meta:
  You need: Linux, Docker, NVIDIA Docker
  Works with: Livox, Ouster, Velodyne
  ROS: ROS 2 Humble
---

## 1. Get the code

The three repositories must sit side by side in one ROS 2 workspace.

```bash
mkdir -p ~/ros2_ws/src && cd ~/ros2_ws/src
git clone https://github.com/superxslam/SuperOdom
git clone https://github.com/Livox-SDK/livox_ros_driver2
git clone https://github.com/teamspatzenhirn/rviz_2d_overlay_plugins
```

## 2. Build the image

```bash
cd ~/ros2_ws/src/SuperOdom/ros2_humble_docker
docker build -t superodom-ros2:latest .
```

## 3. Start the container

Open `container_run.sh` and set two folders. `PROJECT_DIR` must be your `ros2_ws/src` folder.

```bash
PROJECT_DIR="/path/to/ros2_ws/src"
DATASET_DIR="/path/to/your/dataset"
```

Then start it:

```bash
xhost +local:docker        # lets RViz open a window
chmod +x container_run.sh
./container_run.sh superodom-ros2 superodom-ros2:latest
source /opt/ros/humble/setup.bash
```

## 4. Build the workspace

Inside the container, build the Livox driver first. Super Odometry depends on it.

```bash
cd ~/ros2_ws/src/livox_ros_driver2 && ./build.sh humble
cd ~/ros2_ws && colcon build
```

## 5. Run it

Download a [demo dataset](https://drive.google.com/drive/folders/1oA0kRFIH0_8oyD32IW1vZitfxYunzdBr) for the Livox Mid-360, Ouster OS1-128 or Velodyne VLP-16 into your dataset folder. Then use three terminals.

**Terminal 1: the odometry**

```bash
source install/setup.bash
ros2 launch super_odometry livox_mid360.launch.py
```

**Terminal 2: the data**

```bash
docker exec --privileged -it superodom-ros2 /bin/bash
source install/setup.bash
cd ~/data
ros2 bag play <your_ros2_dataset>
```

**Terminal 3: the view**

```bash
docker exec --privileged -it superodom-ros2 /bin/bash
source install/setup.bash
cd ~/ros2_ws/src/SuperOdom/super_odometry
rviz2 -d ros2.rviz
```

For another lidar, launch `os1_128.launch.py` or `vlp_16.launch.py` instead.

## Next steps

- [Use your own robot](/superx-docs/super-odometry.html#use-your-own-robot): topics and sensor calibration.
- [Localize in a map you already have](/superx-docs/localization.html).
- [See how the other packages use this pose](/superx-docs/architecture.html).
