---
sitemap: false
slug: your-robot
permalink: /superx-docs/your-robot.html
layout: superx_docs
title: Tell us about your robot
nav: Tell us about your robot
summary: Using SuperX, or thinking about it? Four short questions. Your answers help us decide which robots and sensors to work on next.
---

<form class="inq" id="inq" action="mailto:shibowing@gmail.com?subject=SuperX%20on%20my%20robot" method="post" enctype="text/plain">
<p class="inq-n">The form writes an email for you, and you decide whether to send it. This page sends nothing and stores nothing. <b>Please leave out confidential information.</b></p>
<div class="two">
<div class="f"><label for="q-rob">Your robot</label><input id="q-rob" name="Robot" type="text" maxlength="160" placeholder="For example: Unitree Go2, a drone, a handheld rig" required></div>
<div class="f"><label for="q-sen">Its sensors</label><input id="q-sen" name="Sensors" type="text" maxlength="160" placeholder="For example: Livox Mid-360, IMU, two cameras" required></div>
</div>
<div class="f"><label for="q-dif">What should it do, and what is difficult today?</label><textarea id="q-dif" name="Problem" rows="5" maxlength="900" required></textarea></div>
<div class="f"><label for="q-org">Your team, lab or company <small>optional</small></label><input id="q-org" name="Team" type="text" maxlength="120" autocomplete="organization"></div>
<p class="inq-b"><button type="submit" class="p">Open the email draft</button><button type="button" id="q-copy">Copy the text instead</button></p>
<p class="inq-s" id="q-msg" role="status" aria-live="polite"></p>
<div class="f" id="q-out" hidden><label for="q-txt">Your message</label><textarea id="q-txt" rows="9" readonly></textarea></div>
</form>

No mail program on this device? Copy the text and send it to [shibowing@gmail.com](mailto:shibowing@gmail.com?subject=SuperX%20on%20my%20robot).

## Need help now?

- Ask a question on [Discord](https://discord.com/invite/Huf2GJx32y).
- Report a bug on [GitHub](https://github.com/superxslam/SuperOdom/issues). The answer will also help the next person.

<script src="/assets/superx/docs/your-robot.js" defer></script>
