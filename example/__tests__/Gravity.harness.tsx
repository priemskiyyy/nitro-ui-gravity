import type React from "react";
import { useState } from "react";
import { describe, expect, it, render, waitFor } from "nitro-ui-harness";
import { Gravity } from "nitro-ui-gravity";
import { View, type ViewRef } from "nitro-ui-renderer";

type Scene = { screen: ViewRef; boxes: ViewRef[]; movePile: () => void };

const BOX_SIZE = 80;

// A screen of boxes in a row near the top. `movePile` changes the layout so every box's place moves down.
const renderBoxes = async (count: number): Promise<Scene> => {
  const boxes: ViewRef[] = [];
  let screen: ViewRef | undefined;
  let movePile: (() => void) | undefined;

  const Boxes: React.FunctionComponent = () => {
    const [top, setTop] = useState(40);
    movePile = () => {
      setTop(140);
    };

    return (
      <View
        ref={(view) => {
          if (view !== null) {
            screen = view;
          }
        }}
        layout={{
          flex: 1,
          flexDirection: "row",
          gap: 20,
          paddingTop: top,
          paddingHorizontal: 20,
        }}
      >
        {Array.from({ length: count }, (_, index) => (
          <View
            key={index}
            ref={(view) => {
              if (view !== null) {
                boxes[index] = view;
              }
            }}
            layout={{ width: BOX_SIZE, height: BOX_SIZE }}
            style={{ background: "tomato" }}
          />
        ))}
      </View>
    );
  };

  await render(<Boxes />);
  if (screen === undefined || movePile === undefined) {
    throw new Error("The scene didn't render.");
  }
  return { screen, boxes, movePile };
};

type Shape = {
  left: number;
  top: number;
  width: number;
  height: number;
  cornerRadius?: number;
};

type ShapeScene = { screen: ViewRef; views: ViewRef[] };

type ShapeScreenProps = {
  shapes: Shape[];
  onScreen: (view: ViewRef) => void;
  onView: (index: number, view: ViewRef) => void;
};

// The React Compiler runs on tests too, so what the refs write to comes in as props rather than from the closure.
const ShapeScreen: React.FunctionComponent<ShapeScreenProps> = ({
  shapes,
  onScreen,
  onView,
}) => (
  <View
    ref={(view) => {
      if (view !== null) {
        onScreen(view);
      }
    }}
    layout={{ flex: 1 }}
  >
    {shapes.map((shape, index) => (
      <View
        key={index}
        ref={(view) => {
          if (view !== null) {
            onView(index, view);
          }
        }}
        layout={{
          position: "absolute",
          left: shape.left,
          top: shape.top,
          width: shape.width,
          height: shape.height,
        }}
        style={{ background: "tomato", cornerRadius: shape.cornerRadius ?? 0 }}
      />
    ))}
  </View>
);

// A screen with a view for each of `shapes`, placed where it says.
const renderShapes = async (shapes: Shape[]): Promise<ShapeScene> => {
  const views: ViewRef[] = [];
  let screen: ViewRef | undefined;

  await render(
    <ShapeScreen
      shapes={shapes}
      onScreen={(view) => {
        screen = view;
      }}
      onView={(index, view) => {
        views[index] = view;
      }}
    />
  );
  if (screen === undefined || views.length !== shapes.length) {
    throw new Error("The shapes didn't render.");
  }
  return { screen, views };
};

type MarkedBox = { box: ViewRef; marker: ViewRef };

type MarkedBoxScreenProps = {
  onBox: (view: ViewRef) => void;
  onMarker: (view: ViewRef) => void;
};

/** Where the marked box sits, in points from the top left of the screen, with room around it to swing. */
const MARKED_BOX_LEFT = 150;
const MARKED_BOX_TOP = 200;
const MARKER_SIZE = 4;

// A box with a dot in its top right corner, which turns with the box.
const MarkedBoxScreen: React.FunctionComponent<MarkedBoxScreenProps> = ({
  onBox,
  onMarker,
}) => (
  <View layout={{ flex: 1 }}>
    <View
      ref={(view) => {
        if (view !== null) {
          onBox(view);
        }
      }}
      layout={{
        position: "absolute",
        left: MARKED_BOX_LEFT,
        top: MARKED_BOX_TOP,
        width: BOX_SIZE,
        height: BOX_SIZE,
      }}
      style={{ background: "tomato" }}
    >
      <View
        ref={(view) => {
          if (view !== null) {
            onMarker(view);
          }
        }}
        layout={{
          position: "absolute",
          top: 0,
          right: 0,
          width: MARKER_SIZE,
          height: MARKER_SIZE,
        }}
        style={{ background: "black" }}
      />
    </View>
  </View>
);

