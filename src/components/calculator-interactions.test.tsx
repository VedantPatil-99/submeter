// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createBlankEditableLine,
  EXAMPLE_PRESETS,
  saveClonedWorkloadDraft,
} from "@/lib/calculator-state";
import { CalculatorEntryShell } from "./calculator-entry-shell";
import { CalculatorLineCard } from "./calculator-line-card";
import { CopyReportLink } from "./copy-report-link";

let container: HTMLDivElement;
let root: Root;
const TEST_REPORT = {
  id: "323de2c0-ad13-4b64-a42a-e8073687dc79",
  url: "https://submeter.dpdns.org/r/323de2c0-ad13-4b64-a42a-e8073687dc79",
  expiresAt: "2099-02-01T00:00:00Z",
};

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
  const taskLabel = [...container.querySelectorAll("label")].find((item) =>
    item.textContent?.includes("Task category"),
  );
  const taskTriggerId = taskLabel?.getAttribute("for");
  if (!taskTriggerId) throw new Error("Missing task trigger label");
  const taskTrigger = document.getElementById(taskTriggerId);
  if (!taskTrigger) throw new Error("Missing task combobox trigger");
  await act(async () => {
    taskTrigger.click();
  });
  const chatOption = [...document.querySelectorAll('[role="option"]')].find(
    (item) => item.textContent?.trim() === "Chat",
  );
  if (!(chatOption instanceof HTMLElement)) {
    throw new Error("Missing Chat option in task Select menu");
  }
  await act(async () => {
    chatOption.click();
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

test("a call request only uses a snapshot that the visitor chose to publish", async () => {
  const fetchApi = vi.fn<typeof fetch>(async (url) =>
    Response.json(url === "/api/reports" ? TEST_REPORT : { status: "saved" }),
  );
  vi.stubGlobal("fetch", fetchApi);
  await render(<CalculatorEntryShell />);
  await act(() => button("High-Spend Agentic Copilot").click());
  await setText(
    control<HTMLInputElement>('input[name="callEmail"]'),
    "buyer@example.com",
  );
  await submit('form:has(input[name="callEmail"])');

  expect(fetchApi).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Anyone with the link can see");
  expect(container.textContent).toContain("task categories");

  await act(async () => button("Save & Share Report").click());
  await submit('form:has(input[name="callEmail"])');

  expect(fetchApi.mock.calls.map(([url]) => url)).toEqual([
    "/api/reports",
    "/api/leads",
  ]);
  expect(fetchApi.mock.calls[1]?.[1]?.body).toContain(TEST_REPORT.id);
});

test("recalculating removes the previously published link from the report panel", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(TEST_REPORT)),
  );
  await render(<CalculatorEntryShell />);
  await act(() => button("Support + Triage Mix").click());
  await act(async () => button("Save & Share Report").click());
  const publishedLink = () =>
    container.querySelector(`a[href="${TEST_REPORT.url}"]`);
  expect(publishedLink()).not.toBeNull();

  await act(() => button("Lean Economy Classifier").click());

  expect(publishedLink()).toBeNull();
  expect(
    [...container.querySelectorAll("button")].some(
      (item) => item.textContent === "Copy report link",
    ),
  ).toBe(false);
});

