---
title: "Logarithms and the Scales Made of Them"
date: 2026-12-24
tags: [math, audio]
summary: >-
  What log, ln and log₂ ask, which base a plain "log" means, and why decibels, camera stops, octaves, pH and earthquakes all count in logarithms, with figures to see and hear it.
ai: Claude Opus 5.6
---

## What this note explains

A logarithm asks one question: **to which power?** $\log_2 8$ is 3, because 2 to the power of 3 is 8. That is the whole idea. What makes logs confusing is mostly the way they are written, since a plain "log" can mean three different things.

Sections 1 to 3 sort that out. The rest is about scales that are logarithms without saying so, above all decibels for sound and stops for light.

[toc]

---

## 1. One question

$\log_2 8$ asks: 2 to which power is 8? The small 2 is the **base**. The answer is 3, because 2 × 2 × 2 = 8. If the answer is a whole number, it simply says how many copies of the base you multiply:

| Written | Asks | Answer |
| --- | --- | --- |
| $\log_2 8$ | 2 to which power is 8? | 3, because 2 × 2 × 2 = 8 |
| $\log_{10} 1000$ | 10 to which power is 1,000? | 3, because 10 × 10 × 10 = 1,000 |
| $\ln 20$ | e to which power is 20? | about 3, because e × e × e = 20.09 |

ln is the **natural logarithm**. Its base is a number called e, about 2.718, and section 2 says what is natural about it.

Most answers aren't whole numbers. 5 lies between 4 and 8, so $\log_2 5$ lies between 2 and 3. It is about 2.32.

Three things are true for all of these bases:

- The log of 1 is 0, because any base to the power of 0 is 1.
- Numbers between 0 and 1 have negative logs, because you divide instead of multiplying. Dividing 1 by 10 twice gives 0.01, so $\log_{10} 0.01$ is −2.
- 0 has no log, and neither do negative numbers. However often you divide, you get closer to 0 but never reach it.

<figure class="demo" id="ruler-figure">
<figcaption class="demo-title">Try it: one number, three rulers</figcaption>
<p class="demo-hint">Each ruler starts at 1 and multiplies by its base from mark to mark. The count below a mark is the log of the number above it. Move the slider to read the logs of any number.</p>
<div class="demo-controls">
<div class="demo-control">
<label for="ruler-number"><span>Number</span> <output id="ruler-number-value" for="ruler-number">5</output></label>
<input id="ruler-number" type="range" min="0" max="3" step="0.001" value="0.699">
</div>
</div>
<svg class="demo-chart" id="ruler-plot" role="img" aria-label="Three rulers from 1 to 1,000, one below the other, with marks at the powers of 2, of e and of 10. The logs of the chosen number are in the text below."></svg>
<p class="demo-readout" id="ruler-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

## 2. Which base?

**A plain "log" doesn't say its base.** What it means depends on who wrote it:

| Where | "log" means |
| --- | --- |
| Engineering, calculators, Excel | base 10 |
| Mathematics, Python, JavaScript, C# | base e, the same as ln |
| Computer science | often base 2 |

If you aren't sure, try the log of 100. The answer 2 means base 10, 4.6 means base e, and 6.6 means base 2. ln always means base e. And if you write a log yourself, add the base, and nobody has to guess.

**Luckily, the base changes very little.** The three rulers measure the same distance in different units, like centimeters and inches. One step of × 10 is always 3.32 steps of × 2, everywhere on the ruler. So logs with different bases differ only by a fixed factor, and you can get any of them from any other by dividing:

$$\log_2 5=\frac{\ln 5}{\ln 2}=\frac{1.609}{0.693}=2.32$$

**What is natural about e?** For small changes, ln is almost the same as the percentage: ln 1.01 is 0.00995, and ln 1.05 is 0.049. No other base does that. So ln turns up wherever something grows or shrinks by a percentage, such as savings or radioactive material.

## 3. Multiplying becomes adding

8 is three doublings, and 4 is two. Multiply them and you get 32, which is five:

$$\log_2(8\times 4)=\log_2 8+\log_2 4=3+2=5$$