const renderMarkedBox = async (): Promise<MarkedBox> => {
  let box: ViewRef | undefined;
  let marker: ViewRef | undefined;

  await render(
    <MarkedBoxScreen
      onBox={(view) => {
        box = view;
      }}
      onMarker={(view) => {
        marker = view;
      }}
    />
  );
  if (box === undefined || marker === undefined) {
    throw new Error("The marked box didn't render.");
  }
  return { box, marker };
};

const only = <Item,>(items: Item[], index: number): Item => {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`There's nothing at ${String(index)}.`);
  }
  return item;
};

const bottomOf = (view: ViewRef): number => {
  const frame = view.getFrameInWindow();
  return frame.y + frame.height;
};

const centreOf = (view: ViewRef): { x: number; y: number } => {
  const frame = view.getFrameInWindow();
  return { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
};

const firstBox = (scene: Scene): ViewRef => {
  const [box] = scene.boxes;
  if (box === undefined) {
    throw new Error("The scene has no boxes.");
  }
  return box;
};

// Settled boxes lie flat, so their frames are exact, but a fraction of a point either way is rounding.
// Near rather than equal: Android lays views out on whole pixels, so at 2.8125 pixels a point, 140 points is laid out
// at 140.09.
const expectNear = (actual: number, expected: number) => {
  expect(Math.abs(actual - expected)).toBeLessThan(1);
};

const waitUntilLanded = (scene: Scene, box: ViewRef) =>
  waitFor(
    () => {
      expectNear(bottomOf(box), bottomOf(scene.screen));
    },
    { timeout: 3000 }
  );

// Rapier puts a body to sleep once it has been still for two seconds. A box that has just landed bounces for a few
// moments first.
const SLEEP_DELAY = 3000;

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(() => {
      resolve();
    }, milliseconds);
  });

/** The bottom of `view` every few milliseconds, for `milliseconds`: fast enough to see a bounce's lowest point. */
const sampleBottoms = async (
  view: ViewRef,
  milliseconds: number
): Promise<number[]> => {
  const samples: number[] = [];
  const end = Date.now() + milliseconds;
  while (Date.now() < end) {
    samples.push(bottomOf(view));
    await pause(5);
  }
  return samples;
};

/** How far `view` bounces back up from its lowest point, in points, watched for `milliseconds`. */
const reboundOf = async (
  view: ViewRef,
  milliseconds: number
): Promise<number> => {
  const samples = await sampleBottoms(view, milliseconds);
  const lowest = Math.max(...samples);
  const highestAfter = Math.min(...samples.slice(samples.indexOf(lowest)));
  return lowest - highestAfter;
};

