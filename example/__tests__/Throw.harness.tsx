import type React from "react";
import {
  afterEach,
  describe,
  expect,
  fn,
  it,
  render,
  waitFor,
} from "nitro-ui-harness";
import {
  createGroup,
  Gravity,
  type Group,
  type Json,
  type PhoneGroup,
} from "nitro-ui-gravity";
import { View, type ViewRef } from "nitro-ui-renderer";

/** How long groups in this app take to find each other and link, at most, in milliseconds. */
const LINK_TIMEOUT = 8000;

/** How long a test that links groups may take, in milliseconds. */
const LINKING_TEST_TIMEOUT = 20_000;

/** This run's own start of a group's name, so the tests link only to each other, never to a phone nearby. */
const RUN = `t${Date.now().toString(36)}`;

let names = 0;

/** A group name no other test and no phone nearby uses. */
const uniqueName = () => {
  names += 1;
  return `${RUN}-${String(names)}`;
};

/** The groups a test opened, closed after it, even if it failed. */
let opened: Group[] = [];

/** The group layers a test created, left after it, even if it failed. */
let created: PhoneGroup<Scores>[] = [];

afterEach(() => {
  for (const group of opened) {
    group.close();
  }
  for (const group of created) {
    group.leave();
  }
  opened = [];
  created = [];
});

const join = (name: string) => {
  const group = Gravity.join(name);
  opened.push(group);
  return group;
};

const idsOf = (group: Group) =>
  group
    .getPhones()
    .map((phone) => phone.id)
    .toSorted();

/** Waits until every group in `groups` is linked to every other one, and to nothing else. */
const waitUntilLinked = (groups: Group[]) =>
  waitFor(
    () => {
      for (const group of groups) {
        const others = groups
          .filter((other) => other !== group)
          .map((other) => other.getId())
          .toSorted();
        expect(idsOf(group)).toEqual(others);
      }
    },
    { timeout: LINK_TIMEOUT }
  );

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    setTimeout(() => {
      resolve();
    }, milliseconds);
  });

type Scores = { score: number; label: string };

const parseNumber = (data: Json) =>
  typeof data === "number" ? data : undefined;

const parseString = (data: Json) =>
  typeof data === "string" ? data : undefined;

const SCORES = {
  score: { initial: 0, parse: parseNumber },
  label: { initial: "", parse: parseString },
};

const createScores = (name: string) => {
  const group = createGroup<Scores>(name, SCORES);
  created.push(group);
  return group;
};

/** Waits until each group layer in `groups` is linked to as many phones as there are others. */
const waitUntilJoined = (groups: PhoneGroup<Scores>[]) =>
  waitFor(
    () => {
      for (const group of groups) {
        expect(group.phones.get()).toHaveLength(groups.length - 1);
      }
    },
    { timeout: LINK_TIMEOUT }
  );

const BOX_SIZE = 80;

/** Where a box laid out off the screen goes, in points from the left: further left than any screen is wide. */
const AWAY = -600;

type Spot = { left: number; top: number };

type BoxScreenProps = {
  spots: Spot[];
  onScreen: (view: ViewRef) => void;
  onBox: (index: number, view: ViewRef) => void;
};

// The React Compiler runs on tests too, so what the refs write to comes in as props rather than from the closure.
const BoxScreen: React.FunctionComponent<BoxScreenProps> = ({
  spots,
  onScreen,
  onBox,
}) => (
  <View
    ref={(view) => {
      if (view !== null) {
        onScreen(view);
      }
    }}
    layout={{ flex: 1 }}
  >
    {spots.map((spot, index) => (
      <View
        key={index}
        ref={(view) => {
          if (view !== null) {
            onBox(index, view);
          }
        }}
        layout={{
          position: "absolute",
          left: spot.left,
          top: spot.top,
          width: BOX_SIZE,
          height: BOX_SIZE,
        }}
        style={{ background: "tomato" }}
      />
    ))}
  </View>
);

type BoxScene = { screen: ViewRef; boxes: ViewRef[] };

// A screen with a box at each of `spots`.
const renderBoxes = async (spots: Spot[]): Promise<BoxScene> => {
  const boxes: ViewRef[] = [];
  let screen: ViewRef | undefined;

  await render(
    <BoxScreen
      spots={spots}
      onScreen={(view) => {
        screen = view;
      }}
      onBox={(index, view) => {
        boxes[index] = view;
      }}
    />
  );
  if (screen === undefined || boxes.length !== spots.length) {
    throw new Error("The boxes didn't render.");
  }
  return { screen, boxes };
};

