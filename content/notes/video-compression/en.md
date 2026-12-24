---
title: "How Video Compression Works"
date: 2026-12-23
tags: [video, codecs, graphics]
summary: >-
  How a codec turns gigabits of raw frames into a small stream and back: prediction, transforms, the encoder's choices, GOPs and seeking, with figures that run a small encoder in the page.
ai: ChatGPT, Claude Opus 5.6
---

## What this note explains

A **codec** is a pair of programs that agree on a format. The **encoder** turns frames into a stream of bits, and the **decoder** turns the stream back into frames. This note follows a frame through both, then adds what a video player needs around the decoder: timing, seeking and getting the frame onto the screen.

The common formats, H.264, HEVC (H.265), VVC (H.266) and AV1, all work this way, and the note points out where they differ. How pixels are stored and what makes a video HDR is a separate topic: [Pixel Formats, Color and HDR](/notes/pixel-formats-and-hdr/).

You don't need to know any codec terms to start. A few show up early, in diagrams and tables, but don't worry about those: each one is explained in its own section.

The figures marked "Try it" are live. Most of them run a small encoder, written for this note, in your browser.

[toc]

---

## 1. The size of the problem

In most videos, every pixel has its own brightness value, while four neighboring pixels share two color values. That makes 1.5 values per pixel. With 10 bits for each value, one second of 4K video at 60 frames per second is about 7.5 gigabits:

$$3840\times2160\times1.5\times10\times60=7.46\times10^9\ \text{bits}$$

A stream of 20 Mbit/s has one bit for every 370 of those. That works because of three facts about video:

- **Neighboring pixels are alike.** Most of a small area can be guessed from what is next to it.
- **Neighboring frames are alike.** Most of a frame can be copied from an earlier one, shifted a little.
- **Eyes miss fine detail.** Texture can be stored coarsely before anyone notices.

The first two remove repetition and cost nothing in quality. The third is where quality is traded for size.

## 2. The loop inside every codec

The encoder doesn't send a frame as it is. It cuts the frame into small squares called **blocks** and makes a **prediction** of each one, usually from the frame before. Then it subtracts the prediction from the original block. The difference between the two is the **residual**, and that is what it sends, along with a short instruction for making the same prediction. The decoder follows the instruction and adds the residual:

- **Encoder:** original − prediction = residual
- **Decoder:** prediction + residual = original

Every block has its own prediction and its own residual, so there is never one for the whole frame.

To save bits, the residual is also rounded, so the frames the decoder ends up with are never quite the originals. They are all it has to predict from, though: if it had the originals, it could just show them. The encoder has to make exactly the same prediction, so it needs exactly the same frames. That is why it decodes everything it sends, and predicts the next frame from the result.

This diagram shows the whole loop. Don't worry about the words in the boxes yet, since the next sections explain them one at a time. For now, only the color matters: the colored boxes are the decoder inside the encoder.

<figure class="demo">
<figcaption class="demo-title">The encoder contains a decoder</figcaption>
<svg class="flow" viewBox="0 0 440 420" role="img" aria-label="The frame minus the prediction is transformed, quantized and entropy coded into the stream. The quantized levels are also turned back into pixels, filtered and stored, and the next prediction is made from them.">
<defs><marker id="flow-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z"/></marker></defs>
<g>
<path d="M90 52V152" marker-end="url(#flow-tip)"/>
<path d="M90 190V228" marker-end="url(#flow-tip)"/>
<path d="M90 264V298" marker-end="url(#flow-tip)"/>
<path d="M90 334V368" marker-end="url(#flow-tip)"/>
<path d="M160 316H278" marker-end="url(#flow-tip)"/>
<path d="M350 298V266" marker-end="url(#flow-tip)"/>
<path d="M350 230V192" marker-end="url(#flow-tip)"/>
<path d="M350 152V122" marker-end="url(#flow-tip)"/>
<path d="M350 86V54" marker-end="url(#flow-tip)"/>
<path d="M280 34H220V150" marker-end="url(#flow-tip)"/>
<path d="M170 171H112" marker-end="url(#flow-tip)"/>
<path d="M270 171H328" marker-end="url(#flow-tip)"/>
<path d="M160 386H278" marker-end="url(#flow-tip)"/>
</g>
<g><rect x="20" y="16" width="140" height="36" rx="10"/><text x="90" y="39">New frame</text></g>
<g><circle cx="90" cy="171" r="19"/><text x="90" y="176">−</text></g>
<g><rect x="20" y="230" width="140" height="34" rx="10"/><text x="90" y="252">Transform</text></g>
<g><rect x="20" y="300" width="140" height="34" rx="10"/><text x="90" y="322">Quantize</text></g>
<g><rect x="20" y="370" width="140" height="34" rx="10"/><text x="90" y="392">Entropy code</text></g>
<g class="shared"><rect x="280" y="16" width="140" height="36" rx="10"/><text x="350" y="39">Decoded frames</text></g>
<g class="shared"><rect x="280" y="86" width="140" height="34" rx="10"/><text x="350" y="108">Loop filters</text></g>
<g class="shared"><rect x="172" y="152" width="96" height="38" rx="10"/><text x="220" y="176">Predict</text></g>
<g class="shared"><circle cx="350" cy="171" r="19"/><text x="350" y="176">+</text></g>
<g class="shared"><rect x="280" y="230" width="140" height="34" rx="10"/><text x="350" y="252">Undo transform</text></g>
<g class="shared"><rect x="280" y="300" width="140" height="34" rx="10"/><text x="350" y="322">Undo quantizer</text></g>
<text class="flow-note" x="220" y="306">levels</text>
<text class="flow-note" x="350" y="391">The stream</text>
<text class="flow-note" x="46" y="212">residual</text>
</svg>
<p class="demo-hint">The colored steps are the decoder's. The encoder runs them too.</p>
</figure>

**The first frame** has nothing before it to predict from, so it is sent on its own and called an **I-frame**. The loop still runs inside it: the encoder sends one block, decodes it, and predicts the next block from it. Section 4 shows how.

A video standard fixes the stream and the decoder. How the encoder makes its choices is left open, so two encoders for the same format can differ a lot in speed and quality.

## 3. Blocks

Each frame is first cut into large blocks, and each of those is divided further where the picture calls for it: big blocks for a clear sky, small ones along an edge. The encoder works through them one after another.

This table compares the formats. Only the first two rows are about blocks, and the names in parentheses are what each format calls its largest one. Don't worry about the other rows yet: sections 4 to 8 explain them, in the same order.