So logs turn multiplying into adding, and dividing into subtracting. Before there were calculators, people multiplied large numbers this way, with printed tables of logs or with slide rules.

For a scale, it means that **equal steps are equal factors**. From 1 to 2 is one step on the first ruler, and so is from 500 to 1,000. That helps in two cases:

- The values cover a huge range. 10, 100, 1,000 and 10,000 become 1, 2, 3 and 4.
- The factor matters more than the difference. That is how ears and eyes work, as the next two sections show.

## 4. Sound: decibels

A **decibel** (dB) says how many times stronger one sound is than another, written as a log. It is a tenth of a **bel**, just as a decimeter is a tenth of a meter, and one bel is 10 times the power. That is where the two tens in the formula come from:

$$\text{decibels}=10\,\log_{10}\frac{P_2}{P_1}$$

$P_1$ and $P_2$ are the power of the two sounds, which is the energy they carry every second. Often the **amplitude** is known instead, which is how far the wave swings. The power grows with its square: twice the amplitude is four times the power. The log of a square is twice the log, because multiplying becomes adding, so the 10 turns into a 20:

$$\text{decibels}=20\,\log_{10}\frac{A_2}{A_1}$$

In practice, a few steps are enough:

| Louder by | Power | Amplitude |
| ---: | ---: | ---: |
| 1 dB | × 1.26 | × 1.12 |
| 3 dB | × 2 | × 1.41 |
| 6 dB | × 4 | × 2 |
| 10 dB | × 10 | × 3.16 |
| 20 dB | × 100 | × 10 |

You can put the others together from these. 16 dB is 10 + 6, so it is about 10&nbsp;×&nbsp;4&nbsp;=&nbsp;40 times the power.

To the ear, 1 dB is about the smallest difference people notice, and 10 dB more sounds about twice as loud:

<figure class="demo" id="decibel-figure">
<figcaption class="demo-title">Try it: hear the steps</figcaption>
<p class="demo-hint">Each button plays a quiet tone and a louder one, twice. Turn the volume down first. The waves show the amplitude of both.</p>
<div class="demo-buttons" role="group" aria-label="How much louder the second tone is">
<button type="button" id="decibel-1" aria-pressed="false">1 dB</button>
<button type="button" id="decibel-3" aria-pressed="false">3 dB</button>
<button type="button" id="decibel-6" aria-pressed="false">6 dB</button>
<button type="button" id="decibel-10" aria-pressed="true">10 dB</button>
<button type="button" id="decibel-20" aria-pressed="false">20 dB</button>
</div>
<svg class="demo-chart" id="decibel-waves" role="img" aria-label="Two waves side by side. The second one swings further, by the amplitude in the text below."></svg>
<p class="demo-readout" id="decibel-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

**Decibels always compare two things.** One sound alone can only have 60 dB because everybody compares it with the same reference, which gets 0 dB. There is a different one for each kind of decibel:

| Decibels for | 0 dB is | Examples |
| --- | --- | --- |
| Sound in the air (dB SPL, dBA) | about the quietest sound people can hear | conversation: 60 to 70, concert: 94 to 110 |
| Audio files (dBFS) | the loudest value the file can hold | half that amplitude: −6 |
| Pictures (PSNR) | an error as large as the step from black to white | an error a hundredth of that: 40 |

(SPL stands for sound pressure level, and FS for full scale. dBA counts the pitches that ears hear badly for less. PSNR is what [How Video Compression Works](/notes/video-compression/) measures quality in.)

## 5. Light: stops

Photographers count light in **stops**. One stop more is twice the light, so stops are logs with base 2. A photo exposed for 1/50 of a second instead of 1/100 gets one stop more.

HDR screens are measured in stops too. One that shows highlights of 1,000 nits next to a white of 200 goes 5 times above it, which is $\log_2 5$ = 2.3 stops. (Nits measure how bright a screen is. [Pixel Formats, Color and HDR](/notes/pixel-formats-and-hdr/) explains the rest.)

