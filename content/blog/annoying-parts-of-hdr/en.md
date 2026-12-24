---
title: "The Annoying Parts of HDR"
date: 2026-12-24
tags: [hdr, video, games]
summary: >-
  Bright rooms, blue TVs, HDR that is SDR in disguise, and an OLED with a mind of its own.
ai: Claude Opus 5.6
---

I like HDR. I have an OLED monitor that can show it, I save my game screenshots in it, and I even made [a test page](https://cheshire0xff.github.io/hdr-test/) for it. So this isn't a rant by someone who thinks it's a gimmick.

But a lot about it is annoying, and none of that is written on the box.

If you don't know what HDR is, here is the short version. SDR, the normal picture, ends at white. HDR has light above white, for lamps, fire and the sun. Brightness is measured in nits, and a normal monitor shows white with 100 to 250 of them. For everything else, there is [my note on HDR](/notes/pixel-formats-and-hdr/).

## In a bright room, HDR can look worse

With SDR, you turn the screen up until you can see something. HDR doesn't work like that. The file says how many nits each spot should have, and it was made in [a nearly dark room](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.2100-3-202502-I!!PDF-E.pdf). A night scene may get only a few nits, and by day, the window wins.

<figure class="demo" id="room-figure">
<figcaption class="demo-title">Try it: a night scene by day</figcaption>
<p class="demo-hint">The same scene on the same TV, simulated the way your eyes would see it. Drag the slider from night to day. HDR keeps to the nits in the file, and SDR is turned up along with the room.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="room-light"><span>The room</span> <output id="room-light-value" for="room-light">10 lux, almost dark</output></label>
<input id="room-light" type="range" min="1" max="3.5" step="0.01" value="1">
</div>
</div>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">HDR, white at 203 nits</p><canvas id="room-hdr" width="672" height="392" role="img" aria-label="A glowing lamp among balls on a checkered floor, as HDR in this room"></canvas></div>
<div class="demo-tile"><p class="demo-label">SDR, white at <span id="room-white">203</span> nits</p><canvas id="room-sdr" width="672" height="392" role="img" aria-label="The same scene as SDR on a screen that is turned up for this room"></canvas></div>
</div>
<p class="demo-readout" id="room-summary" aria-live="polite"></p>
<p class="demo-hint">For a TV that reaches 1,000 nits in HDR and 800 in SDR, with glass that reflects 2% of the room's light.</p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

TV makers know about it. Dolby Vision IQ, for example, [adjusts the picture to the light in the room](https://en.wikipedia.org/wiki/Dolby_Vision). Closing the curtains also works.

## SDR doesn't stop at 100 nits

Studios make SDR for a white of 100 nits, and the sRGB standard says 80. People repeat these numbers as if SDR couldn't be any brighter. But there are no nits in an SDR file. It only says "this is white", and your screen decides how bright that is. Nobody stops you from turning it up.

So if you compare HDR with SDR, do it at the same brightness. Otherwise the brighter one wins, whatever it is called.

## You can fake HDR on a bright SDR monitor

This one is controversial, but it's just logic. HDR gives you higher values and better gradients. The higher values don't need HDR, since an SDR file never says how bright 255 is. So just decide that it's 500 nits. White paper needs only 200 of them, which puts it at 170, and everything from there to 255 is for the lamps. Turn the monitor up to 500 nits, and you have HDR:

<figure class="demo" id="monitor-figure">
<figcaption class="demo-title">Try it: HDR without HDR</figcaption>
<p class="demo-hint"><strong>1.</strong> Drag the slider to the right. Everything gets darker except for the lamp. <strong>2.</strong> Turn up your monitor until the ball on the left looks as it did before. If HDR is on in Windows, use the "SDR content brightness" slider in its display settings instead.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="monitor-nits"><span>255 means</span> <output id="monitor-nits-value" for="monitor-nits">203 nits</output></label>
<input id="monitor-nits" type="range" min="203" max="1000" step="1" value="203">
</div>
</div>
<div class="demo-picture"><canvas id="monitor-picture" width="1344" height="784" role="img" aria-label="A glowing lamp among balls on a checkered floor"></canvas></div>
<div class="demo-buttons"><button type="button" id="monitor-full" hidden>Full screen</button></div>
<p class="demo-readout" id="monitor-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

I did this with a daylight screenshot from Forza. The SDR version, made for a white of 500 nits and shown at 480, looked [almost identical to the HDR original](https://github.com/cheshire0xff/theia/blob/main/docs/HDR_AND_SDR.md).

So what do you lose?

- **The better gradients.** The same 256 values have to cover more light, so skies show bands sooner. With 10 bits, which SDR can have too, you don't even lose that.
- **Everybody else.** The file doesn't say that its 255 was meant as 500 nits. On a normal monitor, the picture is just too dark.
- **Your eyes**, as soon as you open a white window.

And you have to master the picture yourself, for your own monitor. What HDR really adds is that everybody agrees on what the numbers mean.

## Blue is the name of the game

White has a standard too. It is called D65, and it's about the color of daylight. Then you unpack a new TV, and its white is blue. FlatpanelsHD wrote about [a TV from this year](https://www.flatpanelshd.com/review.php?subaction=showfull&id=1787734361) that its default picture is too cool, and that this is what they often see from factory settings. In [an older review](https://www.flatpanelshd.com/review.php?subaction=showfull&id=1400497729), they say why TV makers play with their default settings: to look more impressive in stores.

So here is a question for everybody who does color grading. What is the point of following the standard if your customers all have their blue pushed up?

The best answer I have is this picture, made on two screens and watched on two:

<figure class="demo">
<figcaption class="demo-title">Who gets to see the right colors?</figcaption>
<p class="demo-hint">The blue screens here have a white of 9,300 K. The standard is 6,500 K. The valley is an AI-made picture from <a href="https://cheshire0xff.github.io/image-gallery/">my image gallery</a>.</p>
<div class="demo-tiles demo-tiles--pairs">
<div class="demo-tile"><p class="demo-label">Made on a standard screen, seen on one</p><div class="tinted" role="img" aria-label="A valley with white clouds, in the colors it was made with"></div></div>
<div class="demo-tile"><p class="demo-label">Made on a standard screen, seen on a blue TV</p><div class="tinted" style="background-color: rgb(208 225 255)" role="img" aria-label="The same valley with a blue tint"></div></div>
<div class="demo-tile"><p class="demo-label">Made on a blue screen, seen on a standard one</p><div class="tinted" style="background-color: rgb(255 236 208)" role="img" aria-label="The same valley with a yellow tint"></div></div>
<div class="demo-tile"><p class="demo-label">Made on a blue screen, seen on a TV just as blue</p><div class="tinted" role="img" aria-label="The valley in the colors it was made with"></div></div>
</div>
</figure>

On a blue screen, you take out blue that only you can see. The result is right on a TV that is exactly as blue as yours, and too yellow on every better one. If you follow the standard, the blue TV still makes your movie blue. But it does that to everything else too, and its owner is used to it.

It still hurts a bit. Somebody spends weeks on the colors of a movie, and then the TV's default mode paints over them.

## "HDR" on the box says nothing about the picture

HDR is only a container, and you can put anything into it.

**Games.** Some have HDR, some don't, and some have it and barely do anything with it. Red Dead Redemption 2 came out with "HDR" that turned out to be [the SDR picture, stretched](https://www.engadget.com/2018/10/31/red-dead-redemption-2-not-true-hdr/), so the sun was no brighter than any other white. After the outcry, a patch added a real HDR mode, called Game. The fake one is still there, it's called Cinematic, and [it's the default](https://github.com/KoKlusz/HDR-Gaming-Database/discussions/57). Even where it's done well, there is less of it than you'd think: of my 246 screenshots from The Last of Us, [about half never go above 500 nits](https://github.com/cheshire0xff/theia/blob/main/docs/HDR_AND_SDR.md).

**Movies** can be worse. The Odyssey is out on 4K Blu-ray in HDR, and the brightest thing on the whole disc [has 110 nits](https://www.t3.com/entertainment/streaming/the-odyssey-4k-blu-ray-disappoints-on-purpose-the-lacklustre-hdr-performance-is-meant-to-look-like-that). SDR is made for 100. Its colors [don't go beyond SDR either](https://www.thebrief.news/en/standard/article/52541/deliberate-not-defective-the-dim-hdr-look-of-nolans-the-odyssey-on-4k-blu-ray). And that isn't a mistake: the movie's colorist says that Nolan wanted it this way. Fair enough, it's his movie. But then it's an SDR movie in an HDR box, lol.

## My OLED has opinions of its own

- **The 1,000 nits are only for small things.** When a larger part of the screen gets bright, the monitor dims all of it.
- **One picture changes the other.** I compared two screenshots side by side in full screen and switched one from HDR to SDR. The other one changed too, although it still got the same pixels. With the bright highlights gone, the monitor had light to spare and made everything else brighter.
- **Every HDR mode is a trade.** The "bright" mode makes most of the picture brighter but lowers the peak. And after switching, you have to run the Windows HDR calibration again, or games aim for the wrong peak.

## And good luck showing it to anybody

NVIDIA's app saves HDR screenshots as JPEG XR, a format that browsers don't open. So you convert them, and then it depends on the app. On my phone, the Google Photos app shows them in HDR, and Chrome shows the very same photos in SDR. That is why I made [the test page](https://cheshire0xff.github.io/hdr-test/): it has the same pictures in every format, so you can see what your browser does with each of them.

## So is it worth it?

In a dark room, with something that was made for it, yes. Night scenes with small, very bright lights are where HDR shows what it can do. In plain daylight scenes, you may not even notice it.

Just don't expect the three letters on the box to do the work.
