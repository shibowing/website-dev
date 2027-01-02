---
sitemap: false
layout: superx_post
slug: estimation-and-control
permalink: /blog/estimation-and-control.html
links:
  Super Odometry: /
  Holosoma-Tracker: https://amazon-far.github.io/holosoma-tracker/
cover: /assets/superx/blog/covers/estimation-and-control.svg
cover_alt: "State estimation and control connected in both directions"
hero: /assets/superx/blog/media/stairs-spot.mp4
hero_alt: "A four-legged robot climbs a staircase. A line at the bottom shows the signal of a motion sensor"
hero_caption: "Every step shakes the sensors that tell the robot where it is. The line is a real motion signal from a legged robot, not synchronized with the picture."
note: "Holosoma-Tracker is an external project, released by Amazon FAR. Shibo Zhao is a co-author of both Super Odometry and Holosoma-Tracker. All humanoid numbers are from the Holosoma-Tracker paper."
---
<p class="lead">Every step a humanoid takes shakes its own eyes. The foot hits the ground, the head moves, and the estimate of where the robot stands gets a little worse. Then the next step is planned from that estimate.</p>

So a humanoid can repeat a motion perfectly and still miss the table. Every joint did what it was told. The robot was simply standing in the wrong place.

In [our first post](/blog/deployment-layer.html) we said that a robot needs the facts before it can learn. This post is about the first fact: **where is my body in the world?** Our claim is that state estimation cannot answer it alone, because the controller keeps changing the answer. The two have to be designed together.

## A perfect motion in the wrong place

Many humanoid controllers today are *trackers*. They are given a reference motion, often from a person, and they make the robot follow it. There are two kinds.

A **local** tracker follows the motion relative to its own body. It never asks where it is in the room. A **global** tracker is also told its position in the world, so it can see that it has drifted, and step back.

{% include superx/note.html n=1 cls="tx" t="Holosoma-Tracker" u="https://arxiv.org/abs/2611.40248" c="A humanoid tracker with open code, trained only on public motion data. Its global version can take its position from Super Odometry, which uses the lidar on the robot's head and reports 200 times per second." %}

The Holosoma-Tracker team put both on a real Unitree G1 and measured them with motion capture.<a class="rf" href="#n1">1</a>

<figure>{% include superx/charts/root-error.html %}<figcaption>Source: Holosoma-Tracker, Table 3. Super Odometry runs on the robot's own lidar. Motion capture needs cameras in the room, so it shows what a nearly perfect position would give.</figcaption></figure>

Look at the two bars of each row. For the local trackers, the error at the end is about twice the average. That means it is still growing when the clip stops. For the global trackers, the two bars are about equal. The error does not grow, because the robot keeps correcting it.

> *"The tracking error is 29 millimeters. The problem is solved."*
{: .cl}

This is the sentence we want to warn about. Measured on the body alone, the local tracker and the global one with Super Odometry are close: 28.7 and 31.8 millimeters. By the usual score, nothing is wrong with the local tracker. But when the clip ends, it stands more than a meter from where it should be.

{% include superx/note.html n=2 cls="tx" t="Teleoperate once, replay blind" u="https://amazon-far.github.io/holosoma-tracker/" c="Figure 1 of the paper, and a video on the project page. A person teleoperates a pick-and-place once. The robot then repeats it with no camera." %}

Does that meter matter? It decides whether the robot can do the job. In one test, a person teleoperated the robot through a pick-and-place task once. Then the robot repeated it blind, with Super Odometry as its only source of position. The bottle ended up on its target.<a class="rf" href="#n2">2</a> A motion that ends a meter away cannot do that, however beautiful it is.

## The estimate changes the control

It sounds as if the recipe is simple: take a good controller, add a good position. It is not, and the reason is what we find most interesting.

### The controller has to be trained for a position that can fail.

In training, a robot in simulation knows its position exactly, at every instant. On a real robot the position arrives late, drifts, and sometimes does not arrive at all. A controller that has never seen this will believe a wrong position with full confidence, and walk toward it.

So the version that runs with Super Odometry is trained differently. It gets one extra input that says whether the position is valid. And in about half of its training, the position is taken away. It learns to use a position when there is one, and to fall back to local tracking when there is none.

**The estimator does not have to be perfect. It has to be honest, and the controller has to be listening.**

### Correcting a position costs steps.

A robot can only change where it stands by stepping. On the same clips, the global tracker with Super Odometry took 1.5 times as many steps as the reference motion. The local one took 0.94 times as many. Every centimeter of noise in the position may become a small step that nobody asked for, and every extra step shakes the sensors again.

That is the loop. It does not show up if you test the two parts one at a time.

## The control changes the estimate

This direction gets much less attention.

