---
sitemap: false
slug: contribute
permalink: /superx-docs/contribute.html
layout: superx_docs
title: Contribute
summary: SuperX gets better each time someone runs it somewhere new. Here is what to send, and what makes a contribution easy to accept.
links:
  Open an issue: https://github.com/superxslam/SuperOdom/issues/new
  Discord: https://discord.com/invite/Huf2GJx32y
---

Not sure where something belongs? Ask on Discord first. Each package has its own repository; send code to the repository it changes.

## Add your robot

Send a pull request with:

- the sensor configuration and calibration files,
- a short run log: where it ran, for how long, and what went wrong,
- a clip or a bag, if you can share one.

An accepted robot fills a cell in the [robot and sensor table](/superx-docs/use-cases.html#robots-and-sensors), marked as a community contribution.

## Add your sensor

For a new lidar in Super Odometry, copy the closest `config/<sensor>.yaml`, its calibration file and its launch file. Change the topics, ranges and calibration, and include a short sample recording so others can check it.

## Share your deployment

Open an issue with:

- a clip,
- the robot and its sensors,
- **the pose source** (for example Super Odometry, motion capture or simulation),
- whether it is a real run or a simulation, and the playback speed.

Blur faces and get permission from the people in the clip.

## Share data

Include the sequences, how the ground truth was made and the calibration.

## Add your project to the community wall

If your research uses Super Odometry, [open an issue](https://github.com/superxslam/SuperOdom/issues/new) with your project page, paper, a short video and one sentence on how you use it.

## Report a bug

A useful report has the package and commit, the sensor, the launch command, the full error text and, if possible, a short bag that shows the problem.
