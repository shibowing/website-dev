---
sitemap: false
layout: superx_post
slug: deployment-layer
permalink: /blog/deployment-layer.html
links:
  SuperX: /superx
  Docs: /superx-docs/index.html
cover: /assets/superx/blog/covers/deployment-layer.svg
cover_alt: "A loop of four steps: deploy, record, score, improve"
hero: /assets/superx/blog/media/degraded.jpg
hero_alt: "Fourteen scenes from robot runs: smoke, dark staircases, long corridors, glass corridors, white walls, darkness and lens flare"
hero_caption: "Scenes from our Super Odometry study: smoke, dark stairs, long corridors, glass, white walls, darkness, lens flare. In each of them, at least one sensor stops telling the truth. Real robot data."
note: "This is an opinion. Where we describe something SuperX does not do yet, we say so."
---
<p class="lead">A robot that works in a demo has finished the first half. The second half is harder: work in the real world for months, and be better at the end than at the start.</p>

{% include superx/note.html n=1 img="/assets/superx/blog/media/long-run.jpg" alt="Map of a 2,966 meter run with the path colored by the kind of difficulty" t="Super Odometry, Science Robotics" u="https://www.science.org/doi/10.1126/scirobotics.adv1818" c="One run through thirteen kinds of bad conditions. After 2,966 meters the end point was off by 20 centimeters." %}

I have spent years on one piece of that second half, the software that tells a robot where it is. We call it Super Odometry.<a class="rf" href="#n1">1</a> It has run for 200 kilometers and 800 hours on robots that fly, drive and walk, through tunnels, smoke and darkness. It went underground with Team Explorer in the DARPA Subterranean Challenge, where the team won the Tunnel Circuit.

Here is what bothers me. **Left alone, it is almost the same system it was on the first day, no matter how many times it has failed.** We got better. The robot, with one small exception that I will come back to, did not.

SuperX is our attempt to change that, in the open. This post explains what we think is missing between a robot that works and a robot that improves, and why that part is hard to build.

## Everyone is arriving at deployment

{% include superx/note.html n=2 cls="tx" t="The second half of embodied AI" u="https://yusenthebot.github.io/blog/posts/agentic-robot-next-half/" c="Yusen Xie (in Chinese). Intelligence comes from the large AI labs. What is left for robotics is a system that stays up and improves on the real robot." %}
{% include superx/note.html n=3 cls="tx" t="The next bottleneck in robotics" u="https://www.primary.vc/articles/the-next-bottleneck-in-robotics" c="Two investors at Primary reach a similar place from the business side: intelligence becomes a commodity, and deployment becomes the bottleneck." %}

Yusen Xie calls it the second half of embodied AI.<a class="rf" href="#n2">2</a> Investors call it the next bottleneck.<a class="rf" href="#n3">3</a> I agree with both, and the reason is simple arithmetic.

Take a job with ten steps. If each step works 90% of the time, the whole job works about 35% of the time. Now let the robot notice a failed step, and recover from seven out of ten of them. The same job works about 74% of the time. Nothing became smarter. The robot only noticed when it was wrong.

### A demo asks whether a robot can do it. Deployment asks whether it knows when it did not.

{% include superx/note.html n=4 cls="tx" t="RoGE, a benchmark for a changing world" u="https://arxiv.org/abs/2612.49708" c="Frontier robot models do substantially worse when something in the scene changes and an action that used to work stops working." %}

In a demo, people stand around the robot and notice for it. In deployment nobody does. And the world does not hold still: new tests show that today's best robot models struggle when a scene changes under them.<a class="rf" href="#n4">4</a>

So the second half starts with a question that sounds too small to matter. Did it work, or not?

## The physical world has no compiler

Coding agents improve software because software talks back. The compiler complains. A test fails. The agent reads the message and tries again.

The physical world does not talk back. A robot stops halfway down a corridor. Did a wheel slip? Did the lidar lose its grip on two smooth walls? Did somebody move a chair? All the robot has is a log full of numbers, and some of those numbers are wrong.

> *"Just record everything. A bigger model will sort it out."*
{: .cl}

