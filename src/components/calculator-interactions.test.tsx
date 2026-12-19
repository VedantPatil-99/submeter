// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  EXAMPLE_PRESETS,
  saveClonedWorkloadDraft,
} from "@/lib/calculator-state";
import { CalculatorEntryShell } from "./calculator-entry-shell";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 640, 320),
  );
  localStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function render(element: ReactNode) {
  return act(() => root.render(element));
}

function control<T extends HTMLElement>(selector: string) {
  const element = container.querySelector<T>(selector);
  if (!element) throw new Error(`Missing control: ${selector}`);
  return element;
}

function button(label: string) {
  const element = [...container.querySelectorAll("button")].find((item) =>
    item.textContent?.includes(label),
  );
  if (!element) throw new Error(`Missing button: ${label}`);
  return element;
}

function setText(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string,
) {
  const proto =
    element instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  const set = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (!set) throw new Error("Missing native value setter");
  return act(() => {
    set.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function submit(selector: string) {
  return act(async () => {
    control<HTMLFormElement>(selector).dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
}

test("keeps manual edits made while a description is being extracted", async () => {
  const extraction = Promise.withResolvers<Response>();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => extraction.promise),
  );
  await render(
    <CalculatorEntryShell
      initialDisclosure={{ tier: "paid", text: "Paid disclosure" }}
    />,
  );
  await act(() => button("Insert example").click());
  await submit("form:has(textarea)");
  await setText(control<HTMLInputElement>('input[name="requests-0"]'), "101");

  await act(async () => {
    extraction.resolve(Response.json({ lines: [{ requestsPerMonth: 500 }] }));
  });

  expect(control<HTMLInputElement>('input[name="requests-0"]').value).toBe(
    "101",
  );
  expect(button("Add extracted lines")).toBeDefined();
  expect(button("Replace draft")).toBeDefined();
});

test("blocks publication when another tab changes the draft", async () => {
  await render(<CalculatorEntryShell />);
  await act(() => button("Support + Triage Mix").click());
  expect(button("Save & Share Report").disabled).toBe(false);

  const otherDraft = EXAMPLE_PRESETS.find(({ id }) => id === "lean-incumbent");
  if (!otherDraft) throw new Error("Missing lean incumbent fixture");
  await act(() => {
    saveClonedWorkloadDraft(otherDraft.lines);
    window.dispatchEvent(
      new StorageEvent("storage", { key: "submeter:draft:v1" }),
    );
  });

  expect(container.textContent).toContain(
    "Workload inputs changed since this calculation",
  );
  expect(button("Save & Share Report").disabled).toBe(true);
  expect(button("Email link").disabled).toBe(true);
});

test("the manual calculator works when accessing local storage throws", async () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage blocked", "SecurityError");
  });

  await render(<CalculatorEntryShell />);
  await act(() => button("Lean Economy Classifier").click());
  expect(container.querySelector("#results-heading")?.textContent).toBe(
    "Your Submeter savings estimate",
  );
});

test("estimates missing tokens and keeps provenance on each field after an edit and reload", async () => {
  await render(<CalculatorEntryShell />);
  const task = control<HTMLSelectElement>('select[name="task-0"]');
  await act(() => {
    task.value = "chat";
    task.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const input = () =>
    control<HTMLInputElement>('input[name="avgInputTokens-0"]');
  const output = () =>
    control<HTMLInputElement>('input[name="avgOutputTokens-0"]');
  const fieldLabel = (field: HTMLInputElement) =>
    field.labels?.[0]?.parentElement?.textContent;
  await setText(input(), "1234");
  await act(() => button("Estimate tokens").click());

  expect(input().value).toBe("1234");
  expect(output().value).toBe("350");
  expect(fieldLabel(output())).toContain("Estimated");
  expect(fieldLabel(input())).not.toContain("Estimated");

  await setText(input(), "");
  await act(() => button("Estimate tokens").click());
  await setText(input(), "1400");
  await render(null);
  await render(<CalculatorEntryShell />);

  expect(input().value).toBe("1400");
  expect(fieldLabel(input())).not.toContain("Estimated");
  expect(fieldLabel(output())).toContain("Estimated");
});
