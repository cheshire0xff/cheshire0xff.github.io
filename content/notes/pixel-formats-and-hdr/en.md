---
title: "Pixel Formats, Color and HDR"
date: 2026-12-23
tags: [video, color, hdr, graphics]
summary: >-
  What the numbers in a video frame mean: Y′CbCr, chroma subsampling, NV12 and P010, transfer functions, primaries, tone mapping and gain maps, with figures to try them on.
ai: ChatGPT, Claude Opus 5.6
---

## What this note explains

A video frame is a long list of numbers. To show it, a program has to know five things about them. Don't worry about the names yet, since each of them is explained later:

1. **Matrix and range**: how brightness and color values turn into red, green and blue.
2. **Layout**: which bytes belong to which pixel.
3. **Transfer function**: how much light a value stands for.
4. **Primaries**: which red, green and blue are meant.
5. **Reference**: how bright white is.

If a program gets one of them wrong, there is usually still a picture, but it looks washed out, tinted or far too bright.

Ordinary video is called **SDR**, for standard dynamic range. **HDR**, high dynamic range, can also show things much brighter than white paper, such as lamps and the sun. It is made of the same kind of numbers, but the last three points of the list change.

The note takes the five in order. Then it shows how an HDR picture is fitted to a screen that isn't bright enough for it, and how HDR works on the desktop. How frames are compressed is a separate topic: [How Video Compression Works](/notes/video-compression/).

[toc]

---

## 1. Brightness and color, apart

A screen needs red, green and blue for every pixel. Video stores something else: one value for the brightness and two for the color. There are two reasons. The eye sees much finer detail in brightness than in color, so once the two are apart, the color can be stored more coarsely (section 2). And the split makes a video easier to compress, as you will see further down.

The brightness is a weighted sum of red, green and blue. The two color values say how far blue and red are from it:

$$\begin{aligned}Y'&=0.2126\,R'+0.7152\,G'+0.0722\,B'\\ C_b&=\frac{B'-Y'}{1.8556}\\ C_r&=\frac{R'-Y'}{1.5748}\end{aligned}$$

This is **Y′CbCr**, often loosely called YUV. Y′ is the **luma**, the brightness. Cb and Cr are the **chroma**, the color. Green counts most because it adds most to how bright a color looks. The two divisors only scale the color values to a range from −0.5 to 0.5. (The marks on R′, G′ and B′ say that these are the values from a file, not amounts of light. Section 5 explains the difference.)

Some examples, with red, green and blue from 0 to 1:

| Color | Y′ | Cb | Cr |
| --- | ---: | ---: | ---: |
| White (1, 1, 1) | 1 | 0 | 0 |
| Gray (0.5, 0.5, 0.5) | 0.5 | 0 | 0 |
| Red (1, 0, 0) | 0.21 | −0.11 | 0.5 |
| Blue (0, 0, 1) | 0.07 | 0.5 | −0.05 |

White, black and every gray have no color, so both of their color values are 0.

<figure class="demo">
<figcaption class="demo-title">A picture taken apart</figcaption>
<p class="demo-hint">In the two color parts, gray stands for 0, which means no color. Nearly all the detail is in the brightness.</p>
<div class="demo-tiles demo-tiles--pairs">
<div class="demo-tile"><p class="demo-label">The picture</p><img src="assets/parts-picture.webp" width="420" height="280" loading="lazy" alt="A rock in a meadow with yellow and purple flowers, above a turquoise lake"></div>
<div class="demo-tile"><p class="demo-label">Y′: brightness</p><img src="assets/parts-y.webp" width="420" height="280" loading="lazy" alt="The same view in black and white, with every blade of grass"></div>
<div class="demo-tile"><p class="demo-label">Cb: blue or yellow</p><img src="assets/parts-cb.webp" width="420" height="280" loading="lazy" alt="Mostly flat patches. The grass is yellow, the rock gray, and the purple flowers are blue."></div>
<div class="demo-tile"><p class="demo-label">Cr: red or green</p><img src="assets/parts-cr.webp" width="420" height="280" loading="lazy" alt="Nearly flat gray. The yellow flowers are red, and the lake is green."></div>
</div>
</figure>

**The matrix.** Y′CbCr is only another way of writing red, green and blue, and the weights are the rule for it. A player uses the same rule backward to get red, green and blue again. Several such rules are in use, and each is called a **matrix**:

| Standard | Red | Green | Blue |
| --- | ---: | ---: | ---: |
| BT.601 | 0.299 | 0.587 | 0.114 |
| BT.709 | 0.2126 | 0.7152 | 0.0722 |
| BT.2020 | 0.2627 | 0.6780 | 0.0593 |

DVDs and JPEG use BT.601, HD video uses BT.709 (as the formulas above do), and HDR and some 4K video use BT.2020. The names are the numbers of international TV standards. Each matrix has its own divisors, worked out from its weights so that the color values still end exactly at −0.5 and 0.5. The weights always add up to 1, so Y′ never goes beyond 1 either. (In mathematics, a matrix is a table of numbers, and the three formulas can be written as one.)

Here is a single color, written with two of them. It is a green with no red or blue in it, (0, 200, 0) on the usual scale from 0 to 255. The results are rounded:

| | With BT.709 | With BT.601 |
| --- | ---: | ---: |
| Y′ | 0.7152 × 200 = 143 | 0.587 × 200 = 117 |
| Cb | (0 − 143) / 1.8556 = −77 | (0 − 117) / 1.772 = −66 |
| Cr | (0 − 143) / 1.5748 = −91 | (0 − 117) / 1.402 = −84 |

The numbers differ, but they stand for the same green. Read with its own matrix, each set gives (0, 200, 0) back. For BT.709, red is 143 − 1.5748 × 91 = 0, blue is 143 − 1.8556 × 77 = 0, and green is then 143 / 0.7152 = 200. Read with the wrong matrix, the numbers give another green:

<figure class="demo">
<figcaption class="demo-title">The BT.709 numbers, read with two matrices</figcaption>
<p class="demo-hint">Both halves are Y′ = 143, Cb = −77 and Cr = −91.</p>
<div class="demo-halves"><p class="demo-label">Read with BT.709</p><p class="demo-label">Read with BT.601</p></div>
<div class="swatch swatch--numbered" role="img" aria-label="Two greens side by side. The right one, read with BT.601, is brighter."><span style="background: rgb(0 200 0); color: #000">0, 200, 0</span><span style="background: rgb(16 234 6); color: #000">16, 234, 6</span></div>
</figure>

So a file has to say which matrix it was written with.

**A matrix says nothing about the real color.** It only turns three numbers into three others. Which green (0, 200, 0) really is depends on the primaries, a separate label that section 6 explains. The two are easy to mix up, because BT.709 is the name of a matrix and also of a set of primaries.

**What a matrix is good for.** By itself it makes nothing smaller. There are still three numbers for every pixel, and read back with the same matrix, every color is as before, apart from rounding. But it makes the encoder's work easier. Take a gray pixel beside a lighter one:

| | Gray | Lighter gray |
| --- | ---: | ---: |
| Red, green, blue | 100,&nbsp;100,&nbsp;100 | 150,&nbsp;150,&nbsp;150 |
| Y′, Cb, Cr | 100, 0, 0 | 150, 0, 0 |

Written as red, green and blue, all three numbers change. Written as Y′CbCr, only the first one does. Most of the detail in a picture is like that: lighter and darker spots of nearly the same color. So Cb and Cr stay almost flat, as in the pictures above, and an encoder needs few bits for what is flat.

Here is one photo, compressed with H.264 in four ways. All four are equally close to the original in brightness:

| Compressed as | Size |
| --- | ---: |
| Red, green and blue | 400 kB |
| Y′CbCr with BT.709 | 230 kB |
| Y′CbCr with BT.601 | 230 kB |
| Y′CbCr with BT.709, color stored more coarsely | 200 kB |

So having a matrix matters a lot, and which one hardly at all.

**Why not one matrix for everything?** It would have worked, and JPEG does just that: its pictures are practically always written with BT.601, whatever their primaries are. But Y′ is meant to be the brightness, and how much red, green and blue add to it depends on the primaries. So when TV got new ones, the weights were worked out again. BT.601 has those for the American color TV of 1953, BT.709 those for HD, and BT.2020 those for 4K and HDR. As the table shows, that gained next to nothing, and the price is that every player has to know which matrix a video was written with.

**The range.** With 8 bits, each value is stored as a whole number from 0 to 255, its **code**. Computer images use all of them, which is called **full range**. Video uses fewer: black is 16, white is 235, and the color values run from 16 to 240, with 128 for no color. That is **limited range**. The green from above, written with BT.709, is stored as 139, 60 and 48. The spare codes were room for analog equipment that overshot a little, and the habit has stayed. With 10 bits, all of these numbers are four times larger. If limited range is shown as full, black comes out dark gray.

## 2. Chroma subsampling

Since eyes miss fine detail in color, video stores it at a lower resolution: neighboring pixels share one **color sample**, which is one Cb and one Cr. This is **chroma subsampling**. Here are the three usual ways to store a strip of 4×2 pixels:

<figure class="demo">
<figcaption class="demo-title">What is stored, and what comes out</figcaption>
<p class="demo-hint">Every pixel keeps its own brightness. Pixels that share a color get the average of theirs, so on the right they differ only in brightness. In the middle, all colors are drawn equally bright, which is why yellow looks like olive there.</p>
<div class="sampling">
<p class="demo-label">Y′: brightness</p><span></span><p class="demo-label">Cb and Cr: color</p><span></span><p class="demo-label">Together</p>
<p class="sampling-name"><strong>4:4:4</strong> has <strong>4</strong> colors in the first row and <strong>4</strong> new ones in the second.</p>
<svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#7e7e7e"/><rect x="1" width="1" height="1" fill="#6b6b6b"/><rect x="2" width="1" height="1" fill="#d5d5d5"/><rect x="3" width="1" height="1" fill="#a1a1a1"/><rect y="1" width="1" height="1" fill="#4c4c4c"/><rect x="1" y="1" width="1" height="1" fill="#9e9e9e"/><rect x="2" y="1" width="1" height="1" fill="#ababab"/><rect x="3" y="1" width="1" height="1" fill="#565656"/></svg><span>+</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#e35dab"/><rect x="1" width="1" height="1" fill="#ab69e2"/><rect x="2" width="1" height="1" fill="#9a8400"/><rect x="3" width="1" height="1" fill="#4c9632"/><rect y="1" width="1" height="1" fill="#647ee4"/><rect x="1" y="1" width="1" height="1" fill="#3591a9"/><rect x="2" y="1" width="1" height="1" fill="#c47422"/><rect x="3" y="1" width="1" height="1" fill="#da685e"/></svg><span>=</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#e25caa"/><rect x="1" width="1" height="1" fill="#9654cd"/><rect x="2" width="1" height="1" fill="#f0da54"/><rect x="3" width="1" height="1" fill="#6eb854"/><rect y="1" width="1" height="1" fill="#304ab0"/><rect x="1" y="1" width="1" height="1" fill="#54b0c8"/><rect x="2" y="1" width="1" height="1" fill="#f0a04e"/><rect x="3" y="1" width="1" height="1" fill="#b03e34"/></svg>
<p class="sampling-name"><strong>4:2:2</strong> has <strong>2</strong> colors in the first row and <strong>2</strong> new ones in the second.</p>
<svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#7e7e7e"/><rect x="1" width="1" height="1" fill="#6b6b6b"/><rect x="2" width="1" height="1" fill="#d5d5d5"/><rect x="3" width="1" height="1" fill="#a1a1a1"/><rect y="1" width="1" height="1" fill="#4c4c4c"/><rect x="1" y="1" width="1" height="1" fill="#9e9e9e"/><rect x="2" y="1" width="1" height="1" fill="#ababab"/><rect x="3" y="1" width="1" height="1" fill="#565656"/></svg><span>+</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="2" height="1" fill="#c763c7"/><rect x="2" width="2" height="1" fill="#738d18"/><rect y="1" width="2" height="1" fill="#4c87c6"/><rect x="2" y="1" width="2" height="1" fill="#cf6e40"/></svg><span>=</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#c662c5"/><rect x="1" width="1" height="1" fill="#b24eb2"/><rect x="2" width="1" height="1" fill="#c9e36e"/><rect x="3" width="1" height="1" fill="#95af3a"/><rect y="1" width="1" height="1" fill="#195493"/><rect x="1" y="1" width="1" height="1" fill="#6ba6e5"/><rect x="2" y="1" width="1" height="1" fill="#fb9a6c"/><rect x="3" y="1" width="1" height="1" fill="#a54416"/></svg>
<p class="sampling-name"><strong>4:2:0</strong> has <strong>2</strong> colors in the first row and <strong>0</strong> new ones in the second.</p>
<svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#7e7e7e"/><rect x="1" width="1" height="1" fill="#6b6b6b"/><rect x="2" width="1" height="1" fill="#d5d5d5"/><rect x="3" width="1" height="1" fill="#a1a1a1"/><rect y="1" width="1" height="1" fill="#4c4c4c"/><rect x="1" y="1" width="1" height="1" fill="#9e9e9e"/><rect x="2" y="1" width="1" height="1" fill="#ababab"/><rect x="3" y="1" width="1" height="1" fill="#565656"/></svg><span>+</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="2" height="2" fill="#8a75c7"/><rect x="2" width="2" height="2" fill="#a17e2c"/></svg><span>=</span><svg viewBox="0 0 4 2" aria-hidden="true"><rect width="1" height="1" fill="#8874c5"/><rect x="1" width="1" height="1" fill="#7561b2"/><rect x="2" width="1" height="1" fill="#f7d382"/><rect x="3" width="1" height="1" fill="#c39f4e"/><rect y="1" width="1" height="1" fill="#564293"/><rect x="1" y="1" width="1" height="1" fill="#a894e5"/><rect x="2" y="1" width="1" height="1" fill="#cda958"/><rect x="3" y="1" width="1" height="1" fill="#775402"/></svg>
</div>
</figure>

**What the numbers mean.** They describe such a strip. It isn't a 4×4 square: it is 4 pixels wide but always 2 rows high, and the name doesn't mention the height.

- The first number is the width, 4 pixels.
- The second is how many color samples the first row has.
- The third is how many new ones the second row adds: in practice, either as many as the first row has, or 0. A 0 doesn't mean that there is no color. The second row just has none of its own and uses those of the row above.

The three numbers look like amounts of Y′, Cb and Cr, but they aren't: every color sample has both a Cb and a Cr.

| Name | Pixels per color sample | Values per pixel | Used for |
| --- | ---: | ---: | --- |
| 4:4:4 | 1 | 3 | screen capture, editing |
| 4:2:2 | 2 | 2 | cameras, editing |
| 4:2:0 | 4 | 1.5 | almost all video that is streamed or sold |

In 4:2:0, a square of four pixels has four brightness values, one Cb and one Cr. That makes six values for four pixels, or 1.5 each: half of what red, green and blue would need. In a compressed file, it saves less than that (200 instead of 230 kB for the photo in section 1), because nearly flat color needs few bits anyway.

