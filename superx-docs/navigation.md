---
sitemap: false
slug: navigation
permalink: /superx-docs/navigation.html
layout: superx_docs
title: SuperX navigation
nav: SuperX navigation
summary: Ask for something in plain language. The robot finds the object in SuperMap and drives to it.
pkg: nav
meta:
  Shown on: Wheelchair and mecanum base
  Builds on: SuperMap, Super Odometry
links:
  Project page: /supermap#demos
  Watch the runs: /supermap#demos
---

> **Research preview.** This page explains how it works and what has been shown. The code is not released, so there is nothing to install yet.

## How it works

1. **Know the place.** [Super Odometry](/superx-docs/super-odometry.html) tracks the robot's pose. [SuperMap](/superx-docs/supermap.html) turns what it sees into a map of objects.
2. **Understand the request.** A sentence such as "fetch me a board game from the shelf" is matched to an object in the map.
3. **Go there.** The object's position becomes the goal, and the robot drives to it.

## Shown so far

Four real runs on two robots, all using SuperMap with Super Odometry's pose:

| Robot | Request leads to |
|---|---|
| Wheelchair | Plant, then fire extinguisher |
| Mecanum base | Board game shelf |
| Mecanum base | Bookshelf, then plant |
| Mecanum base | Painting, then fridge |

These are individual runs, not a success-rate benchmark.

## Planned tool interface

The aim is a small set of calls that a robot application or an AI agent can use. **This interface is planned.** It is not in the clips, and names may change.

| Call | Purpose |
|---|---|
| `localize()` | Where am I? |
| `map()` | Build the 3D map |
| `query_map(question)` | What is around me, and where? |
| `navigate(goal)` | Go there safely |
| `track_motion(motion)` | Whole-body motion on a humanoid |
