---
sitemap: false
slug: compare
permalink: /superx-docs/compare.html
layout: superx_docs
title: How SuperX compares
nav: How it compares
summary: SuperX works with learned policies and foundation models. This page shows what each approach usually covers.
---

3D foundation models, classical SLAM toolkits and end-to-end policies are each strong at something. A deployed robot usually needs several of them. SuperX is the layer that keeps the robot located, aware of its surroundings and moving.

| Property | 3D foundation models | Classical SLAM and navigation | End-to-end policies | SuperX |
|---|---|---|---|---|
| Keeps working when a sensor fails | Partly | Partly | Partly | Partly [1] |
| Holds up in hard places | Partly | Partly | Partly | **Yes** [2] |
| Runs in real time | Partly | Yes | Partly | **Yes** [3] |
| Light on compute | Partly | Yes | Partly | Partly [4] |
| Accurate position | Partly | Yes | Partly | **Yes** [5] |
| Full stack | No [6] | Partly | Partly | Partly [7] |
| Several kinds of sensors | Partly | Partly | Partly | **Yes** [8] |
| Used in the field | Partly | Yes | Partly | **Yes** [2] |
| Open source | Partly | Yes | Partly | Partly [9] |

"Partly" means it depends on the method. The table describes each family in general. A single method can do better or worse.

## What each mark is based on

1. There is more than one way to get the pose: lidar, or the IMU alone. Automatic switching between them is [planned](/superx-docs/architecture.html).
2. See the [deployments](/superx#deployed): the DARPA Subterranean Challenge, a two-hour campus run and real robots.
3. The packages run online on the robots in the [navigation clips](/supermap#demos).
4. We have not published runtime and compute numbers yet.
5. See the results in the papers of [Super Odometry and SuperLoc](/superx-docs/super-odometry.html#cite).
6. These models cover perception or reconstruction. State estimation, navigation and control come from elsewhere.
7. All the layers exist, but not every connection between them has been shown. See [how the packages connect](/superx-docs/architecture.html).
8. Lidar, RGB, thermal, depth and IMU. See the [robot and sensor table](/superx-docs/use-cases.html#robots-and-sensors).
9. Super Odometry and TartanIMU are open source. SuperMap is pending. Visual odometry and navigation are previews. Holosoma-Global is an external project with public code. See [Release status](/superx-docs/release-status.html).

## Use them together

- **With an end-to-end policy:** give it the world pose as one more input, or use the trajectory to label your data.
- **With an AI agent:** let it ask the map and send goals to navigation.

Read more in [Bring your own brain](/superx-docs/use-cases.html#bring-your-own-brain).
