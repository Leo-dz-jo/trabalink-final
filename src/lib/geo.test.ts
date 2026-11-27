import { describe, expect, test } from "bun:test";
import { isShortMapsLink, isValidCoordinates, parseCoordinates } from "./geo";

describe("parseCoordinates", () => {
  test("plain pair", () => {
    expect(parseCoordinates("14.5995, 120.9842")).toEqual({ latitude: 14.5995, longitude: 120.9842 });
  });
  test("google @ url", () => {
    expect(
      parseCoordinates("https://www.google.com/maps/place/Manila/@14.5995,120.9842,12z/data=x"),
    ).toEqual({ latitude: 14.5995, longitude: 120.9842 });
  });
  test("place data url", () => {
    expect(parseCoordinates("https://www.google.com/maps/place/X/data=!3d14.55!4d121.02")).toEqual({
      latitude: 14.55,
      longitude: 121.02,
    });
  });
  test("q param", () => {
    expect(parseCoordinates("https://maps.google.com/?q=10.3157,123.8854")).toEqual({
      latitude: 10.3157,
      longitude: 123.8854,
    });
  });
  test("rejects out of range and short links", () => {
    expect(parseCoordinates("200, 300")).toBeUndefined();
    expect(parseCoordinates("https://maps.app.goo.gl/abc")).toBeUndefined();
    expect(isShortMapsLink("https://maps.app.goo.gl/abc")).toBe(true);
  });
  test("validator", () => {
    expect(isValidCoordinates(91, 0)).toBe(false);
    expect(isValidCoordinates(14, 120)).toBe(true);
  });
});
