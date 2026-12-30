---
sitemap: false
slug: imu-odometry
permalink: /superx-docs/imu-odometry.html
layout: superx_docs
title: IMU odometry (TartanIMU)
nav: IMU odometry
summary: One model that predicts a robot's velocity from its IMU alone. It was trained on cars, quadrupeds, drones and people, and needs no light and no geometry.
pkg: imu
meta:
  Input: 6-axis IMU
  Output: 3D body-frame velocity
links:
  Project page: /tartanimu
  GitHub: https://github.com/superxslam/TartanIMU
  Model weights: https://huggingface.co/Tartan-IMU/TartanIMU
  Paper (CVPR 2025): https://openaccess.thecvf.com/content/CVPR2025/papers/Zhao_Tartan_IMU_A_Light_Foundation_Model_for_Inertial_Positioning_in_CVPR_2025_paper.pdf
  Research blog: /blog/imu-foundation-model/
  Data explorer: https://superodometry.com/imuchallenge/data/explorer/
---

## What it does

| | |
|---|---|
| Platforms | Car, quadruped, drone, human |
| Training data | More than 100 hours |
| Reported gain | 36% lower trajectory error (ATE) |
| Released model | ResNet-LSTM with one head per platform |

The paper also describes a Transformer version. Its core is not part of the public release: choosing `model_name: Transformer` raises `NotImplementedError`.

## Install

You need Python 3.10 or later and PyTorch 2.0 or later.

```bash
git clone https://github.com/superxslam/TartanIMU.git
cd TartanIMU
pip install -e .
```

Check the install:

```bash
python -c "from tartan_imu.model.registry import available; print(available())"
# ['Foundation_Model', 'Transformer']
```

## Run the pretrained model

```bash
pip install huggingface_hub
huggingface-cli download Tartan-IMU/TartanIMU --local-dir ./tartanimu_weights

python example/inference_example.py \
  --config ./tartanimu_weights/config/unified.yaml \
  --model ./tartanimu_weights/checkpoints/unified.pt \
  --npz <path/to/trajectory.npz> \
  --motion_type human
```

`--motion_type` tells the model which kind of platform produced the data.

## Prepare your data

Each trajectory is one `.npz` file with synchronized arrays:

| Key | Content |
|---|---|
| `retargetted_ts` | Timestamps |
| `retargetted_imu` | Accelerometer and gyroscope |
| `retargetted_pos` | Ground-truth position |
| `retargetted_quat` | Ground-truth orientation, in `xyzw` order |

Put the files in `train/`, `val/` and `test/` folders under one dataset root. To read another format, add a module in `tartan_imu/dataloader/` and register it in `tartan_imu/utils/registry.py`.

## Train and evaluate

`main_net.py` does both. A YAML file defines the experiment.

```bash
# a short run to check your setup
WANDB_MODE=disabled CUDA_VISIBLE_DEVICES=0 python main_net.py \
  --config ./config/datasets/tartanimu/tartan_imu_multihead_smoke.yaml

# train
CUDA_VISIBLE_DEVICES=0 python main_net.py --config <config.yaml>

# evaluate a checkpoint
CUDA_VISIBLE_DEVICES=0 python main_net.py --config <config.yaml> \
  --checkpoint <path/to/best_model.pt>
```

For the training logger, install with `pip install -e ".[logging]"`. For several GPUs, also set `train.use_multi_gpu: True` in the YAML. Checkpoints go to `<train.out_dir>/checkpoints/`.

| Option | Use |
|---|---|
| `--checkpoint` | Load weights to evaluate or to start from |
| `--resume_from` | Continue a stopped run, optimizer included |
| `--exp_name` | Rename the experiment and its output |
| `--pdb` | Single-process debugging |

## Compare your model

In the summer of 2026 we opened one test for everyone, the [TartanIMU Challenge](https://superodometry.com/imuchallenge/): one model, four kinds of motion, hidden answers. 131 teams took part. The [research blog](/blog/imu-foundation-model/) shows what they found out, what does not work yet, and how to test your own model.

## Limits

- The model outputs velocity. Position comes from integrating it, so error grows with time.
- Using it as an automatic backup inside the SuperX stack is planned, not shown yet.