<figure class="demo" id="chroma-figure">
<figcaption class="demo-title">Try it: throw color away</figcaption>
<p class="demo-hint">Both pictures are enlarged, and their brightness always keeps its full resolution. Only the color is averaged over groups of pixels. Switch between 4:4:4 and 4:2:0: the flowers hardly change, but the text gets fuzzy. The last choice goes further than real video, to make the effect plain.</p>
<div class="demo-buttons" role="group" aria-label="Color resolution">
<button type="button" id="chroma-444" aria-pressed="false">4:4:4</button>
<button type="button" id="chroma-422" aria-pressed="false">4:2:2</button>
<button type="button" id="chroma-420" aria-pressed="true">4:2:0</button>
<button type="button" id="chroma-64" aria-pressed="false">One per 8×8</button>
</div>
<div class="demo-buttons" role="group" aria-label="What to show">
<button type="button" id="chroma-picture" aria-pressed="true">Picture</button>
<button type="button" id="chroma-luma" aria-pressed="false">Brightness only</button>
<button type="button" id="chroma-color" aria-pressed="false">Color only</button>
</div>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">Flowers</p><canvas id="chroma-flowers" width="168" height="112" role="img" aria-label="Yellow and purple flowers in front of gray rocks, with the chosen color resolution"></canvas></div>
<div class="demo-tile"><p class="demo-label">Colored text</p><canvas id="chroma-text" width="168" height="112" role="img" aria-label="Red, magenta, light blue and green text on dark blue, with the chosen color resolution"></canvas></div>
</div>
<p class="demo-readout" id="chroma-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

Small colored text suffers because part of its shape is only in the color. That is why a shared screen can look fuzzy around red or magenta letters.

**Where a shared sample sits** differs between formats: in the middle of its four pixels (JPEG), at their left edge (H.264 and HEVC, unless they say otherwise), or on the top left pixel (HDR video). A player that assumes the wrong place shifts the color by up to half a pixel, which shows as thin colored edges.

## 3. Bit depth and banding

Eight bits in limited range give 220 levels from black to white. In a clear sky that can be too few: a smooth change of color turns into steps, called **bands**. Ten bits give 877 levels, so the steps are four times smaller.

<figure class="demo" id="banding-figure">
<figcaption class="demo-title">Try it: too few levels</figcaption>
<p class="demo-hint">The same evening sky twice, with only a few levels of red, green and blue. At the right end of the slider are the 220 levels of 8-bit video.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="banding-levels"><span>Levels from black to white</span> <output id="banding-levels-value" for="banding-levels">16</output></label>
<input id="banding-levels" type="range" min="2" max="7.78" step="0.01" value="4">
</div>
</div>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">Rounded</p><canvas id="banding-rounded" width="384" height="208" role="img" aria-label="An evening sky in visible bands"></canvas></div>
<div class="demo-tile"><p class="demo-label">Rounded after adding noise</p><canvas id="banding-dithered" width="384" height="208" role="img" aria-label="The same sky, grainy but without bands"></canvas></div>
</div>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

The second picture shows how bands can be hidden. **Dithering** adds a little noise before a value is rounded. A value between two levels then becomes a fine mix of both, and from a distance the mix looks like the value in between. A player should do this whenever it shows 10-bit video on an 8-bit screen.

## 4. Layouts in memory

Video frames rarely keep a pixel's values together. They use **planes**: first the brightness of all pixels, row by row, then the color.

| Format | Bits | Color | In memory |
| --- | ---: | --- | --- |
| NV12 | 8 | 4:2:0 | Y, then Cb and Cr in pairs |
| P010 | 10 | 4:2:0 | the same, with two bytes per value |
| yuv420p | 8 | 4:2:0 | Y, then Cb, then Cr |
| yuv420p10le | 10 | 4:2:0 | the same, with two bytes per value |
| yuv444p | 8 | 4:4:4 | three planes of the same size |
| BGRA | 8 | RGB | one plane, four bytes per pixel |

NV12 and P010 are code names, and the ones to remember, because hardware decoders usually write these two. Their numbers count different things: the 10 in P010 is bits per value, but the 12 in NV12 is bits per pixel, from 1.5 values of 8 bits. Software decoders usually write separate planes. The lowercase names come from FFmpeg and can be read piece by piece. In `yuv420p10le`, `420` is the subsampling, `p` stands for separate planes, `10` is the number of bits, and `le` (little-endian) says that the low byte of each value comes first.

<figure class="demo" id="layout-figure">
<figcaption class="demo-title">Try it: find a pixel's bytes</figcaption>
<p class="demo-hint">A picture of 4×4 pixels, and its bytes in hexadecimal, where EB means 235. Click any pixel, and the bytes it needs are outlined.</p>
<div class="demo-buttons" role="group" aria-label="Pixel format">
<button type="button" id="layout-nv12" aria-pressed="true">NV12</button>
<button type="button" id="layout-p010" aria-pressed="false">P010</button>
<button type="button" id="layout-yuv420p" aria-pressed="false">yuv420p</button>
<button type="button" id="layout-yuv420p10" aria-pressed="false">yuv420p10le</button>
<button type="button" id="layout-yuv444p" aria-pressed="false">yuv444p</button>
<button type="button" id="layout-bgra" aria-pressed="false">BGRA</button>
</div>
<div class="byte-view">
<svg id="layout-picture" viewBox="0 0 4 4" tabindex="0" role="img" aria-label="Sixteen pixels: a red, a green, a blue and a white quarter. Arrow keys move the mark."></svg>
<div class="byte-memory"><svg id="layout-bytes" role="img" aria-label="The bytes of the picture, one line for each row in memory. The marked pixel's bytes are highlighted and listed below."></svg></div>
</div>
<p class="demo-legend" id="layout-legend"></p>
<p class="demo-readout" id="layout-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

**A 10-bit value takes two bytes here.** It doesn't fit into one, which has only 8 bits. P010 and yuv420p10le give it two, so 6 of the 16 bits stay unused. With the 1.5 values per pixel of 4:2:0, that makes 9 unused bits per pixel. It wastes memory, but every value is easy to reach, and the compressed file doesn't store the unused bits.

Other formats pack tighter. R10G10B10A2, the usual 10-bit format for RGB on graphics cards, fills four bytes exactly: 10 bits each for red, green and blue, and 2 for opacity.

**The unused bits can be at either end.** White is 940 in limited range, which is `03 AC` in hexadecimal. yuv420p10le stores it as it is, low byte first: `AC 03`. P010 multiplies it by 64 first, which puts the unused bits below the value: 940 × 64 = 60,160, stored as `00 EB`. That way, hardware can treat P010 like any 16-bit format and still get the right brightness. A program that takes one format for the other gets values 64 times too large or too small.

**Rows can be longer than the picture.** The distance in bytes from one row to the next is the **stride**, or pitch, and hardware often rounds it up. A picture 1,900 pixels wide can have rows of 1,920 or 2,048 bytes. Code that uses the width instead starts each row a little too early, and the picture comes out slanted.

**A graphics card puts the planes together itself.** Its video decoder leaves the NV12 frame in the card's own memory. From there, the card reads it as two pictures, called **textures**: one with a single channel for Y, and one with two channels for Cb and Cr, at half the width and height. A small program on the card, a **shader**, combines them. For every pixel, it reads Y from the first texture and Cb and Cr from the second, and calculates red, green and blue with the range and the matrix from section 1. For the green from there, it reads 139, 60 and 48, and gets (0,&nbsp;200,&nbsp;0). Where a pixel lies between color samples, the card usually mixes the nearest ones.