describe("Gravity.drop", () => {
  it("drops a view to the bottom of the screen", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    await waitUntilLanded(scene, box);
    await fall.restore();
  });

  it("puts views back where layout has them when the fall is restored", async () => {
    const scene = await renderBoxes(3);
    const before = scene.boxes.map((box) => box.getFrameInWindow());
    const start = firstBox(scene).getFrameInWindow().y;
    const fall = Gravity.drop(scene.boxes);
    await waitFor(() => {
      expect(firstBox(scene).getFrameInWindow().y).toBeGreaterThan(
        start + BOX_SIZE
      );
    });

    await fall.restore();

    expect(scene.boxes.map((box) => box.getFrameInWindow())).toEqual(before);
  });

  it("resolves every restore of the same fall", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    await expect(
      Promise.all([fall.restore(), fall.restore()])
    ).resolves.toBeDefined();
    await expect(fall.restore()).resolves.toBeUndefined();
  });

  it("drops a view again once its fall is restored", async () => {
    const scene = await renderBoxes(1);
    await Gravity.drop(scene.boxes).restore();

    const fall = Gravity.drop(scene.boxes);

    await fall.restore();
  });

  it("keeps a falling view where physics put it when layout moves its place", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);

    scene.movePile();

    await waitFor(() => {
      expectNear(box.getFrame().y, 140);
    });
    await waitFor(() => {
      expectNear(bottomOf(box), bottomOf(scene.screen));
    });
    await fall.restore();
    expectNear(box.getFrameInWindow().y, 140);
  });

  // While a pile sleeps, nothing is drawn unless layout moves a view, so this takes a separate path.
  it("keeps a resting view where physics put it when layout moves its place", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);
    await pause(SLEEP_DELAY);

    scene.movePile();

    await waitFor(() => {
      expectNear(box.getFrame().y, 140);
    });
    await waitUntilLanded(scene, box);
    await fall.restore();
  }, 10_000);

  // Dropped a little off the top of another ball, a ball rolls off it to the floor, where a box would stay on top.
  it("gives a round view a round body", async () => {
    const scene = await renderShapes([
      { left: 100, top: 300, width: 60, height: 60, cornerRadius: 30 },
      { left: 110, top: 150, width: 60, height: 60, cornerRadius: 30 },
    ]);
    const ball = only(scene.views, 1);
    const fall = Gravity.drop(scene.views);
    // Without their spin, a box would stay on the other, as its middle is over it. Spinning, it can tip off too.
    fall.steady();

    // A turned view's frame is larger than the view, so its centre says where it rests.
    await waitFor(
      () => {
        expectNear(centreOf(ball).y, bottomOf(scene.screen) - 30);
      },
      { timeout: 5000 }
    );
    await fall.restore();
  });

  it("refuses to drop no views", () => {
    expect(() => Gravity.drop([])).toThrow(/at least one view/);
  });

  it("refuses to drop the same view twice at once", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);

    expect(() => Gravity.drop([box, box])).toThrow(/listed twice/);
  });

  it("refuses to drop a view that is falling already", async () => {
    const scene = await renderBoxes(2);
    const fall = Gravity.drop(scene.boxes);

    expect(() => Gravity.drop([firstBox(scene)])).toThrow(/falling already/);
    await fall.restore();
  });
});

describe("Gravity.addOnShakeListener", () => {
  it("can be removed more than once", () => {
    const subscription = Gravity.addOnShakeListener(() => undefined);

    subscription.remove();

    expect(() => {
      subscription.remove();
    }).not.toThrow();
  });
});

describe("Fall.add", () => {
  it("drops more views into a fall, and puts them back with the rest", async () => {
    const scene = await renderBoxes(2);
    const [first, second] = scene.boxes;
    if (first === undefined || second === undefined) {
      throw new Error("The scene has too few boxes.");
    }
    const before = second.getFrameInWindow();
    const fall = Gravity.drop([first]);
    await waitUntilLanded(scene, first);
    expect(second.getFrameInWindow()).toEqual(before);

    fall.add([second]);

    await waitUntilLanded(scene, second);
    await fall.restore();
    expect(second.getFrameInWindow()).toEqual(before);
  });

  it("refuses a view that is falling already", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    expect(() => {
      fall.add(scene.boxes);
    }).toThrow(/falling already/);
    await fall.restore();
  });

  it("refuses views once the fall is being restored", async () => {
    const scene = await renderBoxes(2);
    const [first, second] = scene.boxes;
    if (first === undefined || second === undefined) {
      throw new Error("The scene has too few boxes.");
    }
    const fall = Gravity.drop([first]);
    const restoring = fall.restore();

    expect(() => {
      fall.add([second]);
    }).toThrow(/being restored/);
    await restoring;
  });
});

describe("Fall.blast", () => {
  it("throws a view lying above it into the air", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);
    const frame = box.getFrameInWindow();

    fall.blast(frame.x + frame.width / 2, bottomOf(scene.screen));

    await waitFor(() => {
      expect(bottomOf(box)).toBeLessThan(bottomOf(scene.screen) - 2 * BOX_SIZE);
    });
    await fall.restore();
  });

  // A resting pile is drawn about 15 times a second, so when something wakes it, the next frame comes sooner than the
  // one it last drew for.
  it("wakes a resting pile", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);
    await pause(SLEEP_DELAY);
    const frame = box.getFrameInWindow();

    fall.blast(frame.x + frame.width / 2, bottomOf(scene.screen));

    await waitFor(() => {
      expect(bottomOf(box)).toBeLessThan(bottomOf(scene.screen) - 2 * BOX_SIZE);
    });
    await fall.restore();
  }, 10_000);

  it("refuses a point that isn't finite", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    expect(() => {
      fall.blast(Number.NaN, 0);
    }).toThrow(/finite point/);
    expect(() => {
      fall.blast(0, Number.POSITIVE_INFINITY);
    }).toThrow(/finite point/);
    await fall.restore();
  });
});