{% include superx/note.html n=3 video="/assets/superx/blog/media/corridor-risk.mp4" alt="Map of a corridor with bars that show how reliable each direction is" t="SuperLoc" u="https://arxiv.org/abs/2412.02901" c="The bars show how well each direction can be determined at this moment. In a corridor, one of them falls. Left: the system reacts. Right: it does not." %}

How a robot moves decides how good its next estimate can be. A hard landing puts a spike into the motion sensor. A fast turn bends the lidar scan. A robot that faces a long flat wall has nothing to hold on to in one direction, and a small turn of the head could fix it.

Super Odometry already knows when this happens. Its SuperLoc module predicts a risk for each direction of motion, before the estimate goes wrong.<a class="rf" href="#n3">3</a>

{% include superx/note.html n=4 video="/assets/superx/blog/media/stairs-map.mp4" alt="A map of a staircase over several floors grows as the robot climbs" t="Several floors" u="/superloc" c="On stairs, the height is the hard part. Over 270 meters, 8% of the map was more than 10 cm off. For the next best method in the test it was 58%. Shown at 16 times real speed." %}

On stairs, for example, the floor gives little information about height. SuperLoc sees this coming and takes the height from another source.<a class="rf" href="#n4">4</a>

But notice who reacts. It is the estimator, on its own. Today no controller in our stack listens to this signal. **The robot knows that it is about to lose its balance in the map, and its legs are not told.**

## Two fields, two assumptions

Why did this stay open for so long? We think because of a clean border between two fields.

People who build state estimation assume that the robot moves smoothly. People who build control assume that the position is exact and on time. Each assumption is reasonable from one side of the border. On a walking robot, both are wrong at the same moment, and each one is wrong because of the other side.

{% include superx/note.html n=5 cls="tx" t="Unified Inertial Encoder" u="https://arxiv.org/abs/2611.10137" c="The authors describe the same loop for learned estimators: good control needs good estimates, and estimators learn only from the motions that today's controllers can make." %}

Learning makes the knot tighter. A learned estimator is trained on recordings of robots, so it only knows the motions that today's controllers can produce. A learned controller is trained on positions, so it only knows the errors somebody thought of adding. Each inherits the limits of the other.<a class="rf" href="#n5">5</a>

### Simulation hides the problem.

Here is the result we find most telling. The team replayed every hardware run in simulation, with the same code and the same settings. Simulation predicted the body pose well. It did not predict the drift. In simulation the local tracker drifted much less than another strong tracker, SONIC v1.1. On the real robot, the two drifted about equally far.

It makes sense. In simulation the position is free, so the loop between estimation and control is cut before the test begins. A benchmark that cuts the loop cannot tell you how the loop behaves.

## What we mean by co-design

{% include superx/note.html n=6 cls="tx" c="<b>How fast is the loop?</b> In these tests the controller ran at 50 Hz on the robot. Super Odometry ran at 200 Hz on a laptop next to it." %}

We do not mean one team, or one network. We mean that three things should cross the border, in both directions.<a class="rf" href="#n6">6</a>

<figure><img src="/assets/superx/blog/covers/estimation-and-control.svg" alt="State estimation tells control where the robot is and how sure it is. Control tells state estimation how it will move next" loading="lazy"><figcaption>Solid: shown on a real robot. Dashed: still open.</figcaption></figure>

1. **The position, with the time it was measured.** A position without a time is already wrong on a robot that moves.
2. **How far to trust it, in each direction.** Not one number. A robot in a corridor is sure about left and right, and unsure about forward.
3. **The motion the controller plans to make next.** If the estimator knows that a foot lands in a tenth of a second, the spike is no surprise.

With these, a robot could do what people do in the dark. Slow down when it is unsure. Put the foot down softly. Turn toward something it can recognize.

And the two should be tested together: on hardware, with delay, with missing messages, over minutes and not seconds.

## Why not one network for everything?

A fair question. If estimation and control are one loop, why not train one network from sensors to motors and let it find the best solution?

It may come to that. For short motions, trackers without any position already do very well. But we see two reasons to keep a position that people can read. The first is the meter above: a robot that has to return to a place needs to know where that place is. The second is repair. When a robot misses the table, somebody has to find out which half was wrong, a person today and an agent soon. In one large network, that question has no answer.

## What we have not shown

- **A controller that acts on the doubt of its own estimator.** The controller knows if the position is valid. It does not know in which direction it is weak. That is the experiment we want to do next.
- **That Super Odometry is good enough.** With motion capture, the position error is about half as large. Part of that gap is ours to close.
- **That it all fits on the robot.** In these tests, Super Odometry ran on a laptop beside it.
- **Long runs.** The clips are 13 to 32 seconds. Deployment is hours.

## One question for your next failure

Next time your humanoid misses, do not ask how to make the controller better, or the estimator better. Ask which of the two was wrong first.

If you cannot tell from your logs, that is the first thing to fix. A robot that cannot tell either has no way to learn from it.