It might, if the record were true. Train a model on a wrong trajectory, and it learns the error. Give an agent a wrong position, and it will repair code that was never broken. More data makes this worse, not better, because the mistakes are not random. They gather in the smoke, in the corridor and on the stairs, which is where we most need the robot to learn.

**Before we can ask how to fix the robot, we have to ask what really happened.**

## We were the loop

Looking back, much of our work was about getting one lost fact back at a time.

{% include superx/note.html n=5 video="/assets/superx/blog/media/corridor-risk.mp4" alt="Two maps of the same corridor run. With risk prediction the map follows the corridor, without it the map stops growing" t="SuperLoc" u="/superloc" c="The same corridor twice. Left: the system predicts which direction is about to become unreliable (the bars) and takes that direction from another source. Right: it does not, and the map stops growing. Real data." %}

**How far did I go?** In a long corridor, every meter looks like the last one. Lidar sees two walls and cannot tell how far the robot has moved. SuperLoc predicts that risk, direction by direction, before it does harm.<a class="rf" href="#n5">5</a> Across our tests it cut the average error by 54% compared with earlier methods.

{% include superx/note.html n=6 img="/assets/superx/blog/media/smoke-drive.jpg" alt="Path of an off-road vehicle that drives through smoke, lidar odometry in blue and learned IMU odometry in pink" t="TartanIMU" u="/tartanimu" c="An off-road vehicle drives into thick smoke. Blue: lidar knows the way. Pink: lidar is blind, and the robot continues on its inner sense." %}

**Am I still moving?** In thick smoke, cameras and lidar both go blind. TartanIMU still estimates the motion, from the robot's inner sense alone.<a class="rf" href="#n6">6</a>

{% include superx/note.html n=7 img="/assets/superx/blog/media/chair.jpg" alt="Before and after: a chair next to a table is gone, and the map marks it as disappeared" t="SuperMap" u="/supermap" c="Somebody took a chair away. The map notices, and keeps a note of where it was." %}

**Is this still the same room?** When a robot comes back, things have moved. SuperMap notices what is new and what is gone.<a class="rf" href="#n7">7</a>

The routine was always similar. A robot failed somewhere. We brought the data home, worked out what had really happened, changed the code, and tested again. That is a self-improvement loop. But the part that did the improving was us, and one turn could take a year.

What if it took one night?

## One small wheel already turns

{% include superx/note.html n=8 video="/assets/superx/blog/media/teach-loop.mp4" alt="Two circles that feed each other: a learned IMU estimator and adaptive sensor fusion" t="Reciprocal fusion" u="https://www.science.org/doi/10.1126/scirobotics.adv1818" c="When the lidar and the cameras see well, their poses teach a small network how this robot's IMU feels when it moves. When they go blind, the network takes over." %}

This is the exception I mentioned. Inside Super Odometry there is a small network that reads the IMU. While the lidar and the cameras see well, they know how the robot moves, and that knowledge is a free label. So the network takes notes. Then the smoke comes, the teacher goes blind, and the student carries the robot.<a class="rf" href="#n8">8</a>

Nobody labels anything, and nobody stops the robot to retrain it. It is a very small case of a robot that learns from its own deployment.

What made it possible was not a clever learning rule. The system knew when its own estimate could be trusted, so it knew which seconds were safe to learn from. I think this is the most important thing we have learned, and it is the idea behind all of SuperX.

**A robot can only learn from the moments it understands.**

## What one night needs

{% include superx/note.html n=9 cls="tx" t="A report from a factory" u="https://mp.weixin.qq.com/s/hejgqfqopZrsgS9C1ValpQ" c="In Chinese. A robot tests robotic hands. An AI agent helped build its skills before the shift. By the company's account, it learned the hard step in about five hours." %}

A recent report from a factory shows what a bigger wheel looks like.<a class="rf" href="#n9">9</a> A robot there tests robotic hands. An AI agent helped build its skills before the shift, and during the shift the robot runs code and small policies. The agent is not the worker. It is the engineer.

One detail stayed with me. The team used a camera to check whether a screw was tight. It looked tight, and then the next step failed. They had to measure the force in the fingers as well. With that, the robot could judge its own attempts, and practice alone.

They did not need a smarter algorithm first. They needed to see what had really happened.

