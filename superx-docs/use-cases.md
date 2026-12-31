---
sitemap: false
slug: use-cases
permalink: /superx-docs/use-cases.html
layout: superx_docs
title: Use cases
nav: Use cases
summary: Start from your problem. What you can use today, what is still a preview, and where to begin.
---
{% assign pk = site.data.superx_packages %}
## Autonomy in challenging environments

*Search and rescue, mines, underground.* Smoke, dust and darkness blind cameras. A long tunnel gives a lidar little to hold on to.

| Use | Status | For |
|---|---|---|
| [Super Odometry](/superx-docs/super-odometry.html) | {{ pk.so.status }} | Pose and map from lidar |
| [SuperLoc](/superloc) | {{ pk.so.status }} | Its module for a map you already have. Reports a risk for each direction |
| [Visual odometry (MSO)](/mso/) | {{ pk.cmo.status }} | Pose from RGB and thermal cameras, without lidar |

Already public: the [DARPA SubT Challenge](/superodom_v1), on aerial, wheeled and legged robots. Start with the [demo data](/superx-docs/quickstart.html) or [your own map](/superx-docs/localization.html).

## Humanoid and mobile robots

*Humanoids, wheelchairs, wheeled bases.* Outside the lab, a robot has to know where it is, remember what it saw, and get to a place nobody scripted.

| Use | Status | For |
|---|---|---|
| [Super Odometry](/superx-docs/super-odometry.html) | {{ pk.so.status }} | One world pose for the whole robot |
| [SuperMap](/superx-docs/supermap.html) | {{ pk.supermap.status }} | A map of objects that remembers what moved |
| [SuperX navigation](/superx-docs/navigation.html) | {{ pk.nav.status }} | From a sentence to the place |

Already public: [four real runs](/supermap#demos) on a wheelchair and a mecanum base, and [six research projects](/superx#community) that name Super Odometry, most of them on humanoids. Start by [setting up your robot](/superx-docs/super-odometry.html#use-your-own-robot).

## Embodied AI data collection

*Handheld and wearable recording. We are still exploring this one.* A recording is only useful for training if its trajectory is right. Handheld and worn sensors shake and drift, and many have no lidar.

| Use | Status | For |
|---|---|---|
| [TartanIMU](/superx-docs/imu-odometry.html) | {{ pk.imu.status }} | Motion from an IMU alone |
| [Visual odometry (MSO)](/mso/) | {{ pk.cmo.status }} | Pose from cameras and an IMU, without lidar |

This is not a product yet. We have not published a data-quality benchmark.

## Bring your own brain

Some teams train one end-to-end policy. Others let an AI agent plan and call tools. Once the job goes beyond what the camera sees right now, both need a position, a map and a way to move. That is the part SuperX covers.

**I train policies**

- Give the policy a world pose, so it knows where it is after the target leaves the view.
- Label your data. Add a trajectory to every recording, without motion capture.
- Track in the world frame. Send whole-body motions to [Holosoma-Global](/superx-docs/holosoma-global.html), an external project by Amazon FAR.

**I build agents**

- Give the agent a memory. Ask SuperMap what is around the robot, and where.
- Turn a sentence into motion with SuperX navigation. It is a research preview.
- Call the robot like a tool. A small set of calls is [planned](/superx-docs/navigation.html#planned-tool-interface): `localize`, `map`, `query_map`, `navigate` and `track_motion`. Start with the [page for coding agents](/superx-docs/agents.html).

We have not published a benchmark with an end-to-end policy or an AI agent on top yet. See [how SuperX compares with other approaches](/superx-docs/compare.html).

## Robots and sensors

Each name links to a real run. A dash means we have not shown it yet, and you could be [the first](/superx-docs/contribute.html#add-your-robot).

| Robot | Lidar | RGB | Thermal | IMU only |
|---|---|---|---|---|
| Drone | — | — | [MSO](/mso/) | [TartanIMU](/tartanimu) |
| Legged | — | — | — | [TartanIMU](/tartanimu) |
| Humanoid | [Super Odometry](/superx#c-holosoma) | — | — | — |
| Wheeled | [SuperMap](/supermap#demos) | [SuperMap](/supermap#demos) | — | [TartanIMU](/tartanimu) |
| Handheld | — | — | — | [TartanIMU](/tartanimu) |

SuperMap uses RGB with depth or lidar.
