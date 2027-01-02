---
sitemap: false
layout: superx_post
slug: agentic-navigation
permalink: /blog/agentic-navigation.html
links:
  SuperMap: /supermap
  Paper: https://www.roboticsproceedings.org/rss22/p052.pdf
cover: /assets/superx/blog/covers/agentic-navigation.svg
cover_alt: "A chair that moved from one room to another"
hero: /assets/superx/blog/media/boardgame.mp4
hero_alt: "A small robot drives through a lounge to a shelf with board games"
hero_caption: "A real run. The robot hears one sentence, asks its map where the board games are, and drives there. The shelf was not in view when it started."
note: "SuperMap is a research system, published at RSS 2026. The paper, the demos and the dataset are public. The code is not released yet."
---
<p class="lead">&ldquo;I want to play a board game. Fetch me one from the shelf.&rdquo; The shelf is not in view. A robot that only looks through its camera has nothing to go on. A robot that was here yesterday does.</p>

But what should it have kept from yesterday? Every image? A three-dimensional model of the whole floor? One sentence, "there is a shelf in the lounge"? And what if somebody moved the shelf this morning?

These are questions about memory. We have worked on them for a while with a system called SuperMap. Now that large models can reason and call tools, we think the answers are changing. This post is about what a robot should remember, in which form, and what it should forget.

It is also the last fact in our series: **what is around me, and what has changed?**

## What we built, and what it taught us

SuperMap builds a map of objects while the robot moves. Each object gets a name, a place in meters, and a history. It uses object detectors that already exist, and geometry. Nothing in it had to be trained.

The test we like best is a simple one. A robot explores an area of 30 by 20 meters. Then we changed six things. We took away a chair, a plant and a trash can. We added a bucket, a cart and a safety sign. Then the robot came back.

<figure class="scroll wide"><img src="/assets/superx/blog/media/six-changes.jpg" alt="Six pairs of images, before and after: a bucket, a cart and a sign appear, and a chair, a plant and a trash can disappear. The map marks each change" loading="lazy"><figcaption>All six changes, before (top row of each box) and after. From left to right: what the camera saw, the 3D points, and the map of objects. Source: SuperMap, RSS 2026, Figure 3.</figcaption></figure>

{% include superx/note.html n=1 chart="six-recall.html" t="Not equally easy" u="https://www.roboticsproceedings.org/rss22/p052.pdf" c="1.00 means that the change was seen every time it could be seen. The cart and the trash can were missed most often." %}

It found all six, though not equally well.<a class="rf" href="#n1">1</a> Look at the chair in the lower left box. The map does not simply delete it. It keeps the chair in grey, with the place where it was. *There used to be a chair here* is a different fact from *there is nothing here*.

{% include superx/note.html n=2 video="/assets/superx/blog/media/campus.mp4" alt="Panorama images with labeled objects next to a growing map of a campus" t="Two hours across a campus" u="/supermap#demos" c="One map, outdoors and indoors, with every object found along the way. Real data." %}

The same system kept one map over a run of two hours across a campus.<a class="rf" href="#n2">2</a> And in four real runs, on a wheelchair and on a small wheeled robot, a language model used the map to find an object from a sentence. In one test there were four identical whiteboards, and the robot had to choose the right one. A picture cannot tell them apart. Their places can.

## Seeing is not remembering

Large vision models recognize almost anything in an image. It is tempting to think that this solves memory too. It does not. A model that sees a chair does not know that it is the same chair as yesterday, or that it was in the other room last week. Recognition is about what. Memory is about *which one*, *where*, and *since when*.

> *"Give the model a longer context, and it will remember everything."*
{: .cl}

{% include superx/note.html n=3 chart="remember.html" t="ST-VLN" u="https://arxiv.org/abs/2610.38318" c="Three kinds of memory, one task: follow an instruction through a building. In simulation." %}

A recent study tested this directly. The same model had to follow instructions through buildings, with three kinds of memory. Given the last eight views, it reached its goal 19% of the time. Given its whole history, cut to fit, it did worse: 17%. Given short notes, each tied to the place where it was written, it reached 26%.<a class="rf" href="#n3">3</a>

None of these numbers is high. But the order is what matters. **More memory did not help. Memory with a place did.**

## A robot needs two memories

{% include superx/note.html n=4 cls="tx" t="People have both as well" c="You do not use a map of your house to open the kitchen door. You do use one to know that the kitchen is where you left your keys." %}

We think the confusion about maps comes from treating robot memory as one thing. It is two, and they want opposite designs.<a class="rf" href="#n4">4</a>

<figure>{% include superx/charts/two-memories.html %}<figcaption>Two memories with different jobs. Drawing, not measured data.</figcaption></figure>

**Short-term memory needs no map.** To walk through a door, you look at the door. What counts is the last few seconds: the handle, the gap, the person who is stepping aside. It is best kept as images inside a model that reacts. Writing it all into a map would be slow, and out of date a moment later.

**Long-term memory needs a map.** To know which door, you need something that lasts. Which room, how far, what was there last night, what is different now. It has to survive a restart. It should be readable by another robot, and by a person. And when it is wrong, somebody has to be able to correct one line of it, without training a model again.

