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
      expect(box.getFrame().y).toBe(140);
    });
    await waitFor(() => {
      expectNear(bottomOf(box), bottomOf(scene.screen));
    });
    await fall.restore();
    expect(box.getFrameInWindow().y).toBe(140);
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
      expect(box.getFrame().y).toBe(140);
    });
    await waitUntilLanded(scene, box);
    await fall.restore();
  }, 10_000);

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
});

describe("Fall.setBounciness", () => {
  // Every fall starts at 0.25, which bounces a box dropped from the top of the screen up a few tens of points.
  it("makes views bounce higher", async () => {
    const scene = await renderBoxes(1);
    const box = firstBox(scene);
    const fall = Gravity.drop([box]);

    fall.setBounciness(0.9);

    expect(await reboundOf(box, 1500)).toBeGreaterThan(2 * BOX_SIZE);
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
