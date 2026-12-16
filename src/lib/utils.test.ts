import { expect, test } from "vitest";
import { cn } from "./utils";

test("cn merges conflicting Tailwind classes and skips disabled classes", () => {
  expect(cn("px-2", { hidden: false }, "px-4")).toBe("px-4");
});
