---
sitemap: false
layout: superx_post
slug: internal-perception
permalink: /blog/internal-perception.html
links:
  TartanIMU: /tartanimu
  Benchmark: /imuchallenge/
cover: /assets/superx/blog/covers/internal-perception.svg
cover_alt: "A walking figure with a motion sensor and its signal"
hero: /blog/imu-foundation-model/assets/media/handheld.mp4
hero_alt: "A person walks through a dark cave with a sensor in the hand. A line shows the signal of the motion sensor"
hero_caption: "A walk through a cave. The eye sees rock and darkness. A motion sensor feels something else: the body that carries it. The line is a real hand-held signal, not synchronized with the picture."
note: "For the benchmark and the results of the 131 teams, read our earlier post, How far are we from an IMU foundation model? The workshop page lists the speakers and both sides of the panel. The opinions here are ours, not theirs."
---
<p class="lead">You are sitting in a train. The train next to you begins to move, and for a second you are sure that it is you.</p>

Your eyes cannot settle it. *I am moving forward* and *they are moving backward* look exactly the same. What settles it is your body. There was no push, and no tilt. It was the other train.

A robot with only cameras lives in that second all the time. Everything it sees is two motions mixed together, its own and the world's. To know what the world did, it first has to know what it did itself.

This is the fact for today, and we think it comes before all the others: **how am I moving?** More broadly, what is happening to my own body? We call this *internal perception*, and this post is about why we think robots need it, and why we started with the smallest part of it.

## The brain removes itself from the picture

{% include superx/note.html n=1 cls="tx" t="Why you cannot tickle yourself" u="https://doi.org/10.1038/2870" c="Blakemore, Wolpert and Frith, Nature Neuroscience, 1998. The brain predicts the feeling of its own movement, and turns the response down." %}

Try to tickle yourself. It does not work. In 1998, three neuroscientists looked at why.<a class="rf" href="#n1">1</a> When you move your own hand, the brain predicts what you are about to feel, and cancels it. When somebody else does it, there is no prediction, and you feel all of it.

So the brain carries a model of its own body and runs it all the time. It uses the model to answer one question about every signal that comes in: was that me?

Only what is left over is news about the world.

**Before the brain explains the world, it removes itself from the picture.** Most robot perception today starts with the second step. Cameras, lidar and depth all look outward. Then smoke fills the corridor, or the lights go out, and nothing is left.

## We asked the field

{% include superx/note.html n=2 cls="tx" t="Workshop on internal perception" u="https://superodometry.com/interoception/" c="IROS, Pittsburgh, September 2026. The morning panel asked: before a robot can model the world, must it model itself?" %}