| | H.264 | HEVC | AV1 |
| --- | --- | --- | --- |
| Largest block | 16×16 (macroblock) | 64×64 (CTU) | 128×128 (superblock) |
| Smallest block | 4×4 | 4×4 | 4×4 |
| Intra modes | up to 9 per block | 35 | 56 directions and several smooth ones |
| Motion vectors | quarter pixel | quarter pixel | eighth of a pixel |
| Transform sizes | 4×4 and 8×8 | 4×4 to 32×32 | 4×4 to 64×64, also rectangular |
| Entropy coder | CAVLC or CABAC | CABAC | multi-symbol arithmetic coder |
| Loop filters | deblocking | deblocking, SAO | deblocking, CDEF, loop restoration |

VVC continues HEVC's line with 128×128 blocks, transforms up to 64×64 and more prediction tools and filters.

## 4. Prediction within a frame

**Intra prediction** guesses a block from the decoded pixels directly above it and to its left. It can fill the block with their average (called **DC**, or flat), blend smoothly between them (**planar**), or copy them along a direction. Each way is called a **mode**, and HEVC has 35 of them. The encoder picks one and sends its number.

Looking only at those pixels is usually enough, because the closest ones are the best hint. Next to sky there is mostly more sky, and an edge that runs into the block tends to keep its direction. The pixels to the right and below would help too, but they aren't decoded yet: blocks go from the top left to the bottom right.

A guess is rarely exact, so each block also gets its own residual: the original pixels minus the guess. The first block of a frame has no neighbors, so both sides start from mid-gray, and all of its color has to come from its residual. Later blocks get most of their color from their neighbors:

<figure class="demo">
<figcaption class="demo-title">Four blocks, side by side</figcaption>
<p class="demo-hint">The strip is the original. Each block is guessed from the finished block to its left, and its residual is the original minus that guess: how much red, green and blue to add, on a scale from 0 to 100.</p>
<div class="swatch swatch--numbered" aria-hidden="true"><span style="background: rgb(85% 15% 15%)">1</span><span style="background: rgb(85% 15% 15%)">2</span><span style="background: rgb(70% 15% 15%)">3</span><span style="background: rgb(15% 30% 80%)">4</span></div>
<div class="demo-table demo-table--fit">
<table class="block-sums">
<thead><tr><th>Block</th><th>Guess</th><th>+ Residual</th><th>= Result</th></tr></thead>
<tbody>
<tr><td>1. No neighbors</td><td><span style="background: rgb(50% 50% 50%)"></span>50 50 50</td><td>+35 −35 −35</td><td><span style="background: rgb(85% 15% 15%)"></span>85 15 15</td></tr>
<tr><td>2. Same color</td><td><span style="background: rgb(85% 15% 15%)"></span>85 15 15</td><td>0 0 0</td><td><span style="background: rgb(85% 15% 15%)"></span>85 15 15</td></tr>
<tr><td>3. A bit darker</td><td><span style="background: rgb(85% 15% 15%)"></span>85 15 15</td><td>−15 0 0</td><td><span style="background: rgb(70% 15% 15%)"></span>70 15 15</td></tr>
<tr><td>4. New color</td><td><span style="background: rgb(70% 15% 15%)"></span>70 15 15</td><td>−55 +15 +65</td><td><span style="background: rgb(15% 30% 80%)"></span>15 30 80</td></tr>
</tbody>
</table>
</div>
</figure>

The better the guess, the smaller the residual, and a residual of zeros takes almost no bits. The example leaves out the rounding, and real blocks are rarely one flat color, so their residual has a value for every pixel. Section 6 lets you look at some.

In an all-red frame, only the first block needs a residual, and every block after it only has to say "same as my neighbor". Measured on a red 1080p frame, 3.1 MB of raw pixels became 434 bytes in H.264 and 59 bytes in AV1.

## 5. Prediction from other frames

**Inter prediction** copies a block from a frame that is already decoded. That frame is the **reference**, and the copied block is the **reference block**. A **motion vector** says where to copy from: "8 pixels to the right and 3 up". Copying blocks this way is called **motion compensation**. The reference block is the prediction here, so the residual is the original block minus the reference block.

- Vectors can point between pixels. HEVC works out the values in between with a filter that reads up to eight pixels in a row.
- A prediction can be the average of two reference blocks, often one from the frame before and one from the frame after. (Section 10 explains how the later frame can be decoded first.)
- A reference block can be made brighter or darker, which handles fades.
- A plain vector moves the whole block in a straight line. AV1 and VVC add **affine** motion for zooms and rotations.

**Finding the vector is one of the hardest and slowest parts of encoding.** Within 16 pixels in each direction there are already 1,089 vectors for a single block, and that is before quarter pixels, other block sizes and other reference frames. Trying them all for every block would take far too long. So encoders start from good guesses, such as the vectors of neighboring blocks, and search around those. Slower settings search further, which is part of why they make smaller files. The decoder has none of this work, since it only follows the vectors it is given.

The best vector is the one that costs the fewest bits in the end, even when it isn't how things moved. (Section 9 shows how the encoder compares costs.) In a clear sky almost any vector predicts equally well. And when a moving object uncovers something no earlier frame shows, no vector into those frames helps. The encoder then uses intra prediction, or a later frame.

<figure class="demo" id="motion-figure">
<figcaption class="demo-title">Try it: find the motion</figcaption>
<p class="demo-hint">The camera moved a little between two frames. Click a 16×16 block, then move the sliders until the previous frame predicts it well. The dashed square marks the reference block.</p>
<div class="demo-buttons" role="group" aria-label="Picture to show">
<button type="button" id="motion-view-frame" aria-pressed="true">New frame</button>
<button type="button" id="motion-view-previous" aria-pressed="false">Previous frame</button>
<button type="button" id="motion-view-still" aria-pressed="false">Difference as it is</button>
<button type="button" id="motion-view-moved" aria-pressed="false">Difference after motion</button>
</div>
<div class="demo-picture">
<canvas id="motion-picture" width="384" height="224"></canvas>
<svg id="motion-overlay" viewBox="0 0 384 224" tabindex="0" role="img" aria-label="The frame being coded, with the chosen block and its reference block. Arrow keys move the chosen block."></svg>
</div>
<p class="demo-hint">In the two difference views, gray means no difference. After motion, the orange lines show the vector of every block.</p>
<p class="demo-readout" id="motion-frame-summary"></p>
<div class="demo-controls">
<div class="demo-control">
<label for="motion-x"><span>Pixels to the right</span> <output id="motion-x-value" for="motion-x">0</output></label>
<input id="motion-x" type="range" min="-16" max="16" step="0.25" value="0">
</div>
<div class="demo-control">
<label for="motion-y"><span>Pixels down</span> <output id="motion-y-value" for="motion-y">0</output></label>
<input id="motion-y" type="range" min="-16" max="16" step="0.25" value="0">
</div>
</div>
<div class="demo-buttons">
<button type="button" id="motion-none">No motion</button>
<button type="button" id="motion-whole">Search whole pixels</button>
<button type="button" id="motion-quarter">Search quarter pixels</button>
</div>
<div class="demo-tiles demo-tiles--four">
<div class="demo-tile"><p class="demo-label">Original block</p><canvas id="motion-wanted" role="img" aria-label="The block in the new frame"></canvas></div>
<div class="demo-tile"><p class="demo-label">Reference block</p><canvas id="motion-found" role="img" aria-label="The block the vector points at"></canvas></div>
<div class="demo-tile"><p class="demo-label">Residual</p><canvas id="motion-residual" role="img" aria-label="The original block minus the reference block, gray where they agree"></canvas></div>
<div class="demo-tile"><p class="demo-label">Map of vectors</p><div class="demo-picture"><canvas id="motion-map" role="img" aria-label="Every whole-pixel vector: the stronger the color, the smaller the residual"></canvas><svg id="motion-map-overlay" viewBox="0 0 33 33"></svg></div></div>
</div>
<p class="demo-hint">In the residual, gray means no difference. On the map, each pixel stands for one vector, with no motion at the center. The stronger its color, the smaller the residual. The ring is the vector in use, and a click picks another.</p>
<p class="demo-readout" id="motion-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

