// The interactive figures of the post. Both show one scene, loaded once either of them is near.

import { byId, whenNear } from "../../lib/dom";
import { type Lamp, loadLamp } from "./figures/lamp";
import { setUpMonitorFigure } from "./figures/monitor-figure";
import { setUpRoomFigure } from "./figures/room-figure";

let lamp: Promise<Lamp> | undefined;

function whenLampNear(figure: string, setUp: (lamp: Lamp) => void): void {
  whenNear(byId(figure, HTMLElement), () => {
    lamp ??= loadLamp(import.meta.url);
    lamp.then(setUp, (error: unknown) => {
      console.error(error);
    });
  });
}

whenLampNear("room-figure", setUpRoomFigure);
whenLampNear("monitor-figure", setUpMonitorFigure);