describe("Fall.setGravityScale", () => {
  // Every view starts with a little spin, so a floating one turns where it is.
  it("lets views float without gravity, and pulls them down again when it's back", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const start = centreOf(box);
    const fall = Gravity.drop([box]);

    fall.setGravityScale(0);
    await pause(500);
    expectNear(centreOf(box).x, start.x);
    expectNear(centreOf(box).y, start.y);
    fall.setGravityScale(1);

    await waitUntilLanded(scene, box);
    await fall.restore();
  });

  it("refuses a scale that is negative or not finite", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    expect(() => {
      fall.setGravityScale(-1);
    }).toThrow(/0 or more/);
    expect(() => {
      fall.setGravityScale(Number.NaN);
    }).toThrow(/0 or more/);
    await fall.restore();
  });

  // Rust keeps the scale as a 32-bit float, where 1e39 is past the largest and would arrive as infinity.
  it("refuses a scale too big for a 32-bit float", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    expect(() => {
      fall.setGravityScale(1e39);
    }).toThrow(/0 or more/);
    await fall.restore();
  });
});

describe("Fall.setBounciness", () => {
  // Every fall starts at 0.25, which bounces a box dropped from the top of the screen up a few tens of points.
  it("makes views bounce higher", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    // Without its spin, the box lands flat. Turning, it lands on a corner on some screens' heights, and turns most of the
    // bounce into spin: on a 923-point screen it rebounds half as high. It's watched long enough to see the bounce where
    // long frames slow the fall down, as on an emulator drawing in software.
    fall.steady();
    fall.setBounciness(0.9);

    expect(await reboundOf(box, 2500)).toBeGreaterThan(2 * BOX_SIZE);
    await fall.restore();
  });

  it("refuses bounciness outside 0 to 1", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    for (const bounciness of [-0.1, 1.1, Number.NaN]) {
      expect(() => {
        fall.setBounciness(bounciness);
      }).toThrow(/from 0 to 1/);
    }
    await fall.restore();
  });
});

describe("Fall.toss", () => {
  it("throws views up before they fall", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const start = box.getFrameInWindow().y;
    const fall = Gravity.drop([box]);

    fall.toss();

    await waitFor(() => {
      expect(box.getFrameInWindow().y).toBeLessThan(start - 10);
    });
    await fall.restore();
  });
});

describe("Fall.setTimeScale", () => {
  it("plays a fall in slow motion", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    // A box dropped from the top lands in under a second in real time, and has fallen about 60 points by then at a
    // quarter of the speed.
    fall.setTimeScale(0.25);
    await pause(1000);
    expect(bottomOf(box)).toBeLessThan(bottomOf(scene.screen) - 4 * BOX_SIZE);
    fall.setTimeScale(1);

    await waitUntilLanded(scene, box);
    await fall.restore();
  });

  it("refuses a scale that isn't more than 0 and at most 1", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    for (const scale of [0, -1, 1.5, Number.NaN]) {
      expect(() => {
        fall.setTimeScale(scale);
      }).toThrow(/more than 0 and at most 1/);
    }
    await fall.restore();
  });

  // Rust keeps the scale as a 32-bit float, where 1e-50 is below the smallest and would arrive as 0.
  it("refuses a scale too small for a 32-bit float", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    expect(() => {
      fall.setTimeScale(1e-50);
    }).toThrow(/more than 0 and at most 1/);
    await fall.restore();
  });
});

describe("Fall.setSoundVolume", () => {
  // The knocks themselves can't be heard from here, but the shared engine they play through must start and stop as
  // falls turn their sound on and off.
  it("turns sound on and off, for one fall after another", async () => {
    const scene = await renderBoxes(1);
    for (const volumes of [
      [0.5, 1, 0, 1],
      [1, 0],
    ]) {
      const fall = Gravity.drop(scene.boxes);
      for (const volume of volumes) {
        fall.setSoundVolume(volume);
      }
      await fall.restore();
    }
  });

  it("refuses a volume outside 0 to 1", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);

    for (const volume of [-0.1, 1.1, Number.NaN]) {
      expect(() => {
        fall.setSoundVolume(volume);
      }).toThrow(/from 0 to 1/);
    }
    await fall.restore();
  });
});