What you do here by hand for one block, an encoder has to do for every block of every frame. The map holds all 1,089 whole-pixel vectors. A textured block has one clear best spot on it. A block on a straight edge has a whole line of good vectors, because sliding along the edge changes nothing.

## 6. Transform and quantizer

Nothing in this step is specific to video. JPEG compresses photos the same way, block by block. A video codec does it to the residual, because the prediction has already taken care of the rest. The borrowing goes both ways: AVIF and HEIC photos are I-frames of AV1 and HEVC, saved as images.

If you only want the idea, it's this: the residual gets rounded here. That is where quality is lost, and the encoder's quality setting decides how coarse the rounding is. The rest of this section shows how.

Before the rounding, the residual goes through a **transform**. It describes each block with premade **patterns**. Every encoder and decoder has the same set built in, so the patterns themselves are never sent. The encoder only sends how strong each one is, and those numbers are the **coefficients**.

Four pixels in a row need only four patterns. This is how they make a residual of 14, 12, 8 and 6:

<figure class="demo">
<figcaption class="demo-title">Four pixels from four patterns</figcaption>
<p class="demo-hint">A light square adds the pattern's strength to its pixel, and a dark square takes it away. Each column adds up to one pixel.</p>
<div class="demo-table demo-table--fit">
<table>
<thead><tr><th class="num">Strength</th><th>Pattern</th><th class="num">1st</th><th class="num">2nd</th><th class="num">3rd</th><th class="num">4th</th></tr></thead>
<tbody>
<tr><td class="num">10</td><td><span class="steps" role="img" aria-label="light, light, light, light"><i></i><i></i><i></i><i></i></span></td><td class="num">+10</td><td class="num">+10</td><td class="num">+10</td><td class="num">+10</td></tr>
<tr><td class="num">3</td><td><span class="steps" role="img" aria-label="light, light, dark, dark"><i></i><i></i><i class="dark"></i><i class="dark"></i></span></td><td class="num">+3</td><td class="num">+3</td><td class="num">−3</td><td class="num">−3</td></tr>
<tr><td class="num">0</td><td><span class="steps" role="img" aria-label="light, dark, dark, light"><i></i><i class="dark"></i><i class="dark"></i><i></i></span></td><td class="num">0</td><td class="num">0</td><td class="num">0</td><td class="num">0</td></tr>
<tr><td class="num">1</td><td><span class="steps" role="img" aria-label="light, dark, light, dark"><i></i><i class="dark"></i><i></i><i class="dark"></i></span></td><td class="num">+1</td><td class="num">−1</td><td class="num">+1</td><td class="num">−1</td></tr>
<tr><td></td><td><b>Sum</b></td><td class="num"><b>14</b></td><td class="num"><b>12</b></td><td class="num"><b>8</b></td><td class="num"><b>6</b></td></tr>
</tbody>
</table>
</div>
</figure>

So the encoder sends 10, 3, 0, 1 instead of 14, 12, 8, 6. That's still four numbers, but now some matter much more than others. The 10 is the average, the 3 is the change from left to right, and the 1 is a tiny wiggle. Drop the 1 and you get 13, 13, 7, 7, so every pixel is off by only 1. The rounding does just that: the weak patterns are the first to go.

Finding the strengths is simple too. For each pattern, the encoder adds up the pixels, with a plus where the pattern is light and a minus where it is dark. For the second one that is 14 + 12 − 8 − 6 = 12, and spread over four pixels it gives the 3.

An 8×8 block has 64 pixels, so it takes 64 patterns. Most codecs use soft waves instead of hard steps, with a relative of the discrete cosine transform (DCT):

<figure class="demo" id="pattern-figure">
<figcaption class="demo-title">Try it: mix a block</figcaption>
<p class="demo-hint">The 64 small pictures are the premade patterns, built into the codec. They are the same for every block and never change, so nobody has to send them. Click one to put it into your block, and click it again to take it out. The faded ones aren't in use.</p>
<div class="pattern-set">
<div class="demo-tile"><p class="demo-label">The premade patterns</p><div class="demo-picture"><canvas id="pattern-all"></canvas><svg id="pattern-overlay" viewBox="0 0 78 78" tabindex="0" role="img" aria-label="The 64 patterns of an 8×8 block, from flat at the top left to the finest checkerboard at the bottom right. Arrow keys choose one, and the slider sets its strength."></svg></div></div>
<div class="demo-tile"><p class="demo-label">Your block (medium gray is zero)</p><canvas id="pattern-block" role="img" aria-label="The patterns in use, added up"></canvas></div>
</div>
<div class="demo-control">
<label for="pattern-strength"><span>Strength of the outlined pattern</span> <output id="pattern-strength-value" for="pattern-strength">40</output></label>
<input id="pattern-strength" type="range" min="-100" max="100" value="40">
</div>
<div class="demo-buttons"><button type="button" id="pattern-clear">Clear the block</button></div>
<p class="demo-readout" id="pattern-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

The transform itself loses practically nothing. The blocks used here can be smaller than the ones used for prediction: H.264 predicts blocks of up to 16×16 pixels, but transforms them in pieces of 4×4 or 8×8.

