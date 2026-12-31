---
sitemap: false
slug: architecture
permalink: /superx-docs/architecture.html
layout: superx_docs
title: How the packages fit together
nav: How it fits together
summary: State estimation answers "where am I?". The map, the route and the whole-body motion all build on that answer.
---

{% capture f %}{% include superx/relations_fig.html %}{% endcapture %}<div class="sxf sxf-doc" tabindex="0">{{ f | replace: 'href="#brain"', 'href="/superx-docs/use-cases.html#bring-your-own-brain"' | replace: 'href="#c-so"', 'href="/superx-docs/super-odometry.html"' | replace: 'href="#c-imu"', 'href="/superx-docs/imu-odometry.html"' | replace: 'href="#c-supermap"', 'href="/superx-docs/supermap.html"' | replace: 'href="#c-nav"', 'href="/superx-docs/navigation.html"' | replace: 'href="#c-holosoma"', 'href="/superx-docs/holosoma-global.html"' }}</div>

Solid lines are connections shown on real data. Dashed lines are planned.

## What goes in and what comes out

| Package | Takes in | Gives out | Used by |
|---|---|---|---|
| [Super Odometry](/superx-docs/super-odometry.html) | Lidar, IMU (optional) | World pose, registered scans, map | SuperMap, Holosoma-Global |
| [Visual odometry (MSO)](/mso/) | RGB, thermal, IMU | World pose without lidar | Planned: same users as Super Odometry |
| [IMU odometry](/superx-docs/imu-odometry.html) | IMU | Body-frame velocity | Planned: backup when other sensors fail |
| [SuperMap](/superx-docs/supermap.html) | RGB, camera info, point cloud, odometry | Objects with labels, boxes, relations and history | SuperX navigation |
| [SuperX navigation](/superx-docs/navigation.html) | A request in plain language, SuperMap's objects | Motion to the goal | Wheeled robots |
| [Holosoma-Global](/superx-docs/holosoma-global.html) (external) | Reference motion, world pose of the pelvis | Joint targets at 50 Hz | Unitree G1 |

## The shared contract: one world pose

Packages connect through a standard ROS 2 `nav_msgs/Odometry` message. In Super Odometry's default configuration the world frame is `map` and the sensor frame is `sensor`.

Check three things before you connect a new consumer:

1. **Which body the pose describes.** Super Odometry reports its sensor frame. If your consumer needs the robot's base or pelvis, apply the fixed transform between them.
2. **Which frame the velocity is in.** Consumers differ. Holosoma-Global, for example, expects linear velocity in the world frame.
3. **How old the pose is.** Stop or fall back when it goes stale. Holosoma-Global stops when a root sample is older than 0.5 s.

## Choose a pose source

| | Super Odometry | Visual odometry | IMU odometry |
|---|---|---|---|
| Sensors | Lidar, IMU optional | RGB + thermal + IMU | IMU only |
| Works in the dark | Yes | With a thermal camera | Yes |
| Hard cases | Long featureless corridors | Not published yet | Drift grows with time |
| Output | Pose and map | Pose | Velocity |
| Status | {{ site.data.superx_packages.so.status }} | {{ site.data.superx_packages.cmo.status }} | {{ site.data.superx_packages.imu.status }} |
