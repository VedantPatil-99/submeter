# Retrospective

## 1. What was the hardest bug, and how did I find it?

The hardest bug was a shared report that rendered a missing-report message but returned HTTP 200. It was easy to miss while clicking around because the visitor still saw the expected recovery screen. I first suspected the report lookup or expiry check. The loader tests already covered those branches, though, and the saved report and image routes could distinguish the fixtures. The misleading part was when the status was decided.

The shared route uses Next.js Cache Components and a Suspense shell. By the time a missing snapshot triggered the page's not-found handling, the response could already have started streaming with a successful status. I tried sending missing reports to a separate error page and checked the result in a local production build. That attempt still failed the status check. A browser message could establish what the visitor saw, so I needed an HTTP assertion to establish what the crawler received.

The fix in `00be6b1` was to read the report in the page proxy and return the 404 directly before streaming. The image route also returns its own missing-report response. I added a production-mode smoke script that boots Next.js against controlled report fixtures. It checks malformed, missing, expired, and active IDs on the page and image, and checks the PNG signature for the active image. I reran the missing case on Vercel. I would write that transport-level assertion earlier if I built another streamed page where the response status matters for sharing or indexing.

## 2. What decision did I reverse during the week, and why?

In the decision interview I initially agreed to make routing opt-in on each line. Someone choosing “must stay frontier” could then read the first estimate as a strict quality-floor comparison. That was a sensible starting point because the calculator cannot observe their traffic or prove that a cheaper model can handle its easy cases. The downside showed up when I walked through the flow. A visitor with a large extraction workload could miss a material option unless they already knew to look for a routing switch.

I changed the default to on for eligible lines, with the easy-traffic percentage and a one-click opt-out beside the result. I kept the split specific to the task. The scenario assumes 50% easy classification or extraction, 25% summarisation, and 20% chat or RAG. It assigns no easy slice to code or agentic work. The hard slice stays on a floor-qualified model, and the easy slice still needs a compatible economy model with task evidence. We assume the decision happens before inference, which matters because a classifier call or rerun would consume some of the savings.

I also kept the toggle separate from the calculation of savings. Enabling it lets the routed plan compete, and the waterfall gives it a contribution only when it wins. The regression tests compare the enabled and disabled estimates and check that request volume is conserved. I chose to make the option discoverable while leaving the strict comparison one click away.

## 3. How did the intake prompt evolve?

I started by asking Gemini to draft the fields of the editor, using explicit catalog IDs, nullable unknowns, and a short list of fields it could mark as inferred. Putting the system instruction and the workload description in separate inputs let the application treat the visitor's prose as data. The prompt distinguishes a known zero from an unknown percentage and preserves the request period for the server to normalize. It leaves vague model families and token counts for the visitor to resolve.

The recorded synthetic input that exposed the early failure was “We run 50,000 daily customer support chat requests on GPT-6.3 Astra with about 2,000 input tokens, 350 output tokens, and 40% repeated system prompt. Quality needs to stay high.” That input used an exact supported SKU and gave enough detail for a usable draft. Gemini nevertheless returned HTTP 400 with “too many states for serving.” I reproduced it against Interactions with the full schema after a smaller schema worked. The provider was rejecting the grammar before it generated a draft. Numeric ranges and nested array size bounds combined with the catalog enum were enough to trigger the rejection.

In `1f3d87c` I kept the prompt, required fields, nullability, and enums while simplifying the provider schema. Strict Zod validation retained the count, token, percent, and line limits. The same description then produced 1,500,000 monthly calls, a frontier quality inference, and a null batch percentage. I added a schema regression check and preserved manual entry for provider failures. The exact prompt and schema are in [PROMPTS.md](PROMPTS.md).

## 4. How did I use AI coding tools, and what did I verify myself?

I used Codex to work through design decisions, implement discrete milestones, and review changes against the spec. For the cost engine I asked it to work from test cases covering billing interactions, including a fixture that prices each waterfall stage. For design I used Impeccable in Antigravity and later asked for focused polish with annotated feedback. I used Gemini to work through the brief, outline release checks, and help interpret provider errors. The exported chats also contain suggested outreach messages. I used the replies I actually received as discovery evidence.

One mistake I caught in review was how the first agentic tier note justified Claude Fable 5.2. It used ShellBench results from a different setup while the other frontier examples cited AutomationBench-AA. The task fit sounded plausible, but those benchmarks did not establish comparable results. I flagged the mismatch and checked Artificial Analysis. The registry and docs now cite Fable's 76.4% AutomationBench-AA result at Max effort with default fallback, and record the separate evidence behind Hydrogen's placement. [Artificial Analysis model profile](https://artificialanalysis.ai/models/claude-fable-5-2)

I kept responsibility for source checks, actual inbox delivery, published response status, and the math that drives the recommendation. Green component tests could tell me a recovery message appeared. The production HTTP smoke test established the status. I also checked that the SES report email arrived in a second external inbox and opened the report from the message. For design, I used rendered screens and mobile audits to decide which changes worked and requested targeted fixes when the generated interfaces were hard to scan.

## 5. How do I rate myself?

I assigned these ratings against the six-day assignment. The build history shows steady progress, and too many submission tasks still landed on the last day. I put more time into polishing screens than I planned, especially after several UI passes needed follow-up. The feedback I received helped refine the target buyer, and the required paid-API interviews remained open. I closed the email verification gap on Day 6 by confirming receipt in a second external inbox and opening its report link. I would budget time for the second inbox earlier in the next release.

- **Discipline — 7/10.** I kept a dated log and meaningful commits across the week, but pushed media, customer interviews, and some production verification into the deadline window.
- **Code quality — 8/10.** The shared deterministic engine, typed boundaries, and regression tests cover the risky behavior, while the public report proxy still adds an extra snapshot read to guarantee its status.
- **Design sense — 8/10.** The savings-first result, text equivalent for the chart, and mobile checks made the report easier to use, but it took several broad redesign passes to reach that hierarchy.
- **Problem-solving — 8/10.** I turned two provider and framework failures into repeatable regression checks and fixed each at the point where the behavior was decided.
- **Product thinking — 7/10.** I gave visitors an estimate before asking for email and kept the sales request tied to material savings, but I have limited direct evidence from the buyers I intended to reach.
