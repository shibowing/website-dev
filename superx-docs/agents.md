---
sitemap: false
slug: agents
permalink: /superx-docs/agents.html
layout: superx_docs
title: For coding agents
summary: One page that a coding agent can read before it works with SuperX. It says what can be installed, what cannot, and which facts are not published yet.
links:
  llms.txt: /superx-docs/llms.txt
  Interface file (JSON): /superx-docs/superx.json
---
{% assign pk = site.data.superx_packages %}
## Two files for machines

| File | Use |
|---|---|
| [`llms.txt`](/superx-docs/llms.txt) | Short plain-text guide with rules and links. Read this first |
| [`superx.json`](/superx-docs/superx.json) | Every package with status, inputs, outputs, topics, frames, commands and versions |

To use them, paste this into your agent:

```text
Read https://superodometry.com/superx-docs/llms.txt and
https://superodometry.com/superx-docs/superx.json before you write code for SuperX.
Only install packages whose status is "Open source".
If a fact is marked "not published yet", say so. Do not guess it.
```

## Rules

1. **Check the status first.** Only packages marked "Open source" can be installed from SuperX.
2. **Do not invent calls.** `localize()`, `map()`, `query_map()`, `navigate()` and `track_motion()` are planned. No released code has them.
3. **Do not claim accuracy.** Quote only the results listed below, with their source.
4. **Real robots can hurt people.** Ask the user before you start a controller on real hardware.

## What can be installed

| Package | Status | Install |
|---|---|---|
| Super Odometry | {{ pk.so.status }} | [Quick start](/superx-docs/quickstart.html), Docker |
| TartanIMU | {{ pk.imu.status }} | [Install](/superx-docs/imu-odometry.html#install), pip |
| SuperMap | {{ pk.supermap.status }} | No. The README is public, the code is not |
| SuperX navigation | {{ pk.nav.status }} | No |
| [Visual odometry (MSO)](/mso/) | {{ pk.cmo.status }} | No |
| Holosoma-Global | {{ pk.holosoma.status }} | From [Amazon FAR's repository](https://github.com/amazon-far/holosoma/tree/release/holosoma-tracker), under its own terms |

## Connect to Super Odometry

This is the interface most code needs. The JSON file has the full list.

| What | Value |
|---|---|
| Pose to subscribe to | `/state_estimation`, `nav_msgs/Odometry` |
| Health flag | `/state_estimation_health`, `std_msgs/Bool` |
| World frame, sensor frame | `map`, `sensor` |
| ROS | ROS 2 Humble |
| Your topics | Set `imu_topic` and `laser_topic` in `super_odometry/config/<sensor>.yaml` |

- The pose describes the **sensor frame**, not the robot's base. Apply your fixed transform.
- Topic names have no prefix by default. The `PROJECT_NAME` parameter adds one.
- Treat an old pose as no pose. Stop or fall back.

## How to tell that it works

| Package | Check | Source |
|---|---|---|
| Super Odometry | With a [demo dataset](https://drive.google.com/drive/folders/1oA0kRFIH0_8oyD32IW1vZitfxYunzdBr) playing, `ros2 topic echo /state_estimation` prints poses, and RViz shows the path and the map | [README](https://github.com/superxslam/SuperOdom) |
| Super Odometry, reference trajectory for the demo data | Not published yet | |
| Super Odometry, CPU and memory use | Not published yet | |
| TartanIMU | `from tartan_imu.model.registry import available` lists `Foundation_Model` and `Transformer` | [Docs](/superx-docs/imu-odometry.html#install) |
| TartanIMU, accuracy | The test scores on the model page | [Hugging Face](https://huggingface.co/Tartan-IMU/TartanIMU) |
| TartanIMU, gain over earlier methods | 36% lower trajectory error, as reported by the authors | [README](https://github.com/superxslam/TartanIMU) |

## Known gaps

- Super Odometry targets ROS 2 Humble. SuperMap's README targets ROS 2 Jazzy. We have not published a guide for running both together.
- TartanIMU gives velocity, not position. It is not yet connected to the rest of the stack.
- There is no benchmark with an AI agent on top of SuperX yet.

Something missing? [Open an issue](https://github.com/superxslam/SuperOdom/issues).