**Quantization** is the rounding from section 2. It divides every coefficient $c$ by a step $q$ and rounds the result to an integer, the **level**. The decoder multiplies it back:

$$\text{level}=\operatorname{round}(c/q),\qquad \hat c=\text{level}\times q$$

With $q=20$, a coefficient of 47 is sent as 2 and comes back as 40. One of 8 is sent as 0 and disappears. A larger step gives more zeros, fewer bits and more visible errors.

H.264 and HEVC set the step with the **quantization parameter** (QP), from 0 to 51 for 8-bit video. The step is about 1 at QP 4 and doubles every 6, so it is 16 at QP 28 and 32 at QP 34. AV1 uses an index from 0 to 255.

The word has a second meaning. Rounding brightness to 8 or 10 bits when a pixel is first stored is also called quantization. It happens before the codec and has its own artifact, banding.

<figure class="demo" id="block-figure">
<figcaption class="demo-title">Try it: follow one block</figcaption>
<p class="demo-hint">Click the picture to choose an 8×8 block. There is only one frame here, so the prediction is the intra prediction from section 4. The buttons pick its mode, and "Best mode" is the encoder's own choice. The quantizer sets how coarsely the residual is rounded. Only brightness is coded, and the color is copied from the original. A real encoder does the same steps for color.</p>
<div class="demo-picture">
<canvas id="block-picture" width="384" height="224"></canvas>
<svg id="block-overlay" viewBox="0 0 384 224" tabindex="0" role="img" aria-label="The coded picture, with the chosen block. Arrow keys move the block."></svg>
</div>
<div class="demo-buttons" role="group" aria-label="Prediction">
<button type="button" id="block-mode-best" aria-pressed="true">Best mode</button>
<button type="button" id="block-mode-flat" aria-pressed="false">Flat</button>
<button type="button" id="block-mode-planar" aria-pressed="false">Planar</button>
<button type="button" id="block-mode-direction" aria-pressed="false">Direction</button>
</div>
<div class="demo-controls">
<div class="demo-control">
<label for="block-direction"><span>Mode</span> <output id="block-direction-value" for="block-direction"></output></label>
<input id="block-direction" type="range" min="2" max="34" value="26">
</div>
<div class="demo-control">
<label for="block-qp"><span>Quantizer (QP)</span> <output id="block-qp-value" for="block-qp">30</output></label>
<input id="block-qp" type="range" min="10" max="46" value="30">
</div>
</div>
<div class="demo-tiles">
<div class="demo-tile"><p class="demo-label">1. Original</p><canvas id="block-original" role="img" aria-label="The block's original pixels"></canvas></div>
<div class="demo-tile"><p class="demo-label">2. Intra prediction</p><canvas id="block-predicted" role="img" aria-label="The predicted block, with the pixels above it and to its left"></canvas></div>
<div class="demo-tile"><p class="demo-label">3. Residual</p><canvas id="block-residual" role="img" aria-label="Original minus prediction, gray where they agree"></canvas></div>
<div class="demo-tile"><p class="demo-label">4. Coefficients</p><svg id="block-coefficients" viewBox="0 0 160 160" role="img" aria-label="The transformed residual"></svg></div>
<div class="demo-tile"><p class="demo-label">5. Levels sent</p><svg id="block-levels" viewBox="0 0 160 160" role="img" aria-label="The coefficients divided by the step and rounded"></svg></div>
<div class="demo-tile"><p class="demo-label">6. Rebuilt</p><canvas id="block-rebuilt" role="img" aria-label="Prediction plus the residual that survived"></canvas></div>
</div>
<p class="demo-hint">Tile 2 also shows the decoded pixels, above and to the left, that the prediction was made from. With a prediction from another frame, tiles 3 to 6 would work the same way. In tile 3, gray means no difference. Tile 4 says how strong each of the 64 patterns from the figure above is, with every number in the same place as its pattern. Tile 5 has those numbers divided by the step and rounded, and that is all that gets sent of the residual.</p>
<p class="demo-readout" id="block-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

The numbers in tile 4 are on a larger scale than the strengths you set in the figure before: the top left one is 8 times the average of the residual. The fine patterns at the bottom right are usually the first to become zero.

## 7. Entropy coding

The levels, modes and vectors still follow patterns. Most levels are zero, and blocks often repeat their neighbor's mode. The **entropy coder** gives likely values short codes and unlikely ones long codes. At best, a value that had probability $p$ takes

$$-\log_2 p\ \text{bits}$$

One that was 95% certain costs 0.07 bits, and a surprise that had a 5% chance costs 4.3. Codes made of whole bits, such as Huffman codes, can never spend less than one bit on a value. **Arithmetic coding** can, because it writes a long run of values as a single number.

- H.264 has two coders: CAVLC, based on code tables, and the stronger **CABAC**. HEVC and VVC use only CABAC. It breaks everything into yes-or-no decisions and keeps a running probability for each kind of decision.
- AV1 also uses an adaptive arithmetic coder, but each step can choose between up to 16 values. You may read that it uses ANS, another kind of entropy coder. AV1 tried that during development and didn't keep it.

Entropy coding loses nothing: the decoder reads back exactly the levels the encoder wrote.

## 8. Rebuilding, and the filters in the loop

The decoder runs the steps backward: read the levels, multiply by the step, undo the transform, add the prediction. That gives a whole picture, but not a clean one. Blocks are rounded separately, so they don't quite meet at their edges, and sharp details grow faint echoes called ringing. So the decoder has one more job, which is to clean this up with filters:

| Filter | Used in | What it does |
| --- | --- | --- |
| **Deblocking** | H.264, HEVC, VVC, AV1 | Softens the edge between two blocks if the step across it is small enough to be an artifact. A larger step is treated as a real edge and left alone. |
| **SAO** (sample adaptive offset) | HEVC, VVC | Adds small corrections, sent by the encoder, to pixels that sit on an edge or in a certain range of brightness. |
| **CDEF** (constrained directional enhancement) | AV1 | Finds the direction of the detail in each 8×8 block and removes ringing while keeping that detail sharp. |
| **Loop restoration** | AV1 | Runs one more filter, with settings sent by the encoder that bring the picture closer to the original. |

<figure class="demo" id="deblock-figure">
<figcaption class="demo-title">Try it: smooth the block edges</figcaption>
<p class="demo-hint">Both pictures show the same part of a frame, enlarged. The first is only rebuilt from its blocks, and the second has also been through the deblocking filter. The higher the quantizer, the more the edges show.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="deblock-qp"><span>Quantizer (QP)</span> <output id="deblock-qp-value" for="deblock-qp">42</output></label>
<input id="deblock-qp" type="range" min="22" max="46" value="42">
</div>
</div>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">Without the filter</p><canvas id="deblock-before" width="128" height="96" role="img" aria-label="Part of the picture rebuilt from its blocks, with visible edges between them"></canvas></div>
<div class="demo-tile"><p class="demo-label">With the filter</p><canvas id="deblock-after" width="128" height="96" role="img" aria-label="The same part after the deblocking filter, with the block edges smoothed"></canvas></div>
</div>
<p class="demo-readout" id="deblock-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