A 4K frame takes 12.4 MB in NV12, 24.9 MB in P010 and 66.4 MB with 16-bit floating-point numbers for red, green, blue and opacity.

## 5. Transfer functions: from numbers to light

The brightness of a screen is measured in **nits** (candelas per square meter). White on a desktop monitor is often between 100 and 300 nits, and HDR displays can reach 1,000 or more.

Eyes judge brightness by ratio: going from 1 nit to 2 looks like about as big a step as going from 100 to 200. If a file stored light in even steps, the shadows would get far too few. With 8 bits, everything darker than 1% of white would share just three codes, and the bands of section 3 would be back.

So files store light through a curve, the **transfer function**, which gives the shadows more codes. With the sRGB curve, the same darkest 1% gets 26 of them. The curve is often called **gamma**, and there are several:

| Curve | The highest value means | Used for |
| --- | --- | --- |
| sRGB | the screen's white | images, apps, the web |
| BT.1886 (a power of 2.4) | the screen's white | SDR video |
| HLG | the display's peak | HDR broadcasts |
| PQ | 10,000 nits | HDR video and games |

HLG (hybrid log-gamma) and PQ (perceptual quantizer) are the curves of HDR.

The first three are relative. An sRGB file never says how bright its white is; the screen decides. **PQ is absolute**, so each value stands for an exact amount of light. In 10 bits and full range, code 520 means 100 nits on every display.

Here is the formula of PQ, which you can skip, since the figure below draws the same curve:

$$\begin{aligned}x&=\frac{\max(E^{1/m_2}-c_1,\,0)}{c_2-c_3\,E^{1/m_2}}\\ \text{nits}&=10000\;x^{1/m_1}\end{aligned}$$

$E$ is the stored value from 0 to 1. The constants ($m_1=0.1593$, $m_2=78.84$, $c_1=0.8359$, $c_2=18.85$, $c_3=18.69$) fit the curve to the smallest differences in brightness that people can see.

<figure class="demo" id="transfer-figure">
<figcaption class="demo-title">Try it: from light to numbers</figcaption>
<p class="demo-hint">Choose an amount of light and see what each curve stores for it. The <strong>signal</strong> is the stored value from 0 to 100%, and the code is the whole number in the file. The last column says how much brighter the next code is. Steps under about 1% are too small to see.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="transfer-nits"><span>Light</span> <output id="transfer-nits-value" for="transfer-nits">100 nits</output></label>
<input id="transfer-nits" type="range" min="-2" max="4" step="0.02" value="2">
</div>
</div>
<svg class="demo-chart" id="transfer-plot" role="img" aria-label="Signal against light for the SDR, HLG and PQ curves. The values at the chosen light are in the table below."></svg>
<p class="demo-legend"><span class="key-1">SDR (sRGB)</span><span class="key-2">HLG</span><span class="key-3">PQ</span></p>
<p class="demo-hint">SDR is drawn for a screen whose white is 203 nits, and HLG for a display that reaches 1,000.</p>
<div class="demo-table demo-table--fit">
<table>
<thead><tr><th>Stored as</th><th class="num">Signal</th><th class="num">Code</th><th class="num">To the next code</th></tr></thead>
<tbody id="transfer-rows"></tbody>
</table>
</div>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

In 10 bits, PQ stays close to that limit of 1% nearly everywhere. In 8 bits its steps are four times larger, which is why HDR video uses 10 bits or more.

**Do arithmetic on light, not on codes.** Scaling, blurring and blending mix light, so values have to be decoded first and encoded again afterward. A simple mix shows what happens otherwise:

<figure class="demo">
<figcaption class="demo-title">Which gray is halfway between black and white?</figcaption>
<p class="demo-hint">The stripes are half black and half white, so together they give half the light of white. Step back or squint until they blur. One of the two boxes then disappears in them.</p>
<div class="stripes" role="img" aria-label="Fine black and white stripes with two gray boxes on them, code 128 and code 188. From far away, the stripes look like code 188."><span style="background: rgb(128 128 128)">128</span><span style="background: rgb(188 188 188)">188</span></div>
</figure>

It is code 188 that disappears, not 128, although 128 is halfway between the codes 0 and 255. A program that shrinks a picture by averaging codes makes this mistake, and fine bright details come out too dark.

## 6. Primaries: which red?

The color (1, 0, 0) means "all red, no green, no blue". Which red that is depends on the **primaries**, the three colors that all others are mixed from:

<figure class="demo">
<figcaption class="demo-title">Three sets of primaries</figcaption>
<p class="demo-hint">The horseshoe holds every color people can see, leaving out how bright it is. The numbers on its edge are the wavelengths of pure colors, as in a rainbow, and x and y are only coordinates. Each triangle is a <strong>gamut</strong>: all the colors that can be mixed from its three corners. The dot is white. All three share the same one, called D65, which is about the color of daylight.</p>
<p class="demo-hint">Your screen has a triangle of its own, and it can't show what lies outside. There, the picture has the closest color that can be mixed, so toward the edge the colors stop changing.</p>
<svg class="gamut" viewBox="0 0 440 466" role="img" aria-label="A chromaticity diagram. The sRGB triangle lies inside the Display P3 triangle, which reaches further into red and green. BT.2020 is larger still, with its corners on the edge of the visible colors.">
<path class="gamut-axis" d="M40 46V430H400M136 430V424M232 430V424M328 430V424M40 334H46M40 238H46M40 142H46M40 46H46"/>
<path class="gamut-locus" id="gamut-locus" d="M123.6 427.6C123.2 427.6 122.7 427.8 122.3 427.6C121.1 426.9 120 425.8 118.9 424.8C117.6 423.7 116.4 422.6 115.2 421.5C113.1 419.6 110.9 417.9 109.1 415.7C105.7 411.5 102.1 407.2 99.6 402.3C93.7 390.7 87.9 378.7 83.8 366.3C75.3 340.7 68.1 314.6 61.8 288.4C57.3 269.8 54.2 250.8 51.3 231.9C48.2 211.9 45.5 191.8 43.9 171.6C42.4 153 41.4 134.3 41.9 115.7C42.3 100.4 43.4 84.7 46.7 69.9C49 59.6 52.7 48.4 58.7 40.2C62.4 35.1 69.6 30.9 75.7 29.8C81.6 28.7 88.7 31.3 94.8 33.4C101.6 35.8 108.1 39.4 114.3 43.2C126.6 50.9 139 58.6 150.2 67.9C174 87.6 196.6 108.9 219.1 130.2C241.9 151.8 263.7 174.3 286 196.4C304.4 214.6 322.7 232.9 341 251.2C351.3 261.5 361.6 271.7 371.9 282C378.8 288.9 385.8 295.8 392.7 302.7Z"/>
<clipPath id="gamut-visible"><use href="#gamut-locus"/></clipPath>
<image href="assets/chromaticity.webp" x="40" y="26" width="354" height="404" clip-path="url(#gamut-visible)"/>
<polygon class="gamut-2020" points="379.8,289.8 121.6,47.4 102.9,407.9"/>
<polygon class="gamut-p3" points="366.4,276.4 167.2,98.8 112,401.2"/>
<polygon class="gamut-709" points="347.2,271.6 184,142 112,401.2"/>
<circle class="gamut-white" cx="190.1" cy="272.1" r="4"/>
<text class="gamut-white" x="200" y="277">white</text>
<g class="gamut-key">
<path d="M250 58H314"/><text x="324" y="63">sRGB, BT.709</text>
<path class="gamut-p3" d="M250 88H314"/><text x="324" y="93">Display P3</text>
<path class="gamut-2020" d="M250 118H314"/><text x="324" y="123">BT.2020</text>
</g>
<text x="86" y="24">520 nm</text>
<text x="352" y="246">600 nm</text>
<text x="99" y="421" text-anchor="end">460 nm</text>
<text x="136" y="448" text-anchor="middle">0.2</text><text x="232" y="448" text-anchor="middle">0.4</text><text x="328" y="448" text-anchor="middle">0.6</text><text x="404" y="434">x</text>
<text x="32" y="338" text-anchor="end">0.2</text><text x="32" y="242" text-anchor="end">0.4</text><text x="32" y="146" text-anchor="end">0.6</text><text x="32" y="50" text-anchor="end">0.8</text><text x="36" y="30" text-anchor="end">y</text>
</svg>
<p class="demo-label">Full red and full green, as sRGB (left halves) and as Display P3 (right halves)</p>
<div class="swatches" role="img" aria-label="A red and a green box. On a screen that covers Display P3, the right half of each is more intense.">
<div class="swatch"><span style="background: rgb(255 0 0)"></span><span style="background: color(display-p3 1 0 0)"></span></div>
<div class="swatch"><span style="background: rgb(0 255 0)"></span><span style="background: color(display-p3 0 1 0)"></span></div>
</div>
<p class="demo-hint">If both halves look the same, the screen or the browser stops at sRGB.</p>
</figure>