A system that has only the first memory gets lost. A system that has only the second walks into people.

## VLN is a part of this, not the opponent

{% include superx/note.html n=5 cls="tx" t="AgenticNav" u="https://arxiv.org/abs/2606.10577" c="A language model steers with tools, a compact map image and a way to look back at old views. 76% success on a standard test in simulation, without training." %}

Vision-language navigation, or VLN, usually means a model that turns images and an instruction into the next movement. It is tempting to ask whether maps or VLN will win. We think it is the wrong question. VLN is very good at exactly what short-term memory is for. And the newest systems of that family have started to add maps, notes and tools.<a class="rf" href="#n5">5</a> Both sides are walking toward the same place.

**VLN gets you through the door. The map tells you which door.**

Here is how we would like the two to work together. Somebody says: *bring me the game we played last night.*

<ol class="steps">
<li><b>Ask the long-term memory.</b> Where was the game last seen? On a table in the lounge, at nine in the evening.</li>
<li><b>Plan in meters.</b> The lounge is down the hall. It takes a minute.</li>
<li><b>Let the short-term memory drive.</b> The door is half open and somebody is standing in it. No map knows that, and none is needed.</li>
<li><b>Look.</b> The table is empty.</li>
<li><b>Ask again.</b> Where does this game usually go? Back to the shelf. Try the shelf.</li>
<li><b>Write it down.</b> The game is on the shelf, seen at five past ten.</li>
</ol>

To be clear about what exists: the first two steps run on real robots today. The third is done by an ordinary planner, not by a VLN model yet. The last three are the system we are building toward.

Step five is the one we care about most. A robot without long-term memory would start to search the building. This one has a second guess, and a reason for it.

## What should a robot forget?

If memory lives in a map, a new question appears. A robot that runs for a year cannot keep everything, and it should not. Three ideas look right to us.

### Keep what surprised you.

{% include superx/note.html n=6 cls="tx" t="Worth Remembering" u="https://arxiv.org/abs/2606.03787" c="Keeps an episode only if it was surprising, and adds it to a map of objects. At least 12% better than earlier robot memories at several kinds of questions about the past." %}

A hundred walks through the same quiet hall are worth one line. The day there was a spill is worth a page. A recent paper does exactly this. It keeps an episode only if the robot did not expect it.<a class="rf" href="#n6">6</a>

### Lose confidence before you lose the fact.

SuperMap holds a score for how likely it is that each object is still there. Seeing it again raises the score. Looking at the place and not seeing it lowers the score. An object leaves the present slowly, and stays in the history.

### Give every memory an address.

{% include superx/note.html n=7 cls="tx" t="HAM-VLN" u="https://arxiv.org/abs/2607.29600" c="The agent writes its own notes into a graph of places, and failures are part of the notes. It needs 65% less context than earlier methods." %}

This is the one we believe in most. Suppose a robot fails at a door, because the handle is stiff. Where should that lesson go? Not into the weights of a network, where it would change how the robot treats every door. It belongs at *that* door. The next time the robot comes near, the note is there. When somebody repairs the handle, the note can go.<a class="rf" href="#n7">7</a>

**A memory needs an address, and the best address for a robot is the place where it happened.**

This is where the map meets [the flywheel from our first post](/blog/deployment-layer.html). A robot learns from deployment only if it can find the lesson again when it matters.

## The best argument against us

{% include superx/note.html n=8 cls="tx" t="DejaVenu" u="https://arxiv.org/abs/2612.06469" c="A memory from RGB images only. On a real benchmark with twelve changing scenes, it beat eleven other memories by 14.3 points at knowing which objects were still there." %}

Last month, a paper argued that precise geometry is no longer needed for a robot's memory, and its results are strong. Its memory has no meters in it. It stores places by how they look, and it beat eleven other memories at keeping track of changes.<a class="rf" href="#n8">8</a>

We take it seriously, for a reason that the authors share with us: geometric maps are expensive to maintain, and errors add up over a long deployment. If the position drifts, the map is wrong, however good the detector is. It is why the other posts of this week are about position.

But look at what that system keeps. It keeps *places*, with objects attached, and it updates and forgets place by place. So we agree on the main point. Memory needs an address. We only disagree about how to write the address.

We still write it in meters, for three practical reasons. Another robot, with another camera, can use it. A planner can turn it into a path. And a person can check it with a tape measure. It may well be that the best systems will keep both.

## What we have not shown

- **A success rate for navigation.** We have four real runs. They are demonstrations.
- **A comparison with a VLN model.** We have not run one, and VLN is not connected to SuperMap yet.
- **A robot that searches again.** When the object is gone, our robot does not go and look for it by itself yet.
- **Lessons stored at places.** It is the idea we believe in most, and we have not built it.
- **Crowds.** People and other fast objects are still a limit of the map. So is the list of object names, which has to be given in advance.

## One question to end the week

This week was about facts. Where my body is, which sensor to believe, how I am moving, what is around me, and what has changed. None of them is intelligence. But without them, an intelligent robot wakes up every morning as if it were the first day.

So here is the question we will keep working on, and we would like to hear your answer. **If your robot could keep only one memory from today, which one should it be, and where should it put it?**