describe("Fall.getFrameRate", () => {
  it("reports the screen's rate while views move, a slow one once they rest, and 0 once restored", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    await pause(300);
    expect(fall.getFrameRate()).toBeGreaterThan(45);
    await waitUntilLanded(scene, box);
    await pause(SLEEP_DELAY);
    expect(fall.getFrameRate()).toBeLessThan(35);

    const restoring = fall.restore();
    expect(fall.getFrameRate()).toBe(0);
    await restoring;
  }, 10_000);
});

describe("Fall.pin", () => {
  it("hangs a view from a pin, straight down", async () => {
    const scene = await renderShapes([
      { left: 20, top: 100, width: 200, height: 40 },
    ]);
    const bar = only(scene.views, 0);
    const start = bar.getFrameInWindow();
    const fall = Gravity.drop([bar]);

    // 10 points from its left end, so it hangs with its centre 90 points below the pin.
    fall.pin(bar, 10, 20);

    await waitFor(
      () => {
        const centre = centreOf(bar);
        expect(Math.abs(centre.x - (start.x + 10))).toBeLessThan(2);
        expect(Math.abs(centre.y - (start.y + 20 + 90))).toBeLessThan(2);
      },
      { timeout: 5000 }
    );
    await fall.restore();
  });

  // The point is the view's own, so it's found wherever the view has fallen to.
  it("pins a view where it is now", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);
    const landed = centreOf(box);

    fall.pin(box, BOX_SIZE / 2, BOX_SIZE / 2);
    fall.blast(landed.x, bottomOf(scene.screen));
    await pause(1000);

    const centre = centreOf(box);
    expect(Math.abs(centre.x - landed.x)).toBeLessThan(2);
    expect(Math.abs(centre.y - landed.y)).toBeLessThan(2);
    await fall.restore();
  });

  // Hanging from its top left corner, a box turns an eighth of a turn clockwise, which takes its top right corner down
  // and to the right of the pin. Pinned there instead, it hangs below that corner, as the point turns with the view.
  it("pins a turned view at its own point", async () => {
    const { box } = await renderMarkedBox();
    const pin = box.getFrameInWindow();
    const reach = BOX_SIZE / Math.SQRT2;
    const fall = Gravity.drop([box]);
    fall.steady();
    fall.pin(box, 0, 0);
    await waitFor(
      () => {
        expectNear(centreOf(box).x, pin.x);
        expectNear(centreOf(box).y, pin.y + reach);
      },
      { timeout: 5000 }
    );

    fall.unpin(box);
    fall.pin(box, BOX_SIZE, 0);

    await waitFor(
      () => {
        expectNear(centreOf(box).x, pin.x + reach);
        expectNear(centreOf(box).y, pin.y + 2 * reach);
      },
      { timeout: 5000 }
    );
    await fall.restore();
  });

  // The body's turn is drawn, the same way: hanging from its top left corner, the box's top right corner, where the dot
  // is, is down and to the right of the pin. Drawn turning the other way, it would be up at the pin.
  it("draws a view turned the way its body turns", async () => {
    const { box, marker } = await renderMarkedBox();
    const pin = box.getFrameInWindow();
    const reach = BOX_SIZE / Math.SQRT2;
    const fall = Gravity.drop([box]);
    fall.steady();
    fall.pin(box, 0, 0);

    // The dot's middle is half a dot in from the corner, which the turn takes straight left.
    await waitFor(
      () => {
        expectNear(
          centreOf(marker).x,
          pin.x + reach - MARKER_SIZE / Math.SQRT2
        );
        expectNear(centreOf(marker).y, pin.y + reach);
      },
      { timeout: 5000 }
    );
    await fall.restore();
  });

  it("refuses a view that isn't falling here", async () => {
    const scene = await renderBoxes(2);
    const fall = Gravity.drop([firstBox(scene)]);
    const other = only(scene.boxes, 1);

    expect(() => {
      fall.pin(other, 0, 0);
    }).toThrow(/falling here/);
    await fall.restore();
  });

  it("refuses a point that isn't finite", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    expect(() => {
      fall.pin(box, Number.NaN, 0);
    }).toThrow(/finite point/);
    expect(() => {
      fall.pin(box, 0, Number.NEGATIVE_INFINITY);
    }).toThrow(/finite point/);
    await fall.restore();
  });
});