Doublings suit the eye, because it judges light by factors too:

<figure class="demo">
<figcaption class="demo-title">Two ways from dark to bright</figcaption>
<p class="demo-hint">The numbers are amounts of light. Both rows go from 1 to 128 in seven steps.</p>
<p class="demo-label">Adding about 18 each time</p>
<div class="swatch swatch--numbered swatch--grays" role="img" aria-label="Eight grays with 1, 19, 37, 55, 74, 92, 110 and 128 parts of light. The first is almost black, the second already a middle gray, and the last ones look nearly the same."><span style="background: rgb(22 22 22)">1</span><span style="background: rgb(108 108 108)">19</span><span style="background: rgb(147 147 147); color: #000">37</span><span style="background: rgb(176 176 176); color: #000">55</span><span style="background: rgb(200 200 200); color: #000">74</span><span style="background: rgb(220 220 220); color: #000">92</span><span style="background: rgb(238 238 238); color: #000">110</span><span style="background: rgb(255 255 255); color: #000">128</span></div>
<p class="demo-label">Doubling each time: one stop per step</p>
<div class="swatch swatch--numbered swatch--grays" role="img" aria-label="Eight grays with 1, 2, 4, 8, 16, 32, 64 and 128 parts of light. Every one is visibly brighter than the one before."><span style="background: rgb(22 22 22)">1</span><span style="background: rgb(34 34 34)">2</span><span style="background: rgb(49 49 49)">4</span><span style="background: rgb(71 71 71)">8</span><span style="background: rgb(99 99 99)">16</span><span style="background: rgb(137 137 137); color: #000">32</span><span style="background: rgb(188 188 188); color: #000">64</span><span style="background: rgb(255 255 255); color: #000">128</span></div>
</figure>

In the first row, the first step is a huge jump, and the last ones are small. In the second row, every step is easy to see, although the first adds 1 and the last adds 64. That is also why a screen with 1,000 nits doesn't look twice as bright as one with 500.

The last doubling covers half of the whole range, from 64 to 128. If a camera stored plain amounts of light, the brightest stop would take half of all the numbers it has. So many cameras can film **in log**: they store the log of the light, and every stop gets about the same share. Such a video looks flat and pale until the log is undone.

## 6. More scales made of logs

| Scale | One step more means | Base |
| --- | --- | ---: |
| Octaves in music | twice the frequency | 2 |
| Bits | twice as many possible values | 2 |
| pH | a tenth of the acid | 10 |
| Earthquake magnitude | 10 times the swing on the seismograph, and about 32 times the energy | 10 |
| Star magnitude | 2.5 times less light | 2.5 |

**pH and star magnitudes run backward.** Water with a pH of 5 is 10 times more acidic than water with 6. A star of magnitude 1 is 100 times brighter than one of magnitude 6, which is about the faintest that people can see without a telescope.

**Bits are why logs turn up in programming.** 8 bits hold 256 values, because $\log_2 256$ is 8. And finding a name in a sorted list of a million takes at most 20 looks. Every look halves what is left, and $\log_2$ of a million is 19.9.

## 7. Charts with a log axis

Charts use the same trick. On a **log axis**, equal distances are equal factors, so whatever grows by the same percentage every year becomes a straight line:

<figure class="demo" id="growth-figure">
<figcaption class="demo-title">Try it: the same money on two axes</figcaption>
<p class="demo-hint">1,000 on day one, growing by 3%, 7% or 10% a year. The buttons change only the axis, never the numbers. Point at the chart to read another year.</p>
<div class="demo-buttons" role="group" aria-label="Axis">
<button type="button" id="growth-even" aria-pressed="true">Normal axis</button>
<button type="button" id="growth-log" aria-pressed="false">Log axis</button>
</div>
<svg class="demo-chart" id="growth-plot" tabindex="0" role="img" aria-label="Three growing amounts of money over 40 years. Arrow keys choose the year for the text below."></svg>
<p class="demo-readout" id="growth-summary" aria-live="polite"></p>
<noscript><p class="demo-hint">This figure needs JavaScript.</p></noscript>
</figure>