Not everybody agrees with this. So in September we put the question on a stage, at a workshop at IROS in Pittsburgh.<a class="rf" href="#n2">2</a> The title of this post is the question of the morning panel, with the question mark removed. Here are [both sides](https://superodometry.com/interoception-panels.html), as fairly as we can put them.

**Yes, the self comes first.** The world only appears once your own motion is subtracted. The brain predicts the results of its own actions. And some facts can never be seen, only felt: how heavy a box is, how hard a foot is pushing.

**No, it will come by itself.** Every time people built structure into a model by hand, a larger model with more data did better. A model that predicts the world well must already contain the body somewhere. A separate module for the self is one more thing that can be wrong.

> *"A large enough model will learn its own body anyway."*
{: .cl}

Maybe it will. We do not need to win this argument, because there is a way to test it. If a model knows its own body, then cover its cameras and ask how it just moved. A model that knows can answer. It does not matter whether the answer comes from a separate module or from somewhere deep inside.

**A self that cannot answer the question is not one a robot can rely on.** So we decided to start with the question, and to make the exam public.

## We started with the inner ear

People have a small organ in the inner ear that feels turning and acceleration. Robots have one too. It is called an IMU. It is small and cheap, it works in the dark, in smoke and in dust, and it is already inside almost every robot.

{% include superx/note.html n=3 chart="one-minute.html" t="How fast it goes wrong" u="/blog/imu-foundation-model/" c="From our benchmark. This is what happens if you only add up the readings, with no learning." %}

It is also hard to use. An IMU does not feel speed. It feels changes of speed, and a small error in every reading. Add up the readings for one minute, and the position is off by about 45 meters on wheels, 90 on legs, and 265 in the hand.<a class="rf" href="#n3">3</a>

So why do we believe in it? Because of what bodies do to the signal.

### Bodies differ. Physics does not.

{% include superx/note.html n=4 img="/assets/superx/blog/media/bodies.jpg" alt="Features of four platforms form separate groups: car, drone, quadruped and human" t="Four bodies, one network" u="/tartanimu" c="What TartanIMU has learned, drawn as points. Nothing but IMU readings goes in, and the four kinds of body form their own groups." %}

A walking body has a rhythm, and the rhythm gives away the speed. A drone has to lean before it can accelerate. A car hardly ever slides sideways. Each body leaves its signature in the signal, and under all of them are the same gravity, contact and inertia.<a class="rf" href="#n4">4</a>

If that is true, one model that has felt many bodies should do better than a model that has felt one. This is what we tested with TartanIMU, on more than 100 hours of data from wheels, legs, drones and people.

<figure>{% include superx/charts/one-model.html %}<figcaption>The same network, trained on one kind of body (grey) or on all four (blue). Learning from other bodies helped every one of them, legs most of all. Source: TartanIMU, CVPR 2025.</figcaption></figure>

This is why we do not see the IMU as just a cheap sensor. We see it as the first organ of something larger.

It is useful today, too. An off-road vehicle drives into smoke so thick that the lidar sees only smoke. The learned inner sense takes over, carries the vehicle through, and hands back when the air clears.

<figure><img src="/assets/superx/blog/media/smoke-drive.jpg" alt="Path of an off-road vehicle. Lidar odometry in blue and learned IMU odometry in pink take turns as the vehicle enters smoke" loading="lazy"><figcaption>Blue: the vehicle finds its way with lidar. Pink: the smoke is too thick, and it continues on its inner sense. Below: what a person next to the track sees at the same moments. Real data.</figcaption></figure>

## Then we took the exam ourselves

Claims are easy. So we built a public test with hidden answers, with 564 recordings on wheels, legs, drones and people. 131 teams took part.

<figure>{% include superx/charts/exam.html %}<figcaption>Average velocity error in the TartanIMU Challenge, lower is better. Source: <a href="/blog/imu-foundation-model/">our benchmark post</a>.</figcaption></figure>

Our own model did not do well. About nine in ten teams beat it, even though it is told which body it is on, and they are not. For the field that is good news. It means that the problem moves when many people push.

{% include superx/note.html n=5 video="/blog/imu-foundation-model/assets/media/mount_small.mp4" poster="/blog/imu-foundation-model/assets/media/mount.jpg" alt="Drawing of a four-legged robot with a motion sensor on its back that is turned a little" t="Turn the sensor by 20 degrees" u="/blog/imu-foundation-model/" c="The error goes up by more than half. At 90 degrees, a model that never practiced this is no better than always answering &ldquo;not moving&rdquo;. Animation." %}

The exam also showed what is still missing. Turn the sensor on the robot by 20 degrees, and the error goes up by more than half, unless the model has practiced with turned sensors.<a class="rf" href="#n5">5</a> Put the model on a body it has never felt, and most of the lead is gone. Drive faster than anything in the training data, and the model cannot imagine it.

You do not fail that way. Tilt your head by 20 degrees, and you still know which way is down. So these models have learned the signal well, but they have not yet learned that there is a body around it. **That is the gap between an IMU model and a sense of self.**

## How a body gets to know itself

Nobody tells a child how fast it is moving. It finds out by moving. We see three ways in which a robot can do the same.

{% include superx/note.html n=6 img="/assets/superx/blog/media/adapt.jpg" alt="Estimated path of a vehicle after 15, 45, 75 and 90 seconds of driving. It gets closer to the true path each time" t="Learning while driving" u="/tartanimu" c="Dotted: the true path. Blue: the estimate from the IMU alone, after 15, 45, 75 and 90 seconds of practice on a new vehicle." %}

**From its own good moments.** When the lidar sees well, it knows how the robot moves, and that is a free lesson for the IMU. TartanIMU was put on a vehicle it did not know, and improved while it was driving.<a class="rf" href="#n6">6</a> This is the small flywheel [from our first post](/blog/deployment-layer.html), and here it turns within minutes.

{% include superx/note.html n=7 cls="tx" t="SSIO" u="https://ssio-imu.github.io" c="Six datasets, no velocity or position labels. Within 0.07 m/s of a method trained with labels. The more unlabeled data, the lower the error, from 15 minutes up to 25 hours." %}

**From nothing but itself.** SSIO learns with no labels at all. Its teacher simply adds up the raw readings over short windows, where that still works. The student learns from those short lessons, and after 20 seconds its error is about six times lower than the teacher's. It comes close to a method that was trained with the answers, and it keeps getting better as it gets more raw recordings.<a class="rf" href="#n7">7</a> Every robot that is switched on produces those for free.

{% include superx/note.html n=8 cls="tx" t="Unified Inertial Encoder" u="https://unified-inertial-encoder.github.io/" c="More than 500 hours of human motion. On a real Unitree G1 the velocity error was 0.099 m/s, with no training trajectories from the real robot." %}

**From other bodies.** People have moved far more than humanoid robots have. The Unified Inertial Encoder learned from human motion, and from the same motion transferred to a humanoid. Then it ran on a real Unitree G1 that it had never been trained on.<a class="rf" href="#n8">8</a> It needed more than the IMU to do so. It also reads the joints, so it knows the shape of the body it is in.

## From the inner ear to the whole body

That last step points to where this goes. An IMU says *that* the body moved. The joints, the motors and the soles of the feet say *why*. Together they could answer questions that no camera can:

- Did I slip, or did the floor move?
- Am I carrying something, and how heavy is it?
- Is my left knee getting weaker than it was last week?

Nobody would call these odometry. But they are all the same question, *was that me, or was that the world?* And they are the questions a robot has to answer before it can learn from a failure. If it dropped the cup because its wrist motor was hot, then practicing the grasp a thousand times will not help.

## What we have not shown

- **The whole-body model does not exist yet in SuperX.** What works today is the inner ear, and the first results with joints.
- **Position from an IMU alone still drifts.** It can bridge a gap. It cannot replace the eyes.
- **A new body is still hard.** In the benchmark, a robot that the models had never met took away most of their lead.
- **That the self must come first.** We showed that it is useful, and that it can be tested. Whether a world model needs it built in is still open. Our workshop did not settle it, and neither does this post.

## The first sense

A newborn calms down when it is rocked, long before it can make sense of what it sees. With robots we did it the other way around. We gave them eyes first, and very good ones. Then we were surprised that they get lost in the dark.

Maybe it is time to go back for the sense we skipped.
