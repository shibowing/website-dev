---
sitemap: false
slug: index
permalink: /superx-docs/index.html
layout: superx_docs
title: SuperX documentation
nav: Introduction
summary: SuperX helps a robot know where it is, understand what is around it, and get to its goal. Use one package on its own, or connect them through a shared world pose.
links:
  Quick start: /superx-docs/quickstart.html
  How the packages fit: /superx-docs/architecture.html
---

## Pick a package

<div class="cards">
<a href="/superx-docs/super-odometry.html"><b>Super Odometry</b><span>Pose and map from lidar, or lidar and IMU. ROS 2.</span><small class="ok">{{ site.data.superx_packages.so.status }}</small></a>
<a href="/superx-docs/imu-odometry.html"><b>IMU odometry (TartanIMU)</b><span>Body velocity from the IMU alone, for cars, legged robots, drones and people.</span><small class="ok">{{ site.data.superx_packages.imu.status }}</small></a>
<a href="/superx-docs/supermap.html"><b>SuperMap</b><span>A map of objects over time that you can query.</span><small>{{ site.data.superx_packages.supermap.status }}</small></a>
<a href="/superx-docs/navigation.html"><b>SuperX navigation</b><span>Ask for an object; the robot finds it in the map and drives there.</span><small>{{ site.data.superx_packages.nav.status }}</small></a>
<a href="/superx-docs/holosoma-global.html"><b>Holosoma-Global</b><span>Whole-body humanoid tracking in the world frame. Released by Amazon FAR.</span><small>{{ site.data.superx_packages.holosoma.status }}</small></a>
</div>

## Which one do I need?

| You have | You want | Start with |
|---|---|---|
| A Livox, Ouster or Velodyne lidar | Pose and a point-cloud map | [Super Odometry](/superx-docs/super-odometry.html) |
| A lidar and a map you already built | Pose inside that map | [Localization in a known map](/superx-docs/localization.html) |
| Only an IMU | A velocity estimate that does not need light or geometry | [IMU odometry](/superx-docs/imu-odometry.html) |
| A pose, a camera and depth or lidar | A map of named objects | [SuperMap](/superx-docs/supermap.html) |
| A Unitree G1 and a reference motion | The robot to follow it at the right place in the room | [Holosoma-Global](/superx-docs/holosoma-global.html) |

## Get help

- Ask a question on [Discord](https://discord.com/invite/Huf2GJx32y).
- Report a Super Odometry bug on [GitHub](https://github.com/superxslam/SuperOdom/issues).
- Using SuperX on your robot? [Tell us about it](/superx-docs/your-robot.html).
- See what you can use today on [Release status](/superx-docs/release-status.html).
- Working with a coding agent? Give it the page [For coding agents](/superx-docs/agents.html).
