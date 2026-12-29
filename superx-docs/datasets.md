---
sitemap: false
slug: datasets
permalink: /superx-docs/datasets.html
layout: superx_docs
title: Datasets and benchmarks
nav: Datasets
summary: Public data to test on before you use your own robot, from smoke-filled rooms to caves.
links:
  Browse all sequences: https://superodometry.com/datasets
  IMU challenge: https://superodometry.com/imuchallenge
---

## Which data for which package

| Package | Data |
|---|---|
| Super Odometry | [Demo bags](https://drive.google.com/drive/folders/1oA0kRFIH0_8oyD32IW1vZitfxYunzdBr) for Livox Mid-360, OS1-128 and VLP-16 |
| Super Odometry, localization | [Demo bag with map](https://drive.google.com/drive/folders/1WOTj4j9t5LkKkdajFlj6bZcdmPcsJipz) |
| Multi-sensor odometry | [SubT-MRS](#subt-mrs) |
| IMU odometry | [TartanIMU challenge data](https://www.kaggle.com/competitions/tartan-imu-challenge-iros2026/data) on Kaggle. You need a free account |

## SubT-MRS

Real recordings from caves, tunnels, buildings and outdoor terrain, with synchronized sensors.

- **Robots:** ground vehicles, legged robots, drones and handheld rigs
- **Sensors:** RGB, lidar, thermal and IMU
- **Conditions:** darkness, smoke, dust, snow and fog

Good first choices for hard conditions:

| Sequence | Sensors | What makes it hard |
|---|---|---|
| `SmokeRoom` | RGB, thermal, IMU | Smoke |
| `OutdoorNight` | RGB, thermal, IMU | Night |
| `FlashLight` | RGB, thermal, IMU | Changing light |
| `Long_Corridor` | Lidar, RGB, IMU | Little geometry along the corridor |
| `BlockLiDAR` | Lidar, RGB, IMU | Lidar blocked |
| `Multi_Floor` | Lidar, RGB, IMU | Several floors |

Downloads, calibration and ground truth are on the [dataset page](https://superodometry.com/datasets). Paper: [arXiv 2307.07607](https://arxiv.org/abs/2307.07607).

## SuperLoc localization sequences

Eight sequences with bags, calibration, ground-truth maps and trajectories, including caves and corridors. They are also on the [dataset page](https://superodometry.com/datasets).

## TartanIMU challenge

One model, four kinds of motion: car, legged robot, drone and human. Given one second of IMU data (200 frames), predict the mean body-frame velocity.

- [Setup guide](https://superodometry.com/imuchallenge/setup/)
- [Research blog: what 131 teams found out](/blog/imu-foundation-model/)
- [Data explorer](https://superodometry.com/imuchallenge/data/explorer/)
- [Kaggle page](https://www.kaggle.com/competitions/tartan-imu-challenge-iros2026)