const only = (boxes: ViewRef[], index: number) => {
  const box = boxes[index];
  if (box === undefined) {
    throw new Error(`There's no box ${String(index)}.`);
  }
  return box;
};

/** Settled boxes lie flat, but a fraction of a point either way is rounding to the screen's pixels. */
const expectNearFloor = (bottom: number, floor: number) => {
  expect(Math.abs(bottom - floor)).toBeLessThan(1);
};

const bottomOf = (view: ViewRef) => {
  const frame = view.getFrameInWindow();
  return frame.y + frame.height;
};

describe("Gravity.join", () => {
  it(
    "links groups of the same name",
    async () => {
      const name = uniqueName();

      await waitUntilLinked([join(name), join(name)]);
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "links any number of groups of the same name, each to every other",
    async () => {
      const name = uniqueName();

      await waitUntilLinked([join(name), join(name), join(name)]);
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "keeps groups of different names apart",
    async () => {
      const name = uniqueName();
      const first = join(name);
      const second = join(name);
      const other = join(`${name}x`);

      await waitUntilLinked([first, second]);
      await pause(1000);

      expect(idsOf(other)).toEqual([]);
      expect(idsOf(first)).toEqual([second.getId()]);
    },
    LINKING_TEST_TIMEOUT
  );

  it("refuses a name that isn't 1 to 20 letters, digits and dashes", () => {
    for (const name of ["", "two words", "x".repeat(21), "under_score"]) {
      expect(() => Gravity.join(name)).toThrow(/1 to 20 letters/);
    }
  });
});

describe("Group.addOnChangeListener", () => {
  it(
    "tells its listener when a phone links and when it leaves",
    async () => {
      const name = uniqueName();
      const first = join(name);
      const changes: string[][] = [];
      const subscription = first.addOnChangeListener((phones) => {
        changes.push(phones.map((phone) => phone.id));
      });
      const second = join(name);

      await waitFor(
        () => {
          expect(changes).toContainEqual([second.getId()]);
        },
        { timeout: LINK_TIMEOUT }
      );
      second.close();
      await waitFor(
        () => {
          expect(changes.at(-1)).toEqual([]);
        },
        { timeout: LINK_TIMEOUT }
      );
      expect(idsOf(first)).toEqual([]);
      subscription.remove();
    },
    LINKING_TEST_TIMEOUT
  );
});

describe("Group.send", () => {
  it(
    "sends a message to every other phone linked, and says which sent it",
    async () => {
      const name = uniqueName();
      const groups = [join(name), join(name), join(name)];
      const [sender, ...receivers] = groups;
      if (sender === undefined) {
        throw new Error("There's no sender.");
      }
      const received = receivers.map((receiver) => {
        const listener = fn();
        receiver.addOnMessageListener(listener);
        return listener;
      });
      await waitUntilLinked(groups);

      sender.send("hello, phones");

      await waitFor(() => {
        for (const listener of received) {
          expect(listener).toHaveBeenCalledWith(
            "hello, phones",
            sender.getId()
          );
        }
      });
    },
    LINKING_TEST_TIMEOUT
  );

  it("refuses a message over 1000 bytes in UTF-8", () => {
    const group = join(uniqueName());

    expect(() => {
      group.send("x".repeat(1000));
    }).not.toThrow();
    // 501 characters, but each takes two bytes.
    expect(() => {
      group.send("é".repeat(501));
    }).toThrow(/1000 bytes/);
  });
});

describe("Group.addOnMessageListener", () => {
  it(
    "stops calling a listener once it's removed",
    async () => {
      const name = uniqueName();
      const sender = join(name);
      const receiver = join(name);
      const kept = fn();
      const removed = fn();
      receiver.addOnMessageListener(kept);
      receiver.addOnMessageListener(removed).remove();
      await waitUntilLinked([sender, receiver]);

      sender.send("still there?");

      await waitFor(() => {
        expect(kept).toHaveBeenCalledWith("still there?", sender.getId());
      });
      expect(removed).not.toHaveBeenCalled();
    },
    LINKING_TEST_TIMEOUT
  );
});

describe("createGroup", () => {
  it(
    "shares a value set on one phone with the others",
    async () => {
      const name = uniqueName();
      const setter = createScores(name);
      const reader = createScores(name);
      const changed = fn();
      reader.value("score").subscribe(changed);
      setter.join();
      reader.join();
      await waitUntilJoined([setter, reader]);

      setter.value("score").set(3);

      await waitFor(() => {
        expect(reader.value("score").get()).toBe(3);
      });
      expect(changed).toHaveBeenCalled();
      expect(setter.value("score").get()).toBe(3);
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "brings a phone that links later up to date",
    async () => {
      const name = uniqueName();
      const early = createScores(name);
      early.value("label").set("set before anyone joined");
      early.join();
      const late = createScores(name);

      late.join();

      await waitFor(
        () => {
          expect(late.value("label").get()).toBe("set before anyone joined");
        },
        { timeout: LINK_TIMEOUT }
      );
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "settles a value set on two phones before they linked the same way on both",
    async () => {
      const name = uniqueName();
      const first = createScores(name);
      const second = createScores(name);
      first.value("score").set(1);
      second.value("score").set(2);

      first.join();
      second.join();

      // Each was set once, so neither is newer, and the phone with the larger id wins on both.
      const winner = first.id.get() > second.id.get() ? 1 : 2;
      await waitFor(
        () => {
          expect(first.value("score").get()).toBe(winner);
          expect(second.value("score").get()).toBe(winner);
        },
        { timeout: LINK_TIMEOUT }
      );
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "ignores a value from another phone that isn't the value's type",
    async () => {
      const name = uniqueName();
      const sender = createScores(name);
      const receiver = createScores(name);
      sender.join();
      receiver.join();
      await waitUntilJoined([sender, receiver]);

      // Stamped far ahead, so it would win over anything set after it, if it were taken.
      sender.native
        .get()
        ?.send(JSON.stringify(["VALUE", "score", "three", 100, "zzz"]));
      sender.value("score").set(4);

      await waitFor(() => {
        expect(receiver.value("score").get()).toBe(4);
      });
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "publishes on a channel to the other phones, and says which sent it",
    async () => {
      const name = uniqueName();
      const sender = createScores(name);
      const receiver = createScores(name);
      const onChannel = fn();
      const onOther = fn();
      receiver.subscribe("cheers", onChannel);
      receiver.subscribe("boos", onOther);
      sender.join();
      receiver.join();
      await waitUntilJoined([sender, receiver]);

      sender.publish("cheers", { loud: true });

      await waitFor(() => {
        expect(onChannel).toHaveBeenCalledWith({ loud: true }, sender.id.get());
      });
      expect(onOther).not.toHaveBeenCalled();
    },
    LINKING_TEST_TIMEOUT
  );

  it(
    "leaves the group, and keeps its values",
    async () => {
      const name = uniqueName();
      const leaving = createScores(name);
      const staying = createScores(name);
      leaving.join();
      staying.join();
      await waitUntilJoined([leaving, staying]);
      leaving.value("score").set(7);

      leaving.leave();

      await waitFor(
        () => {
          expect(staying.phones.get()).toEqual([]);
        },
        { timeout: LINK_TIMEOUT }
      );
      expect(leaving.id.get()).toBe("");
      expect(leaving.native.get()).toBeNull();
      expect(leaving.phones.get()).toEqual([]);
      expect(leaving.value("score").get()).toBe(7);
    },
    LINKING_TEST_TIMEOUT
  );
});

describe("Fall.openEdge", () => {
  it("refuses an edge that's open already", async () => {
    const scene = await renderBoxes([{ left: 40, top: 40 }]);
    const fall = Gravity.drop(scene.boxes);
    const group = join(uniqueName());
    fall.openEdge("LEFT", group, "another", 1);

    expect(() => {
      fall.openEdge("LEFT", group, "another", 1);
    }).toThrow(/opens once/);
    await fall.restore();
  });

  it("refuses a gap that's negative or not finite", async () => {
    const scene = await renderBoxes([{ left: 40, top: 40 }]);
    const fall = Gravity.drop(scene.boxes);
    const group = join(uniqueName());

    for (const gap of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => {
        fall.openEdge("LEFT", group, "another", gap);
      }).toThrow(/0 or more/);
    }
    await fall.restore();
  });

  it("refuses this phone as the one across the edge", async () => {
    const scene = await renderBoxes([{ left: 40, top: 40 }]);
    const fall = Gravity.drop(scene.boxes);
    const group = join(uniqueName());

    expect(() => {
      fall.openEdge("LEFT", group, group.getId(), 1);
    }).toThrow(/another phone/);
    await fall.restore();
  });

  it("refuses a second group", async () => {
    const scene = await renderBoxes([{ left: 40, top: 40 }]);
    const fall = Gravity.drop(scene.boxes);
    fall.openEdge("LEFT", join(uniqueName()), "another", 1);

    expect(() => {
      fall.openEdge("RIGHT", join(uniqueName()), "another", 1);
    }).toThrow(/one group/);
    await fall.restore();
  });

  it("refuses to open while the fall is being restored", async () => {
    const scene = await renderBoxes([{ left: 40, top: 40 }]);
    const fall = Gravity.drop(scene.boxes);
    const restoring = fall.restore();

    expect(() => {
      fall.openEdge("LEFT", join(uniqueName()), "another", 1);
    }).toThrow(/being restored/);
    await restoring;
  });

  it("keeps a view laid out off the screen waiting for another phone", async () => {
    const scene = await renderBoxes([
      { left: 40, top: 40 },
      { left: AWAY, top: 40 },
    ]);
    const away = only(scene.boxes, 1);
    const before = away.getFrameInWindow();
    const fall = Gravity.drop(scene.boxes);

    fall.openEdge("LEFT", join(uniqueName()), "another", 1);
    await pause(800);

    expect(away.getFrameInWindow()).toEqual(before);
    await fall.restore();
  });

  it("throws a view back in through the edge it went out of while no phone across it is linked", async () => {
    const scene = await renderBoxes([{ left: 100, top: 40 }]);
    const box = only(scene.boxes, 0);
    const floor = bottomOf(scene.screen);
    const fall = Gravity.drop(scene.boxes);
    fall.openEdge("BOTTOM", join(uniqueName()), "nobody", 1);

    await waitFor(
      () => {
        expect(bottomOf(box)).toBeGreaterThan(floor);
      },
      { timeout: 3000, interval: 5 }
    );
    // Thrown back up as fast as it fell out, it rises well onto the screen again.
    await waitFor(
      () => {
        expect(bottomOf(box)).toBeLessThan(floor - 200);
      },
      { timeout: 3000, interval: 5 }
    );
    await fall.restore();
  });

  it(
    "throws a view out of one fall into another's, which catches it through the edge facing the first",
    async () => {
      // Two phones in one app: the upper one's floor opens onto the lower one's top. The upper fall holds the first
      // box; the lower fall's boxes wait off the screen until one is thrown to it.
      const scene = await renderBoxes([
        { left: 100, top: 40 },
        { left: AWAY, top: 40 },
        { left: AWAY, top: 200 },
        { left: AWAY, top: 360 },
      ]);
      const name = uniqueName();
      const upper = join(name);
      const lower = join(name);
      await waitUntilLinked([upper, lower]);
      const thrown = only(scene.boxes, 0);
      const caught = only(scene.boxes, 2);
      const floor = bottomOf(scene.screen);
      const upperFall = Gravity.drop(scene.boxes.slice(0, 2));
      const lowerFall = Gravity.drop(scene.boxes.slice(2));
      upperFall.openEdge("BOTTOM", upper, lower.getId(), 1);
      lowerFall.openEdge("TOP", lower, upper.getId(), 1);

      // It comes in through the lower phone's top, where it went out through the upper one's floor, along the edge.
      // The thrown box stays drawn where it was last on its own screen.
      const entered = await waitFor(
        () => {
          const frame = caught.getFrameInWindow();
          expect(frame.x).toBeGreaterThan(0);
          return frame;
        },
        { timeout: 5000, interval: 5 }
      );
      expect(entered.y).toBeLessThan(floor / 2);
      expect(Math.abs(entered.x - thrown.getFrameInWindow().x)).toBeLessThan(2);
      // Then it falls onto the lower phone's floor, which is closed.
      await waitFor(
        () => {
          expectNearFloor(bottomOf(caught), floor);
        },
        { timeout: 5000 }
      );
      await Promise.all([upperFall.restore(), lowerFall.restore()]);
    },
    LINKING_TEST_TIMEOUT
  );
});
