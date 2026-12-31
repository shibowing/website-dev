---
sitemap: false
slug: release-status
permalink: /superx-docs/release-status.html
layout: superx_docs
title: Release status
summary: What you can use today, what is still a preview, and what belongs to another project.
---
{% assign pk = site.data.superx_packages %}
| Package | Status | What that means |
|---|---|---|
| [Super Odometry](/superx-docs/super-odometry.html) | **{{ pk.so.status }}** | {{ pk.so.note }} [Code](https://github.com/superxslam/SuperOdom), [demo data](https://drive.google.com/drive/folders/1oA0kRFIH0_8oyD32IW1vZitfxYunzdBr) |
| [IMU odometry (TartanIMU)](/superx-docs/imu-odometry.html) | **{{ pk.imu.status }}** | {{ pk.imu.note }} [Code](https://github.com/superxslam/TartanIMU), [weights](https://huggingface.co/Tartan-IMU/TartanIMU) |
| [SuperMap](/superx-docs/supermap.html) | **{{ pk.supermap.status }}** | {{ pk.supermap.note }} [Project page](https://superodometry.com/supermap) |
| [SuperX navigation](/superx-docs/navigation.html) | **{{ pk.nav.status }}** | {{ pk.nav.note }} [Watch them](/supermap#demos) |
| [Visual odometry (MSO)](/mso/) | **{{ pk.cmo.status }}** | {{ pk.cmo.note }} |
| [Holosoma-Global](/superx-docs/holosoma-global.html) | **{{ pk.holosoma.status }}** | {{ pk.holosoma.note }} [Code](https://github.com/amazon-far/holosoma/tree/release/holosoma-tracker) |

## The words we use

| Status | Meaning |
|---|---|
| Open source | You can download the code from SuperX today |
| Release pending | The paper and the demo are public. The code is not |
| Research preview | You can watch real runs. The code is not released |
| Preview | You can read about it and see results. The code is not released |
| External project | Another group released it and owns it. SuperX can connect to it |

We give no date for code that is not released. This page changes when the code is out.

## SuperX Week

One topic a day from January 4 to 8 on the [research blog](/blog/). These are topics, not code release dates.

| Day | Topic | Post |
|---|---|---|
{% for d in site.data.superx_blog %}{% if d.week %}| {{ d.date | date: "%a %b %-d" }} | {{ d.part }} | {{ d.title }} |
{% endif %}{% endfor %}

## Planned connections

These are goals, not features you can use today:

- The camera pose as the input to SuperMap and Holosoma-Global.
- IMU odometry as an automatic backup when other sensors fail.
- One tool interface for robot applications and AI agents. See the [draft](/superx-docs/navigation.html#planned-tool-interface).