test("retries email with the same key for the same report and a fresh key for a new report", async () => {
  const nextReport = {
    ...TEST_REPORT,
    id: "b17704a1-3429-4c7a-84e8-27c912a9feb0",
    url: "https://submeter.dpdns.org/r/b17704a1-3429-4c7a-84e8-27c912a9feb0",
  };
  let published = 0;
  const fetchApi = vi.fn<typeof fetch>(async (url) =>
    url === "/api/reports"
      ? Response.json(published++ === 0 ? TEST_REPORT : nextReport)
      : Response.json({ status: "email_pending" }, { status: 202 }),
  );
  vi.stubGlobal("fetch", fetchApi);
  await render(<CalculatorEntryShell />);
  await act(() => button("Support + Triage Mix").click());
  const selector = 'input[name="reportEmail"]';
  await setText(control<HTMLInputElement>(selector), "recipient@example.com");
  await submit(`form:has(${selector})`);
  await submit(`form:has(${selector})`);
  const pendingNotice = () =>
    container.querySelector(`form:has(${selector}) [role="status"]`);
  expect(pendingNotice()?.textContent).toContain("pending confirmation");
  await act(() => button("Lean Economy Classifier").click());
  expect(control<HTMLInputElement>(selector).value).toBe(
    "recipient@example.com",
  );
  expect(pendingNotice()).toBeNull();
  await submit(`form:has(${selector})`);

  const attempts = fetchApi.mock.calls
    .filter(([url]) => url === "/api/leads")
    .map(([, options]) => ({
      key: new Headers(options?.headers).get("Idempotency-Key"),
      payload: options?.body,
    }));
  expect(attempts).toHaveLength(3);
  expect(attempts[0]?.payload).toContain(TEST_REPORT.id);
  expect(attempts[1]?.key).toBe(attempts[0]?.key);
  expect(attempts[2]?.payload).toContain(nextReport.id);
  expect(attempts[2]?.key).not.toBe(attempts[0]?.key);
});

test("quality validation is associated with the named radio group and its choices", async () => {
  await render(
    <CalculatorLineCard
      line={createBlankEditableLine()}
      index={0}
      totalLines={1}
      errors={{ quality: "Confirm a quality requirement." }}
      onChange={() => {}}
      onRemove={() => {}}
      registerRef={() => {}}
    />,
  );
  const fieldset = control("fieldset");
  const radiogroup = control('[role="radiogroup"]');
  const radio = control('[role="radio"]');
  const hiddenRadio = control<HTMLInputElement>('fieldset input[type="radio"]');
  const error = control('[role="alert"]');

  expect(fieldset.firstElementChild?.tagName).toBe("LEGEND");
  expect(fieldset.firstElementChild?.textContent).toContain(
    "Quality requirement",
  );
  expect(error.id).not.toBe("");
  expect(radiogroup.getAttribute("aria-labelledby")).toBe(
    fieldset.firstElementChild?.id,
  );
  expect(radiogroup.getAttribute("aria-describedby")).toBe(error.id);
  expect(radio.getAttribute("aria-describedby")).toBe(error.id);
  expect(radiogroup.getAttribute("aria-invalid")).toBe("true");
  expect(hiddenRadio.required).toBe(true);
});

test("a public report copy button leaves a selectable URL after clipboard failure", async () => {
  vi.useFakeTimers();
  try {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new DOMException("Copy blocked"),
    );
    await render(<CopyReportLink url={TEST_REPORT.url} label="Copy link" />);
    await act(async () => button("Copy link").click());

    await act(async () => vi.advanceTimersByTimeAsync(3_000));
    const fallback = control<HTMLInputElement>(
      'input[aria-label="Report URL"]',
    );
    expect(fallback.value).toBe(TEST_REPORT.url);
    expect(fallback.readOnly).toBe(true);
    await act(() => fallback.focus());
    expect(fallback.selectionEnd).toBe(TEST_REPORT.url.length);
  } finally {
    vi.useRealTimers();
  }
});

test("moving focus to a calculated report lets the browser apply the reduced-motion scroll style", async () => {
  const scroll = vi
    .spyOn(HTMLElement.prototype, "scrollIntoView")
    .mockImplementation(() => {});
  await render(<CalculatorEntryShell />);
  await act(() => button("Lean Economy Classifier").click());

  await act(async () => {
    await vi.waitFor(() =>
      expect(scroll).toHaveBeenCalledWith({ behavior: "auto", block: "start" }),
    );
  });
  expect(document.activeElement?.id).toBe("results-heading");
});