The encoder runs the same filters, because the filtered picture is the one that gets stored and used as a reference. So they sit inside the loop from section 2, which is why they are called **loop filters**. That makes them part of the format, and a decoder can't treat them as optional. The next chart shows what happens if it does.

<figure class="demo" id="drift-figure">
<figcaption class="demo-title">A decoder that skips the deblocking filter</figcaption>
<p class="demo-hint">A clip with an I-frame every 60 frames, decoded without the filter and compared with the correct result. The scale, PSNR, is the usual measure of how close two pictures are. Higher is closer, and 6 dB more means errors half as large.</p>
<svg class="demo-chart" id="drift-plot" role="img" aria-label="The error grows from frame to frame until the I-frame at frame 60, then starts over. The numbers are in the table below."></svg>
<p class="demo-readout" id="drift-readout"></p>
<details>
<summary>The numbers</summary>
<div class="demo-table">
<table>
<thead><tr><th>Frame</th><th class="num">0</th><th class="num">15</th><th class="num">30</th><th class="num">45</th><th class="num">59</th><th class="num">60</th><th class="num">75</th><th class="num">90</th><th class="num">105</th><th class="num">119</th></tr></thead>
<tbody><tr><td>PSNR, dB</td><td class="num">42.0</td><td class="num">40.9</td><td class="num">39.0</td><td class="num">37.7</td><td class="num">36.7</td><td class="num">44.1</td><td class="num">43.3</td><td class="num">41.2</td><td class="num">39.6</td><td class="num">38.7</td></tr></tbody>
</table>
</div>
</details>
<noscript><p class="demo-hint">The chart needs JavaScript.</p></noscript>
</figure>

The first frame is only slightly off. Each following frame is predicted from the one before it, so the error builds up until the next I-frame starts from scratch. This is called **drift**. It would also happen if the encoder predicted from the original frames, which the decoder doesn't have.

One step of AV1 stays outside the loop: film grain. Real grain takes many bits, so the encoder can remove it and send a short description instead. The decoder adds similar grain to the picture it shows, after the clean picture has been stored for reference.