sRGB is the gamut of ordinary screens and of the web. Display P3 is wider, and many newer phones, laptops and TVs cover most of it. BT.2020's corners are pure colors of a single wavelength, which hardly any display reaches. HDR video writes its colors with the primaries of BT.2020, but most of them would fit inside P3.

Primaries, white and transfer function together are called a **color space**, and sRGB is one. The matrix of section 1 isn't part of it, since it only changes how the numbers are written.

To change primaries, each new channel is mixed from the three old ones. This has to be done on light. From BT.2020 to BT.709:

$$\begin{aligned}R_{709}&=1.6605\,R-0.5876\,G-0.0728\,B\\ G_{709}&=-0.1246\,R+1.1329\,G-0.0083\,B\\ B_{709}&=-0.0182\,R-0.1006\,G+1.1187\,B\end{aligned}$$

For example, the full green of BT.2020, (0, 1, 0), becomes (−0.59, 1.13, −0.10). Less than no red and more than full green: the smaller triangle can't hold this color. It has to be cut off at the edge or moved inside, which is called **gamut mapping**.

## 7. What makes a video HDR

HDR video differs from SDR in three ways: it uses PQ or HLG (section 5), it has at least 10 bits (section 3), and its primaries are BT.2020 (section 6).

It isn't meant to be brighter all over. How bright each thing looks is decided in **grading**, the step where people adjust the picture by eye on a very good monitor. The broadcast guideline puts these levels in PQ:

| | Nits | PQ signal |
| --- | ---: | ---: |
| Middle gray (reflects 18% of the light) | 26 | 38% |
| White paper, the **reference white** | 203 | 58% |
| Peak of a common grading monitor | 1,000 | 75% |

