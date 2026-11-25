import { describe, expect, it } from "vitest";
import { thumbsVtt } from "../src/lib/thumbnails.js";

describe("thumbsVtt", () => {
  it("walks the 10×10 grid and moves to the next sprite after 100 frames", () => {
    const vtt = thumbsVtt(1005, ["a.jpg", "b.jpg"]);
    const cues = vtt.trim().split("\n\n").slice(1);
    expect(cues).toHaveLength(101);
    expect(cues[0]).toBe("00:00:00.000 --> 00:00:10.000\na.jpg#xywh=0,0,160,90");
    expect(cues[11]).toBe("00:01:50.000 --> 00:02:00.000\na.jpg#xywh=160,90,160,90");
    expect(cues[99]).toBe("00:16:30.000 --> 00:16:40.000\na.jpg#xywh=1440,810,160,90");
    // The last cue ends with the film, not on the 10s grid.
    expect(cues[100]).toBe("00:16:40.000 --> 00:16:45.000\nb.jpg#xywh=0,0,160,90");
  });

  it("never points past the sprites it was given", () => {
    expect(thumbsVtt(7200, ["a.jpg"]).split("\n\n").slice(1).filter(Boolean)).toHaveLength(100);
  });
});