And that robot stands at a table that never moves. Ours are sent to places nobody has mapped. Once a robot leaves the room, even "try again" means finding the way back to where it started. **A robot that moves cannot improve itself if it does not know where it is.**

## What SuperX is

SuperX is a system that lets a robot observe itself and the world around it, and keep running when its sensors fail. We ask three things of every quantity it reports.

1. **Observe it.** Where am I? How fast am I moving? What is around me, and what has changed?
2. **Recover it.** When one sensor fails, estimate the same quantity from the others.
3. **Say how far to trust it.** Some things cannot be observed in some places. An IMU alone will always drift. A good system says so.

In short: accurate when it can be, honest when it cannot.

Each part is responsible for one kind of fact, and we will write about one each day this week.

- **Where is my body?** [Super Odometry](https://github.com/superxslam/SuperOdom), and what happens when a controller depends on it. [Tuesday](/blog/estimation-and-control.html).
- **Which sensor should I believe?** [MSO](/mso/), our visual odometry, and how coding agents changed the way we build it. Coming Wednesday.
- **How am I moving, when I can see nothing?** IMU odometry, and the case for robots that feel. [Thursday](/blog/internal-perception.html).
- **What is where, and what has changed?** [SuperMap](/supermap), and what a robot should remember. [Friday](/blog/agentic-navigation.html).

## Then the flywheel can turn

<figure><img src="/assets/superx/blog/covers/deployment-layer.svg" alt="A loop of four steps: deploy, record, score, improve" loading="lazy"><figcaption>The loop a robot needs. Solid: what SuperX supports today. Dashed: not done yet.</figcaption></figure>

Better facts make better models and better code. Those make better deployment. And better deployment brings home more facts.

People call this physical RSI, recursive self-improvement in the real world. Cars already have a version of it: Tesla's FSD gets better with data from the cars on the road. That flywheel belongs to one company. Robot companies such as [Skild](https://www.skild.ai/blogs/self-improvement-physical-world) and [Figure](https://www.figure.ai/news/introducing-the-loop-real-world-reinforcement-learning-at-fleet-scale) are building their own. I do not expect them to give it away, and I do not blame them.

But then a lab with three robots, or a startup with ten, has nothing to stand on. We would like to build the one that everybody can use.

{% include superx/note.html n=10 cls="tx" t="openpilot" u="https://github.com/commaai/openpilot" c="An open driver assistance system. It supports more than 300 car models, and a company builds it together with its community." %}

That is not a strange idea. Cars have openpilot.<a class="rf" href="#n10">10</a> And research labs have an advantage that no single company has: many different robots, in many different places. More than twenty projects already use Super Odometry, on humanoids, drones, off-road vehicles and rescue robots. Today each of them fails alone. Imagine that one lab's failure became a test for all of them.

**That is the goal: what FSD is for cars, for every robot, and in the open.**

## What we have not shown

{% include superx/note.html n=11 chart="rsi-gym.html" t="Physical RSI Gym" u="https://arxiv.org/abs/2612.50975" c="Seven methods. Forgetting an old skill was 2.6 times as common as fitting too closely to a new one." %}

- **The big flywheel does not turn yet.** SuperX can deploy and record. Scoring a run and improving from it come next. Apart from the small wheel above, no robot of ours improves itself today.
- **We do not observe everything.** We cover position, motion, objects and changes. Contact force, friction and load are not in SuperX yet.
- **Improvement is not safe by default.** A recent study tested seven self-improvement methods. Two thirds of the runs with several updates got worse along the way.<a class="rf" href="#n11">11</a> So every old failure has to be replayed before a change is kept.
- **Our navigation is four real runs.** That is a demo, not a success rate.
- **Not everything is open today.** Super Odometry is. The code of SuperMap is not released yet.

And we could be wrong. If a large model can work out what happened from raw video alone, in smoke and in the dark, then our layer is not needed. We have not seen that yet.

## Tell us about your worst day

If you run robots outside the lab, you have a failure that nobody else knows about. [Tell us about it](https://github.com/superxslam/SuperOdom/issues/new). Where was the robot, and where did it think it was?

The gap between those two answers is where the flywheel starts.