So decoding takes more work than adding two blocks together. In H.264, the deblocking filter alone [can easily be a third of it](https://doi.org/10.1109/TCSVT.2003.815175). It's still the easy side, because there is nothing to decide: the format fixes every step, and each block is rebuilt once. The encoder has to try many ways of coding every block, and the next section shows how it picks one.

## 9. How the encoder chooses

For every block, the encoder could combine thousands of sizes, modes, vectors and levels. A choice that is more accurate usually costs more bits, so it needs a way to weigh one against the other:

$$J=D+\lambda R$$

Here $D$ is the error that remains (the sum of squared differences), $R$ is the number of bits, and $\lambda$ says how much error one bit is worth. The encoder takes the choice with the lowest $J$. This is **rate–distortion optimization**, or RDO. The value of $\lambda$ rises with QP: at low quality bits are precious, and more error is accepted to save them.

<figure class="demo" id="encoder-figure">
<figcaption class="demo-title">Try it: let the encoder choose</figcaption>
<p class="demo-hint">The small encoder in this page codes the picture as a single I-frame, live in your browser. Change the quantizer, or how much the encoder may try, and watch where it uses small blocks. Click the picture to choose another area for the last table.</p>
<div class="demo-buttons" role="group" aria-label="What the encoder may try">
<button type="button" id="encoder-flat" aria-pressed="false">Flat only</button>
<button type="button" id="encoder-modes" aria-pressed="false">35 modes</button>
<button type="button" id="encoder-sizes" aria-pressed="true">35 modes, all sizes</button>
</div>
<div class="demo-controls">
<div class="demo-control">
<label for="encoder-qp"><span>Quantizer (QP)</span> <output id="encoder-qp-value" for="encoder-qp">34</output></label>
<input id="encoder-qp" type="range" min="18" max="46" value="34">
</div>
</div>
<div class="demo-picture">
<canvas id="encoder-picture" width="384" height="224"></canvas>
<svg id="encoder-overlay" viewBox="0 0 384 224" tabindex="0" role="img" aria-label="The coded picture with its block borders and the chosen 32×32 area. Arrow keys move the area."></svg>
</div>
<div class="demo-buttons" role="group" aria-label="Show">
<button type="button" id="encoder-borders" aria-pressed="true">Block borders</button>
</div>
<div class="demo-table demo-table--fit">
<table>
<thead><tr><th>The encoder may use</th><th class="num">Kilobits</th><th class="num">PSNR, dB</th><th class="num">Time here, ms</th></tr></thead>
<tbody id="encoder-rows"></tbody>
</table>
</div>
<svg class="demo-chart" id="encoder-plot" role="img" aria-label="Quality against size for the three encoders. Up and to the left is better."></svg>
<p class="demo-legend"><span class="key-1">Flat only</span><span class="key-2">35 modes</span><span class="key-3">35 modes, all sizes</span></p>
<p class="demo-hint">Up and to the left is better: closer to the original with fewer bits. The dots mark the quantizer you chose.</p>
<p class="demo-readout" id="encoder-saving"></p>
<p class="demo-label">The outlined 32×32 area, coded five ways, with the cheapest highlighted</p>
<div class="demo-table demo-table--fit">
<table>
<thead><tr><th>Blocks</th><th class="num">Error <i>D</i></th><th class="num">Bits <i>R</i></th><th class="num"><i>D</i> + <i>λR</i></th></tr></thead>
<tbody id="encoder-area"></tbody>
</table>
</div>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

In the area outlined at the start, one 32×32 block would take 1,085 bits and leave an error of 57,990. The mix the encoder found takes 547 bits and has a smaller error, 43,786. Click other areas to compare. The search settles each block before it moves on to the next, so now and then an even split turns out slightly cheaper than the mix it chose.

Trying every combination in full would take far too long, so real encoders guess: they compare rough errors first, stop early, and reuse what worked next door. A **preset** sets how far the search goes. x264 and x265 are widely used encoders for H.264 and HEVC, and SVT-AV1 is one for AV1. This table shows a five-second 720p clip coded to about the same quality, a score of 90 on VMAF, which is a metric trained on viewers' ratings:

| Encoder and preset | Size | Encoding time |
| --- | ---: | ---: |
| x264 ultrafast | 5,153 kB | 0.5 s |
| x264 medium | 487 kB | 1.0 s |
| x264 veryslow | 372 kB | 3.9 s |
| x265 medium (HEVC) | 354 kB | 1.0 s |
| SVT-AV1 preset 6 | 118 kB | 1.8 s |

The three x264 files play in the same decoders. The clip is a slow pan over the picture above with some noise added, and it is easy to predict. Other videos give other ratios, so trust the order here more than the numbers.

The small encoder in the figure holds up well on its one picture. At the same quality (33 dB) it needs about 10% fewer bits than an I-frame from x264's veryslow preset, and about 12% more than one from x265's. Its bit counts are what an adaptive arithmetic coder would spend, and it runs no deblocking filter.

## 10. Frame types, GOPs and seeking

- An **I-frame** uses only intra prediction.
- A **P-frame** can also copy each block from a frame decoded before it.
- A **B-frame** can blend two references per block, usually one shown before it and one shown after it. B-frames are usually the smallest.

Using a frame that comes later sounds impossible, but frames aren't sent in the order they are shown. The encoder sends the later frame first, and then the B-frames in between:

<figure class="demo">
<figcaption class="demo-title">Shown in one order, sent in another</figcaption>
<p class="demo-hint">Four frames, numbered in the order they are shown. The highlighted P-frame is sent early, because the two B-frames need it.</p>
<svg class="flow flow--small" viewBox="0 0 340 190" role="img" aria-label="Frames 1 to 4 are shown as I, B, B, P. They are sent as I, P, B, B, so frame 4 goes second.">
<g>
<path d="M90 54L90 134" marker-end="url(#flow-tip)"/>
<path d="M162 54L234 134" marker-end="url(#flow-tip)"/>
<path d="M234 54L306 134" marker-end="url(#flow-tip)"/>
<path d="M306 54L162 134" marker-end="url(#flow-tip)"/>
</g>
<text x="27" y="36">Shown</text>
<text x="27" y="164">Sent</text>
<g><rect x="60" y="8" width="60" height="46" rx="10"/><text x="90" y="28">I</text><text class="flow-note" x="90" y="45">frame 1</text></g>
<g><rect x="132" y="8" width="60" height="46" rx="10"/><text x="162" y="28">B</text><text class="flow-note" x="162" y="45">frame 2</text></g>
<g><rect x="204" y="8" width="60" height="46" rx="10"/><text x="234" y="28">B</text><text class="flow-note" x="234" y="45">frame 3</text></g>
<g class="shared"><rect x="276" y="8" width="60" height="46" rx="10"/><text x="306" y="28">P</text><text class="flow-note" x="306" y="45">frame 4</text></g>
<g><rect x="60" y="136" width="60" height="46" rx="10"/><text x="90" y="156">I</text><text class="flow-note" x="90" y="173">frame 1</text></g>
<g class="shared"><rect x="132" y="136" width="60" height="46" rx="10"/><text x="162" y="156">P</text><text class="flow-note" x="162" y="173">frame 4</text></g>
<g><rect x="204" y="136" width="60" height="46" rx="10"/><text x="234" y="156">B</text><text class="flow-note" x="234" y="173">frame 2</text></g>
<g><rect x="276" y="136" width="60" height="46" rx="10"/><text x="306" y="156">B</text><text class="flow-note" x="306" y="173">frame 3</text></g>
</svg>
</figure>

The P-frame needs only the I-frame, so the decoder can rebuild it early and keep it until it's time to show it. By then, both B-frames have used it. The later frame can also be an I-frame, which needs nothing at all.

In the file, each frame is stored as a **packet**: its compressed data, with a small label. The decoder takes in packets and gives out frames. (Network packets are something else. They are much smaller, so sending one frame can take hundreds of them.)

Because the two orders differ, the label carries two times: when to decode the packet (**DTS**, decoding time stamp) and when to show the frame (**PTS**, presentation time stamp).

**Why go to this trouble?** The idea is to put the quality into the frames that others copy from:

1. When every frame copies from the one shown before it, all of them have to be good. Otherwise the errors of one are copied into the next, which has to spend bits on repairing them.
2. Frame 4 can copy straight from frame 1 instead. Then nothing copies from frames 2 and 3, so they can be lower quality. Their errors end there.
3. If frame 4 is also sent before them, frames 2 and 3 can copy from it. Now both have a good frame on each side, and for frame 3 the later one is the closer of the two.

So P-frames get better quality than B-frames, because other frames copy from them. The I-frame gets the best, because everything after it is built on it.

These are the average frame sizes x264 needed for a slow pan in 720p, coded both ways at the same average quality:

| Size in bytes | In the order shown | Frame 4 sent early |
| --- | ---: | ---: |
| Frame 2 | 5,210 (P) | 480 (B) |
| Frame 3 | 5,210 (P) | 480 (B) |
| Frame 4 | 5,210 (P) | 5,350 (P) |
| **Together** | **15,630** | **6,310** |

The B-frames need so little because they can copy nearly everything. That leaves hardly any residual to round, so in this clip they come out as good as the P-frames. With noise, which can't be copied, they come out clearly worse.

Frame 4 pays for this with a longer jump. It copies from three frames back instead of one, and the more has changed by then, the larger it gets. In a pan that costs almost nothing, because three frames later it's still the same picture, only shifted further. In a picture that turns, the same jump doubles the P-frame, from 10,160 to 21,230 bytes, because a plain vector can shift a block but not turn it. That takes back most of what the B-frames save: together, the three frames only shrink from 30,480 to 26,690 bytes.

Sending a frame early also costs time. The encoder has to wait for it before it can send the ones in between, so video calls usually do without B-frames.

B-frames can also be stacked in layers, where one B-frame is a reference for others and gets better quality for it. AV1 doesn't use the names P and B: any of its inter frames can blend two references, and a frame can be stored now and shown later.

The frames from one I-frame up to the next form a **group of pictures** (GOP). To show a frame in the middle, a decoder has to start at a point that needs nothing earlier, and decode forward from there. Such a point is called a **key frame**. It's also where you can join a live stream, switch to another quality, or cut a video without coding it again.

**An I-frame isn't automatically such a point.** It needs no other frame itself, but the frames after it may still copy from frames before it. Say frame 3 is an I-frame, and frame 4 copies a block from frame 2. If you start at frame 3, that frame is fine, but frame 4 is broken, because frame 2 was never decoded. A key frame is an I-frame with a promise: no frame shown after it looks back past it. The formats mark these safe points separately:

- An **IDR** frame (instantaneous decoding refresh) is the strictest kind of key frame. It tells the decoder to forget every frame it has decoded so far, so nothing after it can copy from anything before it. The GOP that ends there is **closed**. H.264, HEVC and VVC use this name, and AV1 simply calls it a key frame.
- In an **open** GOP, the B-frames shown just before an I-frame can copy both from it and from the GOP before it. They are sent right after the I-frame, so it's the only frame of the new GOP they can use. Decoding can start at that I-frame, which HEVC calls a CRA picture (clean random access), but those B-frames have to be dropped, because half of what they need is missing.
- Any other I-frame promises nothing. Encoders add them at scene cuts. In a test clip with cuts close together, x264 wrote three I-frames, and only the first was marked as a key frame.

<figure class="demo" id="gop-figure">
<figcaption class="demo-title">Try it: seek to a frame</figcaption>
<p class="demo-hint">Click a frame to see what has to be decoded to show it. An arc joins a frame to one it is predicted from, and frames that aren't needed are dimmed. The bars are the sizes x264 produced for the first 25 frames of the test clip.</p>
<div class="demo-buttons" role="group" aria-label="Structure">
<button type="button" id="gop-closed" aria-pressed="true">Closed GOPs</button>
<button type="button" id="gop-open" aria-pressed="false">Open GOPs</button>
<button type="button" id="gop-pyramid" aria-pressed="false">B-frames in layers</button>
<button type="button" id="gop-intra" aria-pressed="false">Only I-frames</button>
</div>
<div class="demo-controls">
<div class="demo-control">
<label for="gop-frame"><span>Frame to show</span> <output id="gop-frame-value" for="gop-frame">10</output></label>
<input id="gop-frame" type="range" min="0" max="24" value="10">
</div>
</div>
<svg class="demo-chart" id="gop-plot" role="img" aria-label="Twenty-five frames with their types and sizes. The frames needed for the chosen one are highlighted and listed below."></svg>
<p class="demo-readout" id="gop-summary" aria-live="polite"></p>
<p class="demo-readout" id="gop-order"></p>
<p class="demo-hint" id="gop-total"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

With only I-frames, every frame is a seek point, but the file is three times larger. Long GOPs save space and make seeking slower: x264 allows up to 250 frames between key frames by default, which is more than eight seconds at 30 frames per second.

## 11. Building a player

```text
file → demuxer → packets → decoder → frames → queue → renderer
```

1. The **demuxer** opens the file. MP4, MKV and WebM files are **containers**: they hold packets of video, sound and subtitles, all mixed together. The demuxer sorts them out, and each comes with its DTS and PTS.
2. The **decoder** runs in software (libavcodec, dav1d) or on the GPU's video unit, which is separate hardware from the shader cores. Programs reach that unit through interfaces such as Direct3D 11 and 12 video, VA-API, VideoToolbox, NVDEC or Vulkan Video.
3. The **queue** keeps a few decoded frames ready, so that one slow frame doesn't cause a stutter. It is usually a small ring of textures that get reused, because a 4K 10-bit frame takes 25 MB.
4. The **clock** decides when each frame is due. Most players follow the audio, since a gap in the sound is more noticeable than a frame shown twice.
5. The **renderer** converts the frame to RGB in a shader, scales it, applies [tone mapping](/notes/pixel-formats-and-hdr/#9-tone-mapping) if needed, and draws subtitles and controls on top.

**Keep the frames on the GPU.** Copying 4K 10-bit frames to main memory at 60 frames per second moves 1.5 GB every second, and copying them back moves as much again. With **zero-copy** playback the decoder writes into a texture (in a format such as [NV12 or P010](/notes/pixel-formats-and-hdr/#4-layouts-in-memory)) and the renderer reads that same texture.

**Seeking** involves every part of the player:

1. Stop, and empty the queues.
2. Have the demuxer jump to the last key frame at or before the target.
3. Reset the decoder, since its references belong to the old position.
4. Decode forward, and drop frames until one reaches the target time.
5. Restart the clock from the first frame shown.

**The frame's last step varies.** Usually the player's window goes to the system's compositor, which draws all windows into one image of the desktop, and the display controller sends that image to the monitor. Display controllers also have a few **overlay planes**: extra images that they scale and blend in while the screen is being sent. A player can hand its video over that way, so that the GPU doesn't have to draw it at all. A full-screen window can also go to the display directly. So there isn't always one framebuffer that holds the whole desktop.

## Common misconceptions

The properties of a video file list its bitrate, codec, resolution and container. None of them says how good the picture is.

**"More bitrate means better quality."** That's true only if everything else stays the same. Here is the clip from section 9, coded four ways into 500 kB. VMAF is the quality score from the same section, and 100 is the best:

| Encoder and preset | Format | VMAF |
| --- | --- | ---: |
| x264 ultrafast | H.264 | 58 |
| x264 veryslow | H.264 | 93 |
| x265 ultrafast | HEVC | 90 |
| SVT-AV1 preset 6 | AV1 | 98 |

The bitrate is the same, and the result is anything from poor to nearly perfect. The video itself matters too. A person talking in front of a wall needs few bits. Water, smoke or confetti needs many, because little of it can be copied from the frame before.

**"A newer codec means better quality."** HEVC is newer than H.264, but the HEVC file in the table loses to the second H.264 file, because its encoder was told to hurry. The format only fixes how a file is decoded. A newer one gives the encoder better tools for saving bits, and the encoder can use them well or badly. (H.264 is a format. x264 is one of the programs that write it.)

**"Converting a video to a newer codec makes it better."** The new encoder is given the decoded picture, errors included. It can't bring back what the first encoder threw away, and it adds errors of its own. The clip in 500 kB of H.264 from x264's medium preset scores 90. Converted to HEVC at the same size, it scores 88. Made from the original, the HEVC file scores 92.

**"4K looks better than 1080p."** Only if there are enough bits for all those pixels. The same is true for 1080p and 540p, which is the same step in size:

<figure class="demo">
<figcaption class="demo-title">Two files of the same size, 0.3 Mbit/s each</figcaption>
<p class="demo-hint">The same part of the same frame, with the 540p picture scaled up as in a player.</p>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">1080p, VMAF 14</p><img src="assets/size-1080.webp" width="560" height="420" loading="lazy" alt="A lake in a valley. The hills and forests are smeared into blurry patches."></div>
<div class="demo-tile"><p class="demo-label">540p, VMAF 56</p><img src="assets/size-540.webp" width="560" height="420" loading="lazy" alt="The same lake and valley, with clearly visible hills and single trees."></div>
</div>
</figure>

At 2 Mbit/s there are enough bits for both, and 1080p wins with 69 against 64.

**"MKV is better than MP4."** Both are only containers for the packets (section 11). The packets can be moved from one to the other without decoding them, and the picture stays exactly the same. What differs is which kinds of sound and subtitles fit in, and which players open the file.

To judge the quality, look at the picture, or compare it with the original using a score such as VMAF.

## See it yourself

These commands need [FFmpeg](https://ffmpeg.org/), a free set of command-line tools for video. Put the name of any video in place of `video.mp4`. They use only its first 15 seconds, so none of them takes long. The samples come from a test clip, in which a square slides to the right over a landscape.

**List the frames.** You get one line per frame, in the order they are shown:

```powershell
ffprobe "video.mp4" -v error -read_intervals "%+15" -select_streams v:0 -show_entries frame=pict_type,key_frame -of compact=p=0
```

```text
key_frame=1|pict_type=I|
key_frame=0|pict_type=B
key_frame=0|pict_type=B
key_frame=0|pict_type=B
key_frame=0|pict_type=P
key_frame=0|pict_type=B
```

The letter is the frame type, and `key_frame=1` marks a key frame.

**List the packets.** A packet is one frame in compressed form. You get one line for each, in the order they are stored:

```powershell
ffprobe "video.mp4" -v error -read_intervals "%+15" -select_streams v:0 -show_entries packet=pts_time,dts_time,size,flags -of compact=p=0
```

```text
pts_time=0.000000|dts_time=-0.066667|size=106367|flags=K__
pts_time=0.133333|dts_time=-0.033333|size=10186|flags=___
pts_time=0.066667|dts_time=0.000000|size=1202|flags=___
pts_time=0.033333|dts_time=0.033333|size=699|flags=___
pts_time=0.100000|dts_time=0.066667|size=1213|flags=___
pts_time=0.266667|dts_time=0.100000|size=12926|flags=___
```

`pts_time` is when to show the frame and `dts_time` is when to decode it, both in seconds. The size is in bytes, and `K` marks a key frame.

The second packet is the P-frame. It's shown at 0.133 seconds, but stored before the three B-frames that are shown ahead of it. It takes 10 kB, and each of them only about 1 kB. The first decoding times are negative, because decoding has to start a little before the first frame is shown. (For an MKV file they read `N/A`.)

**Draw the motion vectors.** A window opens and plays the video, with an arrow on every block that is copied from another frame. It closes by itself at the end, or when you press Esc:

```powershell
ffplay "video.mp4" -v error -autoexit -t 15 -flags2 +export_mvs -vf codecview=mv=pf+bf+bb
```

<figure class="demo">
<figcaption class="demo-title">One frame of the test clip, enlarged</figcaption>
<p class="demo-hint">The square has long arrows. The landscape moves only slowly, so its arrows are hardly more than dots.</p>
<img src="assets/motion-vectors.webp" width="1440" height="810" loading="lazy" alt="A square picture in front of a mountain landscape. Rows of arrows pointing right cover the square, and the landscape around it is covered with tiny marks.">
</figure>

The arrows point the way things move, even when the vector itself points back to an earlier frame. HEVC, VP9 and AV1 videos play without arrows, so for those use the copy that the last step makes.

**Play it without the deblocking filter.** In a good file you would hardly see a difference. So first make a strongly compressed copy, called `small.mp4`:

```powershell
ffmpeg -v error -t 15 -i "video.mp4" -c:v libx264 -crf 40 -an small.mp4
```

Then play that copy without the filter:

```powershell
ffplay small.mp4 -v error -autoexit -skip_loop_filter all
```

Block edges show up all over the picture, and they get worse until the next key frame. To compare, play the copy again without `-skip_loop_filter all`. You can delete it afterwards.

<figure class="demo">
<figcaption class="demo-title">Part of the strongly compressed test clip after 3.6 seconds, enlarged</figcaption>
<div class="demo-tiles demo-tiles--two">
<div class="demo-tile"><p class="demo-label">With the filter</p><img src="assets/filter-on.webp" width="640" height="480" loading="lazy" alt="Hills above a lake, blurry but smooth."></div>
<div class="demo-tile"><p class="demo-label">Without the filter</p><img src="assets/filter-off.webp" width="640" height="480" loading="lazy" alt="The same hills and lake, covered with visible square blocks and hard lines."></div>
</div>
</figure>

To look at a later part, such as from 60 seconds on, write `"60%+15"` instead of `"%+15"`, and `-ss 60 -t 15` instead of `-t 15`.

## Check your understanding

- Every block gets its own prediction and its own residual, which is the original minus that prediction.
- The encoder predicts from decoded pixels, because the decoder never has the original.
- The transform describes the residual with premade patterns, and the entropy coder packs the result. Quality is lost when the quantizer rounds.
- A vector says what is cheap to copy, which isn't always how things moved.
- Loop filters change the frames that later frames are predicted from, so skipping them damages those too.
- Two files of the same format and quality can differ tenfold in size, depending on how hard the encoder tried.
- Frames are sent in the order they have to be decoded, which isn't always the order they are shown.
- Frames that others copy from get better quality than frames that nothing copies from.
- Seeking starts at a key frame. An I-frame may or may not be one.

## Sources

- [An overview of AV1](https://arxiv.org/abs/2008.06091) by its developers, and the [AV1 specification](https://aomediacodec.github.io/av1-spec/av1-spec.pdf).
- Short technical summaries of [H.264](https://datatracker.ietf.org/doc/html/rfc6184), [HEVC](https://datatracker.ietf.org/doc/html/rfc7798) and [VVC](https://datatracker.ietf.org/doc/html/rfc9328) in the RFCs that define how to stream them.
- [H.264's transform and quantizer](https://www.vcodex.com/h264avc-4x4-transform-and-quantization/), explained by Vcodex.
- [H.264's deblocking filter](https://doi.org/10.1109/TCSVT.2003.815175), described by its designers.
- [The Linux display driver guide](https://docs.kernel.org/gpu/drm-kms.html) on planes, and Microsoft on [how a window reaches the screen](https://learn.microsoft.com/en-us/windows/win32/direct3ddxgi/for-best-performance--use-dxgi-flip-model).
- Two longer lists of misconceptions: [what to know before touching a video file](https://gist.github.com/arch1t3cht/b5b9552633567fa7658deee5aec60453) by arch1t3cht, and [export myths](https://blog.frame.io/2024/02/26/video-bitrates-and-export-myths/) by Frame.io.
- The measurements were made for this note with FFmpeg, x264, x265, libaom and SVT-AV1 builds from mid-2025. The picture is AI-made, from [my image gallery](https://cheshire0xff.github.io/image-gallery/).
