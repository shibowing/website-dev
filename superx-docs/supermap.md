---
sitemap: false
slug: supermap
permalink: /superx-docs/supermap.html
layout: superx_docs
title: SuperMap
summary: A map of objects, not only points. Each object keeps its label, place, relations and history, so a robot can answer "where is the plant?" and notice that it moved.
pkg: supermap
meta:
  Needs: NVIDIA GPU, 16 GB or more
  ROS: ROS 2 Jazzy for live use
  Paper: RSS 2026
links:
  Project page: https://superodometry.com/supermap
  GitHub: https://github.com/superxslam/SuperMap
  Video: https://www.youtube.com/watch?v=TQjTTqEewNQ
---

> **Release pending.** The GitHub repository holds the README and the paper today. The commands below come from that README. They will work only after the code is published there. There is no date yet.

## What it does

- **Keeps identities.** An object stays the same object when it is hidden for a while or the scene changes.
- **Remembers.** The map records how objects change over time. It has run for two hours without a break across a campus.
- **Needs no training.** It combines geometric SLAM with open-vocabulary detectors: Grounding DINO, YOLOE or detections you computed earlier.
- **Runs offline or live** from the same code.

## Requirements

- Ubuntu 22.04 or 24.04
- NVIDIA GPU with at least 16 GB of memory
- Python 3.10 or later
- A ROS 2 Jazzy workspace, for live mode only

## Install

```bash
git clone https://github.com/superxslam/SuperMap.git
cd SuperMap
conda create -n supermap python=3.11 && conda activate supermap
pip install torch==2.5.1 torchvision==0.20.1 torchaudio==2.5.1 --index-url https://download.pytorch.org/whl/cu124
conda install cuda -c nvidia/label/cuda-12.4.0
export CUDA_HOME=$(dirname $(dirname $(which nvcc)))
pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

## Run on a dataset

```bash
python examples/prepare_example_dataset.py   # download the example once
python examples/example.py                   # build the map
```

| Option | Use |
|---|---|
| `--detector yoloe` or `offline` | Detect objects now, or read saved detections |
| `--data_dir <path>` | Your own data |
| `--config <yaml>` | Your own settings |
| `--live` | Open a Rerun window |

## Run live on a robot

Clone the repository into your workspace's `src/` folder under the name `semantic_mapping`. Then:

```bash
colcon build --packages-select semantic_mapping && source install/setup.bash
ros2 launch semantic_mapping semantic_mapping.launch.py
```

**It listens to:** RGB image, `CameraInfo`, `PointCloud2` and `Odometry`. [Super Odometry](/superx-docs/super-odometry.html#outputs) can provide the odometry.

**It publishes:**

| Topic | Content |
|---|---|
| `/obj_points` | Points of each object |
| `/obj_boxes` | A labelled box for each object |
| Annotated images | Detections drawn on the camera view |

Set topics, calibration and the detector in `config/semantic_mapping.yaml`. Set the words it looks for in `config/prompts.yaml`.

## Output format

Both modes write the same JSON for every frame. Each object has:

| Field | Meaning |
|---|---|
| `id` | Stable identity |
| `label` | Object name |
| `center`, `bbox3d` | Position and 3D box |
| `spatial_relations` | How it relates to other objects |
| `status` | Current state in the map |
| `latest_stamp` | Time of the latest observation |

## Cite

```bibtex
@inproceedings{zhao2026supermap,
  title     = {SuperMap: A Spatio-Temporal SLAM System for Visual-Language Navigation},
  author    = {Zhao, Shibo and Chen, Guofei and Zhu, Honghao and Li, Zhiheng and Yao, Changwei and Zantout, Nader and Kim, Seungchan and Wang, Wenshan and Zhang, Ji and Scherer, Sebastian},
  booktitle = {Proceedings of Robotics: Science and Systems (RSS)},
  year      = {2026}
}
```
