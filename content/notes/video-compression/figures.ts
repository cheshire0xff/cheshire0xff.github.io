// The interactive figures of the video compression note. Each lives in its own file in figures/;
// the pictures they work on are loaded once the first of them comes near the screen.

import { byId, whenNear } from "../../lib/dom";
import { loadPicture, lumaOf } from "../../lib/picture";
import { setUpBlockFigure } from "./figures/block-figure";
import { setUpDeblockFigure } from "./figures/deblock-figure";
import { setUpDriftFigure } from "./figures/drift-figure";
import { setUpEncoderFigure } from "./figures/encoder-figure";
import { setUpGopFigure } from "./figures/gop-figure";
import { setUpMotionFigure } from "./figures/motion-figure";
import { setUpPatternFigure } from "./figures/pattern-figure";

let frames: Promise<[ImageData, ImageData]> | undefined;

const loadFrames = (): Promise<[ImageData, ImageData]> =>
  (frames ??= Promise.all([
    loadPicture("assets/frame-1.webp", import.meta.url),
    loadPicture("assets/frame-2.webp", import.meta.url),
  ]));

function whenPicturesNear(
  figure: string,
  setUp: (first: ImageData, second: ImageData) => void,
): void {
  whenNear(byId(figure, HTMLElement), () => {
    loadFrames().then(
      ([first, second]) => {
        setUp(first, second);
      },
      (error: unknown) => {
        console.error(error);
      },
    );
  });
}

whenPicturesNear("motion-figure", (first, second) => {
  setUpMotionFigure(first, second, lumaOf(first), lumaOf(second));
});
whenPicturesNear("block-figure", (first) => {
  setUpBlockFigure(first, lumaOf(first));
});
whenPicturesNear("deblock-figure", (first) => {
  setUpDeblockFigure(first);
});
whenPicturesNear("encoder-figure", (first) => {
  setUpEncoderFigure(first, lumaOf(first));
});
setUpPatternFigure();
setUpDriftFigure();
setUpGopFigure();