## Common misconceptions

**"ln 3 means e to the power of 3."** It is the other way around. The number after the log is the result, and the answer is the power. e to the power of 3 is about 20, so ln 20 is about 3. ln 3 asks which power of e makes 3, and that is 1.1.

**"0 dB is silence."** It means "as strong as the reference". For sound in the air, that is about the quietest sound people can hear, and anything quieter has negative decibels. Real silence has no number at all, because 0 has no log.

**"60 dB and 60 dB make 120 dB."** They make 63 dB. Two equal machines have twice the power of one, and twice the power is 3 dB more. 120 dB would be a million times the power.

**"80 dB is twice as loud as 40 dB."** It is four steps of 10 dB, and each of them sounds about twice as loud. So it sounds about 16 times as loud, and has 10,000 times the power.

**"An earthquake of magnitude 8 is twice as strong as one of 4."** Four steps are 10 × 10 × 10 × 10, so the seismograph swings 10,000 times as far. The energy is about a million times as large.

**"The lines in the chart are close together, so the values are too."** On a log axis, 10,000 and 20,000 are as close as 10 and 20. Look at the numbers on the axis before you compare heights.

## See it yourself

**Find out which log a program means.** This is the test with 100 from section 2, in Python:

```powershell
python -c "import math; print(math.log(100), math.log2(100), math.log10(100))"
```

It prints three numbers:

```text
4.605170185988092 6.643856189774724 2.0
```

The first one is the plain `log`, so in Python it has the base e.

**Measure a sound in decibels.** This needs [FFmpeg](https://ffmpeg.org/), a free set of command-line tools. The command makes a tone of one second and measures it, without playing or saving anything:

```powershell
ffmpeg -hide_banner -nostats -f lavfi -i "sine=duration=1" -af "volumedetect" -f null -
```

One of the lines it prints ends with the tone's largest amplitude:

```text
max_volume: -18.1 dB
```

These are the decibels of audio files, so 0 would be the loudest possible value. Now write `volume=2,volumedetect` instead of `volumedetect`, which doubles the amplitude first:

```text
max_volume: -12.0 dB
```

That is 6 dB more, as in the table of section 4. To measure a song of your own, replace `-f lavfi -i "sine=duration=1"` with `-i "song.mp3"`.

## Check your understanding

- $\log_2 8$ asks which power of 2 is 8. The answer is 3.
- A plain "log" can mean base 10, e or 2. Logs with different bases differ only by a fixed factor.
- On a log scale, equal steps are equal factors.
- Twice the power is 3 dB more, and twice the amplitude is 6 dB more. 10 dB more sounds about twice as loud.
- 0 dB means "as strong as the reference".
- One stop is twice the light.
- On a chart with a log axis, a straight line means growth by the same percentage.

## Sources

- Wikipedia on [logarithms](https://en.wikipedia.org/wiki/Logarithm) for what "log" means where, on [decibels](https://en.wikipedia.org/wiki/Decibel) for the formulas and the smallest difference people notice, and on the [sone](https://en.wikipedia.org/wiki/Sone) for loudness.
- The manuals of [Python](https://docs.python.org/3/library/math.html), [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/log) and [Excel](https://support.microsoft.com/en-us/office/log-function-4e82f196-1ca9-4747-8fb0-6c4a3abb3280) for their logs.
- The camera maker ARRI on [its log curve](https://www.arri.com/en/learn-help/learn-help-camera-system/image-science/log-c).
- The American [institute for hearing](https://www.nidcd.nih.gov/health/noise-induced-hearing-loss) (NIDCD) for the levels of conversations and concerts, which it gives in dBA.
- The U.S. Geological Survey on [earthquakes](https://www.usgs.gov/programs/earthquake-hazards/earthquake-magnitude-energy-release-and-shaking-intensity) and [pH](https://www.usgs.gov/special-topics/water-science-school/science/ph-and-water), and Wikipedia on the [magnitude of stars](https://en.wikipedia.org/wiki/Magnitude_%28astronomy%29).