describe("Fall.unpin", () => {
  it("lets a pinned view fall", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    fall.pin(box, BOX_SIZE / 2, BOX_SIZE / 2);
    await pause(500);

    fall.unpin(box);

    await waitUntilLanded(scene, box);
    await fall.restore();
  });

  it("refuses a view that isn't falling here", async () => {
    const scene = await renderBoxes(2);
    const fall = Gravity.drop([firstBox(scene)]);
    const other = only(scene.boxes, 1);

    expect(() => {
      fall.unpin(other);
    }).toThrow(/falling here/);
    await fall.restore();
  });
});

describe("Fall.join", () => {
  // A bar pinned 10 points in from its left end, and a box joined to it 10 points in from the bar's right end, where
  // the two overlap.
  const renderChain = async () => {
    const scene = await renderShapes([
      { left: 20, top: 100, width: 200, height: 20 },
      { left: 200, top: 110, width: 40, height: 40 },
    ]);
    const [bar, box] = [only(scene.views, 0), only(scene.views, 1)];
    return { scene, bar, box, start: bar.getFrameInWindow() };
  };

  it("hangs a view below another it's joined to", async () => {
    const { bar, box, start } = await renderChain();
    const fall = Gravity.drop([bar, box]);

    fall.pin(bar, 10, 10);
    fall.join(box, bar, 10, 0);

    // The bar hangs from its pin, so the joint is 180 points below it, and the box's centre is 22 points straight
    // below the joint, as far as it was from the joint to begin with.
    await waitFor(
      () => {
        const centre = centreOf(box);
        expect(Math.abs(centre.x - (start.x + 10))).toBeLessThan(3);
        expect(
          Math.abs(centre.y - (start.y + 10 + 180 + Math.sqrt(500)))
        ).toBeLessThan(3);
      },
      { timeout: 10_000 }
    );
    await fall.restore();
  });

  it("lets go once either view is unpinned", async () => {
    const { scene, bar, box } = await renderChain();
    const fall = Gravity.drop([bar, box]);
    fall.pin(bar, 10, 10);
    fall.join(box, bar, 10, 0);
    await pause(500);

    fall.unpin(box);

    await waitFor(
      () => {
        expect(centreOf(box).y).toBeGreaterThan(bottomOf(scene.screen) - 40);
      },
      { timeout: 5000 }
    );
    await fall.restore();
  });

  it("refuses a view that isn't falling here", async () => {
    const { bar, box } = await renderChain();
    const fall = Gravity.drop([bar]);

    expect(() => {
      fall.join(box, bar, 0, 0);
    }).toThrow(/falling here/);
    expect(() => {
      fall.join(bar, box, 0, 0);
    }).toThrow(/falling here/);
    await fall.restore();
  });

  it("refuses to join a view to itself", async () => {
    const { bar } = await renderChain();
    const fall = Gravity.drop([bar]);

    expect(() => {
      fall.join(bar, bar, 0, 0);
    }).toThrow(/itself/);
    await fall.restore();
  });

  it("refuses a point that isn't finite", async () => {
    const { bar, box } = await renderChain();
    const fall = Gravity.drop([bar, box]);

    expect(() => {
      fall.join(box, bar, Number.NaN, 0);
    }).toThrow(/finite point/);
    expect(() => {
      fall.join(box, bar, 0, Number.POSITIVE_INFINITY);
    }).toThrow(/finite point/);
    await fall.restore();
  });
});

describe("Fall.setDensity", () => {
  // A seesaw pinned through its middle, with a box near the pivot on its right and another far out on its left. As
  // dense as each other, the far one would tip it.
  it("lets a dense view outweigh a light one further out", async () => {
    const scene = await renderShapes([
      { left: 50, top: 400, width: 300, height: 20 },
      { left: 230, top: 360, width: 40, height: 40 },
      { left: 70, top: 360, width: 40, height: 40 },
    ]);
    const seesaw = only(scene.views, 0);
    const near = only(scene.views, 1);
    const far = only(scene.views, 2);
    const fall = Gravity.drop([seesaw, near, far]);
    fall.pin(seesaw, 150, 10);
    const nearStart = centreOf(near).y;
    const farStart = centreOf(far).y;

    fall.setDensity(near, 10);
    await pause(1000);

    expect(centreOf(near).y - nearStart).toBeGreaterThan(
      centreOf(far).y - farStart
    );
    await fall.restore();
  });

  it("refuses a density that isn't finite and more than 0", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    for (const density of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => {
        fall.setDensity(box, density);
      }).toThrow(/density/);
    }
    await fall.restore();
  });

  it("refuses a view that isn't falling here", async () => {
    const scene = await renderBoxes(2);
    const fall = Gravity.drop([firstBox(scene)]);

    expect(() => {
      fall.setDensity(only(scene.boxes, 1), 2);
    }).toThrow(/falling here/);
    await fall.restore();
  });
});