Everything above 203 nits is for lamps, the sun and glints. Many pictures use little of it: of 246 captures from one HDR game, [about half never go above 500 nits](https://github.com/cheshire0xff/theia/blob/main/docs/HDR_AND_SDR.md).

The HDR formats differ mainly in their **metadata**, extra numbers that tell the display about the content:

| Format | Curve | Metadata |
| --- | --- | --- |
| HDR10 | PQ | static: one set for the whole video |
| HDR10+ | PQ | dynamic: can change from scene to scene |
| Dolby Vision | usually PQ | dynamic |
| HLG | HLG | none needed |

HDR10's static metadata has two parts. The **mastering display** values give the primaries and the brightness range of the monitor the video was graded on. **MaxCLL** is the level of the brightest pixel in the whole video, and **MaxFALL** is the average level of its brightest frame. Files can lack these or have them wrong, so some players measure the frames themselves.

## 8. The whole chain, in order

To make an HDR10 frame:

1. Start from light: red, green and blue in nits. Values like these, in proportion to the light, are called **linear**.
2. Convert to BT.2020 primaries.
3. Apply PQ to each of the three channels.
4. Convert to Y′CbCr with the BT.2020 weights.
5. Average the color down to 4:2:0.
6. Round to 10 bits in limited range, and pass the frame to the encoder.

A player goes the other way:

1. Scale the color up to full resolution.
2. Convert Y′CbCr to R′G′B′.
3. Undo PQ. The values are nits again.
4. Tone map to what the display can show (section 9).
5. Convert to the display's primaries.
6. Encode for the output.

The order matters. Y′CbCr is defined on encoded values, and primaries can only be converted on linear ones.

The choices travel with the video as **labels**, small numbers that mean the same in most codecs:

| | Primaries | Transfer | Matrix |
| --- | ---: | ---: | ---: |
| HD video | 1 (BT.709) | 1 (BT.709) | 1 (BT.709) |
| sRGB image | 1 (BT.709) | 13 (sRGB) | 0 (stays RGB) |
| HDR10 | 9 (BT.2020) | 16 (PQ) | 9 (BT.2020) |
| HLG | 9 (BT.2020) | 18 (HLG) | 9 (BT.2020) |

When a label is missing or ignored, the player guesses, and each wrong guess has its own look:

<figure class="demo" id="label-figure">
<figcaption class="demo-title">Try it: read a picture with the wrong label</figcaption>
<p class="demo-hint">The numbers in the file are right. Only the way the player reads them changes.</p>
<div class="demo-buttons" role="group" aria-label="Mistake">
<button type="button" id="label-washed" aria-pressed="false">Limited as full</button>
<button type="button" id="label-crushed" aria-pressed="false">Full as limited</button>
<button type="button" id="label-matrix" aria-pressed="false">BT.709 as BT.601</button>
<button type="button" id="label-dull" aria-pressed="false">BT.2020 as BT.709</button>
<button type="button" id="label-garish" aria-pressed="false">BT.709 as BT.2020</button>
<button type="button" id="label-gray" aria-pressed="true">HDR as SDR</button>
<button type="button" id="label-glaring" aria-pressed="false">SDR as HDR</button>
</div>
<div class="demo-halves"><p class="demo-label">Read correctly</p><p class="demo-label">Read with the mistake</p></div>
<div class="demo-picture"><canvas id="label-picture" width="384" height="224" role="img" aria-label="A mountain valley with a lake. The right half is read with the chosen mistake."></canvas></div>
<p class="demo-readout" id="label-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

## 9. Tone mapping

A film graded at 1,000 or 4,000 nits still has to be shown on a display that reaches 400, or on an SDR screen, which ends at white. **Tone mapping** brings the light down to what the screen can reach.

The simplest way is to divide by the brightest level that you want to keep. Call it $P$, for peak:

$$\text{screen}=\frac{\text{light}}{P}$$

The light is in nits, and 1 is the screen's white. A level above $P$ would need more than that, which the screen doesn't have. So everything above $P$ is **clipped**: it all becomes the same plain white, and its details are gone.

What should $P$ be? With 203 nits, the level of white paper, paper gets 203&nbsp;/&nbsp;203&nbsp;=&nbsp;1 and looks right. But a lamp is brighter than paper, so it turns into a flat white disc. With 4,000 nits the lamp keeps its details, but now paper gets 203&nbsp;/&nbsp;4,000&nbsp;=&nbsp;0.05. That is 5% of the screen's light, a dark gray.

That is why tone mapping usually bends instead. It leaves the dark levels nearly alone and squeezes the bright ones together below white. Reinhard's formula is the shortest of its kind:

$$\text{screen}=\frac{v\,(1+v/p^2)}{1+v}$$

Here $v$ is the light and $p$ the peak $P$, both divided by the 203 nits of white paper. So for paper itself, $v$ is 1.

The heart of it is $v/(1+v)$. For a small $v$, that is almost $v$ itself. For a large one it comes closer and closer to 1 but never gets there: 1 becomes 1/2, 4 becomes 4/5, and 20 becomes 20/21. The bracket adds just enough that the level $P$ lands exactly on white.

<figure class="demo">
<figcaption class="demo-title">Four levels of the scene below, mapped in three ways</figcaption>
<p class="demo-hint">Each box is as bright as the level comes out, next to a white of 100%.</p>
<div class="demo-table demo-table--fit">
<table class="levels">
<thead><tr><th></th><th>Floor tile, 20 nits</th><th>White paper, 203 nits</th><th>Lamp, dark stripe, 1,100 nits</th><th>Lamp, bright stripe, 4,000 nits</th></tr></thead>
<tbody>
<tr><th>Divide, <span class="math-inline"><math><mi>P</mi></math>&nbsp;=&nbsp;203</span></th><td><span style="background: rgb(88 88 88); color: #fff">10%</span></td><td><span style="background: rgb(255 255 255); color: #000">100%</span></td><td><span style="background: rgb(255 255 255); color: #000">clipped</span></td><td><span style="background: rgb(255 255 255); color: #000">clipped</span></td></tr>
<tr><th>Divide, <span class="math-inline"><math><mi>P</mi></math>&nbsp;=&nbsp;4,000</span></th><td><span style="background: rgb(16 16 16); color: #fff">0.5%</span></td><td><span style="background: rgb(64 64 64); color: #fff">5%</span></td><td><span style="background: rgb(143 143 143); color: #000">28%</span></td><td><span style="background: rgb(255 255 255); color: #000">100%</span></td></tr>
<tr><th>Reinhard, <span class="math-inline"><math><mi>P</mi></math>&nbsp;=&nbsp;4,000</span></th><td><span style="background: rgb(84 84 84); color: #fff">9%</span></td><td><span style="background: rgb(188 188 188); color: #000">50%</span></td><td><span style="background: rgb(238 238 238); color: #000">86%</span></td><td><span style="background: rgb(255 255 255); color: #000">100%</span></td></tr>
</tbody>
</table>
</div>
</figure>

Bending has its price too: in the last row, paper gets only half of the screen's light, since the other half is needed for everything brighter.

The figure below has two more curves:

- **Hable** imitates film. It keeps more contrast in the highlights and makes the middle tones darker for it. Its formula is longer, with six constants that set its shape.
- **BT.2390** divides by 203 up to a certain level and bends only what is above. The more has to fit, the earlier the bend starts: at 88 nits if $P$ is 1,000, and at 40 if it is 4,000.

Reinhard and Hable are the people who published their curves, and BT.2390 is the report that describes the third. With all of them, $P$ lands on white, and what is above it is clipped.

<figure class="demo" id="tone-figure">
<figcaption class="demo-title">Try it: fit an HDR scene into SDR</figcaption>
<p class="demo-hint">Your browser just rendered this scene with real brightness values, from under 1 nit in the shadows to 4,000 in the lamp. Drag <math><mi>P</mi></math> up to 4,000: the lamp gets its stripes, and everything else sinks into the dark. Then try the other curves.</p>
<div class="demo-buttons" role="group" aria-label="Tone curve">
<button type="button" id="tone-scale" aria-pressed="true">Only divide</button>
<button type="button" id="tone-reinhard" aria-pressed="false">Reinhard</button>
<button type="button" id="tone-hable" aria-pressed="false">Hable</button>
<button type="button" id="tone-bt2390" aria-pressed="false">BT.2390</button>
</div>
<div class="demo-controls">
<div class="demo-control">
<label for="tone-peak"><span><math><mi>P</mi></math>: clip everything above</span> <output id="tone-peak-value" for="tone-peak">203 nits</output></label>
<input id="tone-peak" type="range" min="0" max="100" value="0">
</div>
</div>
<div class="demo-picture"><canvas id="tone-picture" width="384" height="224" role="img" aria-label="A striped glowing lamp among a white, a blue and a mirrored ball on a checkered floor, tone mapped with the chosen curve"></canvas></div>
<div class="demo-buttons"><button type="button" id="tone-mark" aria-pressed="false">Mark what is clipped</button></div>
<p class="demo-readout" id="tone-summary" aria-live="polite"></p>
<p class="demo-hint">The chart shows what each curve makes of the light, with the chosen one thicker. The gray hills are the picture: the higher they are, the more of it has that level. At 203 nits the curves nearly fall together, and they spread as you drag <math><mi>P</mi></math>.</p>
<svg class="demo-chart" id="tone-plot" role="img" aria-label="All four curves: light on the SDR screen against light in the scene"></svg>
<p class="demo-legend"><span class="key-0">Only divide</span><span class="key-1">Reinhard</span><span class="key-2">Hable</span><span class="key-3">BT.2390</span></p>
<p class="demo-hint">The dotted line always divides by 203, so that you can compare. The left side is spaced by how bright the levels look.</p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

The more highlight detail a curve keeps, the less contrast is left for the rest. So the best $P$ is the brightest level that a frame really contains. A lower one clips, and a higher one makes room for light that isn't there.

Here each curve is applied to red, green and blue separately. That also makes very bright colors paler, which is why the orange lamp turns cream. Applying the curve to the brightness and scaling the three channels together keeps the hue, but can leave one channel too bright for the display. Players differ in which they use, and some mix the two.

## 10. Gain maps

A photo doesn't know which display it will be shown on. A file with a **gain map** is ready for all of them, because it holds two pictures. The camera or app that makes the file starts from an HDR picture and takes two steps:

1. **Tone map it** with a curve, as in section 9. The result is a normal SDR picture, and it goes into the file.
2. **Compare the two, pixel by pixel.** How many times brighter was the HDR picture here? The answers make the second picture in the file, the map.

Here they are for the four levels from section 9, with Reinhard's curve:

<figure class="demo">
<figcaption class="demo-title">Making the file: four pixels of each picture</figcaption>
<p class="demo-hint">The first two rows are in nits, with the white of the SDR picture at 203. The map is a picture too, often a gray one: the lighter, the bigger the boost.</p>
<div class="demo-table demo-table--fit">
<table class="levels">
<thead><tr><th></th><th>Floor tile</th><th>White paper</th><th>Lamp, dark stripe</th><th>Lamp, bright stripe</th></tr></thead>
<tbody>
<tr><th>HDR picture</th><td><span style="background: rgb(16 16 16); color: #fff">20</span></td><td><span style="background: rgb(64 64 64); color: #fff">203</span></td><td><span style="background: rgb(143 143 143); color: #000">1,100</span></td><td><span style="background: rgb(255 255 255); color: #000">4,000</span></td></tr>
<tr><th>SDR picture</th><td><span style="background: rgb(14 14 14); color: #fff">18</span></td><td><span style="background: rgb(44 44 44); color: #fff">102</span></td><td><span style="background: rgb(59 59 59); color: #fff">174</span></td><td><span style="background: rgb(64 64 64); color: #fff">203</span></td></tr>
<tr><th>The map</th><td><span style="background: rgb(8 8 8); color: #fff">1.1×</span></td><td><span style="background: rgb(59 59 59); color: #fff">2×</span></td><td><span style="background: rgb(158 158 158); color: #000">6.3×</span></td><td><span style="background: rgb(255 255 255); color: #000">19.7×</span></td></tr>
</tbody>
</table>
</div>
</figure>

The first step isn't new. A camera catches more than SDR can show, so it has always had to squeeze its pictures into a normal JPEG. The map keeps what that takes away.

Software without HDR support simply shows the SDR picture. Ultra HDR JPEGs work this way, and ISO 21496-1 is the shared standard.

Software with HDR support multiplies the SDR picture by the map, and has the HDR picture back. The full formula has a bit more in it:

$$\text{HDR}=(\text{SDR}+k)\cdot 2^{\,wG}-k$$

$k$ is only a small offset that keeps dark pixels stable. The rest does two jobs at once:

- **The boost.** $G$ is the pixel's number in the map, written in **stops** (doublings of light). The lamp's 19.7 times are 4.3 stops, because $2^{4.3}$ = 19.7. Multiplying by $2^G$ undoes the tone mapping, whatever the curve was, and brings back the brightness of the HDR picture.
- **The tone mapping for your display.** Most displays can't show all of that. So the weight $w$, from 0 to 1, lets through only as much of the boost as the display has room for. At 0 you see the SDR picture, at 1 the original, and in between a mix of the two.

That room is called the **headroom** $H$, the number of stops the display can go above its SDR white at the moment:

$$H=\log_2\frac{\text{peak}}{\text{SDR white}}\qquad w=\frac{H-H_{\min}}{H_{\max}-H_{\min}}$$

$\log_2$ counts the doublings, as [Logarithms and the Scales Made of Them](/notes/logarithms/) explains. $H_{\min}$ and $H_{\max}$ are written in the file, normally 0 and the largest gain in the map, and $w$ is kept between 0 and 1.

For example, a display with a peak of 1,000 nits and an SDR white of 203 can show highlights 4.9 times as bright as white. That is a headroom of $\log_2 4.9$ = 2.3 stops. The largest gain in our map is the lamp's 4.3 stops, so $w$ is 2.3&nbsp;/&nbsp;4.3&nbsp;=&nbsp;0.53, and every pixel gets 53% of its stops. For the lamp's bright stripe that is 2.3 stops, which takes it exactly to the display's peak:

<figure class="demo">
<figcaption class="demo-title">Showing the file: the same four pixels on three displays</figcaption>
<p class="demo-hint">The light that comes out, in nits. Each box is that bright next to a white of 4,000. The small <math><mi>k</mi></math> is left out.</p>
<div class="demo-table demo-table--fit">
<table class="levels">
<thead><tr><th></th><th>Floor tile</th><th>White paper</th><th>Lamp, dark stripe</th><th>Lamp, bright stripe</th></tr></thead>
<tbody>
<tr><th>SDR display, <span class="math-inline"><math><mi>w</mi></math>&nbsp;=&nbsp;0</span></th><td><span style="background: rgb(14 14 14); color: #fff">18</span></td><td><span style="background: rgb(44 44 44); color: #fff">102</span></td><td><span style="background: rgb(59 59 59); color: #fff">174</span></td><td><span style="background: rgb(64 64 64); color: #fff">203</span></td></tr>
<tr><th>1,000-nit display, <span class="math-inline"><math><mi>w</mi></math>&nbsp;=&nbsp;0.53</span></th><td><span style="background: rgb(15 15 15); color: #fff">19</span></td><td><span style="background: rgb(54 54 54); color: #fff">147</span></td><td><span style="background: rgb(96 96 96); color: #fff">466</span></td><td><span style="background: rgb(137 137 137); color: #000">1,000</span></td></tr>
<tr><th>4,000-nit display, <span class="math-inline"><math><mi>w</mi></math>&nbsp;=&nbsp;1</span></th><td><span style="background: rgb(16 16 16); color: #fff">20</span></td><td><span style="background: rgb(64 64 64); color: #fff">203</span></td><td><span style="background: rgb(143 143 143); color: #000">1,100</span></td><td><span style="background: rgb(255 255 255); color: #000">4,000</span></td></tr>
</tbody>
</table>
</div>
</figure>

In the row for 1,000 nits, the whole scene fits below the peak, and nothing is clipped. That is the job of a tone curve, but the display didn't need one.

<figure class="demo" id="gain-figure">
<figcaption class="demo-title">Try it: one file, every display</figcaption>
<p class="demo-hint">The scene from section 9, saved as an SDR picture and a gain map. The map goes up to 3.7 stops here, because the lamp is orange and only its red reaches 4,000 nits. The chart follows the marked line through the lamp.</p>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">SDR picture</p><canvas id="gain-picture" width="384" height="224" role="img" aria-label="The tone mapped scene"></canvas></div>
<div class="demo-tile"><p class="demo-label">Gain map: lighter is boosted more</p><canvas id="gain-map" width="384" height="224" role="img" aria-label="Black where HDR adds nothing, white on the lamp"></canvas></div>
</div>
<div class="demo-controls">
<div class="demo-control">
<label for="gain-peak"><span>The display's peak</span> <output id="gain-peak-value" for="gain-peak">1,000 nits</output></label>
<input id="gain-peak" type="range" min="2.3" max="4" step="0.02" value="3">
</div>
<div class="demo-control">
<label for="gain-white"><span>Its SDR white</span> <output id="gain-white-value" for="gain-white">200 nits</output></label>
<input id="gain-white" type="range" min="80" max="480" step="10" value="200">
</div>
</div>
<svg class="demo-chart" id="gain-plot" role="img" aria-label="Light along the marked line: with the SDR picture alone, on the chosen display, and with the whole gain map"></svg>
<p class="demo-legend"><span class="key-2">SDR picture alone, <math><mi>w</mi></math>&nbsp;=&nbsp;0</span><span class="key-1">On this display</span><span class="key-3">With the whole map, <math><mi>w</mi></math>&nbsp;=&nbsp;1</span></p>
<p class="demo-readout" id="gain-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

Raising the SDR white brightens the whole picture but leaves less headroom, so less of the map is applied and the picture gets flatter. PQ doesn't work like that: it asks for an exact amount of light, whatever the settings.

So a display needs one or the other, tone mapping or a gain map. With HDR10, the player or the TV picks a curve, and whoever made the picture has no say in it. With a gain map, the maker has already chosen both ends, the SDR and the HDR picture, and the display only picks a point between them.

## 11. HDR on the desktop

On a desktop, SDR windows and HDR video share one screen. The system converts each window from its own colors to the display's, which is called **color management**, and it has to decide how bright SDR white is.

**Windows** puts an HDR desktop together in **scRGB**: linear light in 16-bit floating point, with BT.709 primaries and 1.0 meaning 80 nits. Values above 1 are brighter, and negative ones are colors outside sRGB. The "SDR content brightness" slider sets the white of SDR windows, from 80 to about 480 nits. An HDR app can hand over its picture in scRGB or in HDR10's format (10 bits, PQ, BT.2020), and it has to do its own tone mapping.

**On Linux**, the program that puts all windows together into one picture is called the **compositor**. With Wayland, the newer of the two window systems there, apps tell the compositor which colors they use, and it converts them. KDE Plasma doesn't take PQ literally: 203 nits in the file show at the SDR white that the user has set, and everything else keeps its ratio to that.

Two things to watch for:

- An app that writes SDR white as 1.0 in scRGB gets 80 nits, which looks dark beside other windows. It should write the system's SDR white divided by 80.
- Many HDR monitors, OLEDs above all, dim when a large part of the screen is bright. The same highlight can measure differently in another picture.

## Common misconceptions

**"HDR is a brighter picture."** White paper should look about the same in both. What HDR adds is above that: lamps, glints, the sun. Even in the night scene of section 9, with a bright lamp in the middle, 88% of the picture is no brighter than white paper.

**"10 bits make a video HDR."** Ten bits only make the steps finer, and SDR video can have them too. What makes a video HDR is its curve, PQ or HLG. Converting a video from 8 to 10 bits doesn't add any levels either: a gradient with 220 of them still has 220 afterward, only four codes apart.

**"My monitor supports HDR10, so it shows real HDR."** It only says that the monitor accepts the signal. How bright it gets is another matter: the lowest level of the DisplayHDR certificate asks for 400 nits, while films are graded for 1,000 or more. The rest has to be squeezed in by tone mapping.

**"A 1,000-nit monitor is twice as bright as a 500-nit one."** It gives off twice the light, but it doesn't look twice as bright. Eyes judge by ratio, so the step from 500 to 1,000 nits looks about as big as the one from 50 to 100. In classic experiments, twice the light looked only about 25 to 40% brighter. On PQ's scale, which is fitted to the eye, 500 nits are at 68% and 1,000 at 75%.

**"Full range is better than limited range."** It has a few more levels, 256 instead of 220. But video almost always comes in limited range, and converting it adds nothing. What matters is that both sides agree. If only one of them is switched, black turns gray, or the shadows drop to black, as in the figure of section 8.

**"Converting SDR to HDR brings the highlights back."** The lamp in section 9 has stripes between 1,100 and 4,000 nits. In an SDR picture that cuts them off, all of them are the same white, and no converter can know what they were. It can only guess, and make white things brighter.

## See it yourself

These commands need [FFmpeg](https://ffmpeg.org/), a free set of command-line tools for video. None of them takes more than a few seconds.

**Read the labels of a video.** Put the name of any video in place of `video.mp4`, and you get one line for each label:

```powershell
ffprobe "video.mp4" -v error -select_streams v:0 -show_entries stream=pix_fmt,color_range,color_space,color_transfer,color_primaries,chroma_location -of default=nw=1
```

This is the output for an HDR10 video:

```text
pix_fmt=yuv420p10le
color_range=tv
color_space=bt2020nc
color_transfer=smpte2084
color_primaries=bt2020
chroma_location=topleft
```

From top to bottom: 4:2:0 with 10 bits, limited range (`tv`), the BT.2020 matrix (FFmpeg calls it `color_space`), PQ (its standard is SMPTE 2084), the BT.2020 primaries, and color samples on the top left pixel. HD video has `bt709` in the three middle lines. Where it says `unknown`, a label is missing and the player has to guess.

**See HDR without its label.** For this you need an HDR video, such as one from a recent phone. The first command saves the frame at 5 seconds as `plain.jpg`. The JPEG has no label for PQ, so every program takes its numbers for sRGB:

```powershell
ffmpeg -v error -ss 5 -i "hdr.mp4" -frames:v 1 plain.jpg
```

The second command does what a player does (section 8) and saves the same frame as `mapped.png`:

```powershell
ffmpeg -v error -ss 5 -i "hdr.mp4" -frames:v 1 -vf "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=iec61966-2-1,format=rgb24" mapped.png
```

<figure class="demo">
<figcaption class="demo-title">The two files, made from the scene of section 9 as an HDR10 video</figcaption>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">plain.jpg</p><img src="assets/without-tone-mapping.webp" width="768" height="448" loading="lazy" alt="The lamp among the balls, flat and grayish, with hardly any color"></div>
<div class="demo-tile"><p class="demo-label">mapped.png</p><img src="assets/with-tone-mapping.webp" width="768" height="448" loading="lazy" alt="The same scene with dark shadows, a glowing yellow lamp and a blue ball"></div>
</div>
</figure>

The long part in quotes is the chain itself. `t=linear` undoes the curve, `p=bt709` converts the primaries, `tonemap=hable` squeezes the range, and the last `zscale` applies the sRGB curve, which is called IEC 61966-2-1 as a standard.

**Look at the bytes of a frame.** This writes one white frame of 4×4 pixels as P010 into a new file, `frame.raw`:

```powershell
ffmpeg -v error -f lavfi -i color=white:s=4x4 -frames:v 1 -pix_fmt p010le -f rawvideo frame.raw
```

Then print its bytes. (On Linux and macOS, use `xxd frame.raw`.)

```powershell
Format-Hex frame.raw
```

```text
00 EB 00 EB 00 EB 00 EB 00 EB 00 EB 00 EB 00 EB
00 EB 00 EB 00 EB 00 EB 00 EB 00 EB 00 EB 00 EB
00 80 00 80 00 80 00 80 00 80 00 80 00 80 00 80
```

The first two lines are the brightness of the 16 pixels. The third is their color, four pairs of Cb and Cr, and `00 80` means no color. The white pixels in the figure of section 4 have the same bytes.

To check what your own screen and browser do with HDR, open the [HDR test page](https://cheshire0xff.github.io/hdr-test/).

## Check your understanding

- The matrix only says how red, green and blue are written as Y′CbCr. The primaries say which colors they are.
- Y′CbCr is computed from encoded values. Primaries are converted in light.
- 4:2:0 halves the data. It is hard to see in photos and easy to see in colored text.
- NV12 and P010 hold a plane of Y and a plane of color pairs. P010 keeps its 10 bits at the top of 16.
- White in sRGB is as bright as the screen makes it. A PQ value is an exact number of nits.
- A washed-out video probably had its limited range read as full. A flat, gray HDR video had its PQ read as SDR.
- Tone mapping keeps detail in the highlights at the cost of contrast everywhere else.
- A picture with a gain map is tone mapped in advance, and the map is the way back. The display goes back as far as its headroom allows.

## Sources

- [BT.2100](https://www.itu.int/rec/R-REC-BT.2100) for PQ, HLG and the BT.2020 matrix, and [Report BT.2408](https://www.itu.int/pub/R-REP-BT.2408) for reference white and the other levels.
- [BT.601](https://www.itu.int/rec/R-REC-BT.601) for its weights, the [American rules for color TV](https://www.govinfo.gov/content/pkg/CFR-2014-title47-vol4/pdf/CFR-2014-title47-vol4-sec73-682.pdf) for the red, green and blue that they come from, and Wikipedia on [luma](https://en.wikipedia.org/wiki/Luma_%28video%29) for why HD got new ones.
- Nigel Tao on [the formulas that JPEG uses](https://nigeltao.github.io/blog/2026/visualizing-ycbcr.html).
- Wikipedia on [Stevens's power law](https://en.wikipedia.org/wiki/Stevens%27s_power_law) for how much brighter twice the light looks.
- [CSS Color 4](https://www.w3.org/TR/css-color-4/) for sRGB, Display P3 and the conversion matrices.
- The [AV1 specification](https://aomediacodec.github.io/av1-spec/av1-spec.pdf) for the code numbers of section 8.
- [libplacebo](https://code.videolan.org/videolan/libplacebo) for the tone curves, and [Ultra HDR](https://developer.android.com/media/platform/hdr-image-format) for the gain map formulas.
- [DisplayHDR](https://displayhdr.org/), the certificate for HDR monitors, and Intel's [guide to HDR monitors](https://www.intel.com/content/www/us/en/gaming/resources/hdr-gaming-monitor-guide.html) on what "HDR10" on the box means.
- Microsoft on [HDR in Windows apps](https://learn.microsoft.com/en-us/windows/win32/direct3darticles/high-dynamic-range).
- [HDR and SDR: a practical primer](https://github.com/cheshire0xff/theia/blob/main/docs/HDR_AND_SDR.md), with the measurements from Windows, KDE and game captures.
- The valley and the flowers are AI-made pictures from [my image gallery](https://cheshire0xff.github.io/image-gallery/).
