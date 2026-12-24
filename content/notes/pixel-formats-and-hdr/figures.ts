// The interactive figures of the note on pixel formats and HDR. Each lives in its own file in
// figures/; pictures and the rendered scene are only made once a figure that uses them is near.

import { Background, byId, whenNear } from "../../lib/dom";
import { loadPicture } from "../../lib/picture";
import { setUpBandingFigure } from "./figures/banding-figure";
import { setUpChromaFigure } from "./figures/chroma-figure";
import { setUpGainFigure } from "./figures/gain-figure";
import { setUpLabelFigure } from "./figures/label-figure";
import { setUpLayoutFigure } from "./figures/layout-figure";
import { render, type Scene } from "./figures/scene";
import { setUpToneFigure } from "./figures/tone-figure";
import { setUpTransferFigure } from "./figures/transfer-figure";

function whenPictureNear(
  figure: string,
  file: string,
  setUp: (picture: ImageData) => void,
): void {
  whenNear(byId(figure, HTMLElement), () => {
    loadPicture(file, import.meta.url).then(setUp, (error: unknown) => {
      console.error(error);
    });
  });
}

const scene: Scene = {
  width: 384,
  height: 224,
  light: new Float32Array(3 * 384 * 224),
};
let isStarted = false;

function* renderScene(): Generator<undefined, void> {
  yield* render(scene);
  setUpToneFigure(scene);
  yield;
  setUpGainFigure(scene);
}

for (const figure of ["tone-figure", "gain-figure"]) {
  whenNear(byId(figure, HTMLElement), () => {
    if (isStarted) return;
    isStarted = true;
    new Background().start(renderScene());
  });
}

whenNear(byId("banding-figure", HTMLElement), setUpBandingFigure);
whenPictureNear("chroma-figure", "assets/flowers.webp", setUpChromaFigure);
whenPictureNear("label-figure", "assets/valley.webp", setUpLabelFigure);
setUpLayoutFigure();
setUpTransferFigure();