describe("Fall.steady", () => {
  // A wide bar's frame in the window is the box around it, which grows taller as the bar turns.
  it("lets views fall without turning", async () => {
    const scene = await renderShapes([
      { left: 20, top: 100, width: 200, height: 20 },
    ]);
    const bar = only(scene.views, 0);
    const fall = Gravity.drop([bar]);

    fall.steady();
    await pause(300);

    expect(bar.getFrameInWindow().height).toBeLessThan(20.5);
    await fall.restore();
  });
});

describe("Fall.sling", () => {
  it("holds a view where it sat, while the rest fall", async () => {
    const scene = await renderBoxes(2);
    const [falling, slung] = [firstBox(scene), only(scene.boxes, 1)];
    const start = centreOf(slung);
    const fall = Gravity.drop([falling, slung]);

    fall.sling(slung);
    await waitUntilLanded(scene, falling);

    const centre = centreOf(slung);
    expect(Math.abs(centre.x - start.x)).toBeLessThan(1);
    expect(Math.abs(centre.y - start.y)).toBeLessThan(1);
    await fall.restore();
  });

  it("lets a view fall out once it's unpinned", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    fall.sling(box);

    fall.unpin(box);

    await waitUntilLanded(scene, box);
    await fall.restore();
  });

  it("refuses a view that isn't falling here", async () => {
    const scene = await renderBoxes(2);
    const fall = Gravity.drop([firstBox(scene)]);

    expect(() => {
      fall.sling(only(scene.boxes, 1));
    }).toThrow(/falling here/);
    await fall.restore();
  });

  // The band would stay drawn, since nothing moves the view or takes the band away once the views start home.
  it("refuses a view once the fall is being restored", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);
    const restoring = fall.restore();

    expect(() => {
      fall.sling(box);
    }).toThrow(/being restored/);
    await restoring;
  });
});

describe("Fall.rewind", () => {
  // Thrown along the floor after it lands, the box rewinds back along the floor to where it landed, and only then up
  // to where it started. Flying straight home, it would never touch the floor again, and played forwards, it would be
  // home before it landed.
  it("plays the fall backwards, through where the view landed", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const start = centreOf(box);
    const fall = Gravity.drop([box]);
    await waitUntilLanded(scene, box);
    const landed = centreOf(box);
    fall.blast(landed.x - BOX_SIZE, landed.y);
    await pause(1500);

    let isHome = false;
    const rewound = fall.rewind().then(() => {
      isHome = true;
    });
    const path: { x: number; y: number }[] = [];
    while (!isHome) {
      path.push(centreOf(box));
      await pause(5);
    }
    await rewound;

    const isNear = (
      point: { x: number; y: number },
      other: { x: number; y: number }
    ) => Math.abs(point.x - other.x) < 20 && Math.abs(point.y - other.y) < 20;
    const landing = path.findIndex((centre) => isNear(centre, landed));
    const home = path.findIndex((centre) => isNear(centre, start));
    expect(landing).toBeGreaterThanOrEqual(0);
    expect(home).toBeGreaterThan(landing);
  }, 10_000);

  it("puts views back where layout has them", async () => {
    const scene = await renderBoxes(3);
    const before = scene.boxes.map((box) => box.getFrameInWindow());
    const fall = Gravity.drop(scene.boxes);
    fall.toss();
    await pause(1000);

    await fall.rewind();

    expect(scene.boxes.map((box) => box.getFrameInWindow())).toEqual(before);
  });

  it("resolves every rewind and restore of the same fall", async () => {
    const scene = await renderBoxes(1);
    const fall = Gravity.drop(scene.boxes);
    await pause(300);

    await expect(
      Promise.all([fall.rewind(), fall.restore(), fall.rewind()])
    ).resolves.toBeDefined();
    await expect(fall.rewind()).resolves.toBeUndefined();
  });
});
