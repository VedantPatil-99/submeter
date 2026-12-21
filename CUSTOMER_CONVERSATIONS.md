# Customer conversations

**Honesty disclosure:** During the six-day sprint (December 16–21, 2026), I did not complete three 10–15 minute live interviews with people who directly pay for or own an LLM API invoice. Rather than fabricating conversations or synthesizing personas, this file records the real asynchronous discovery exchanges I completed, clearly labeling where a contact did not meet the direct invoice-owner criteria, along with what those responses changed in my product and go-to-market thinking.

## Exchange 1 — Enterprise AI Engineer (Adjacent Async Discovery)

**Participant and role:** A.Y., AI Engineer _(initials used; permission for full public attribution was not requested)_.

**Company stage and paid API responsibility:** Established enterprise organization using company-provided Azure OpenAI credentials; billing and budget are managed at the organizational level rather than by the participant.

**Approximate monthly LLM API spend:** Undisclosed / organizationally managed (participant does not track or view API invoices).

**Conversation details:** December 19–20, 2026; multi-turn asynchronous LinkedIn DM interview (four structured questions plus follow-up; not a live 10–15 minute call).

**Direct quotes:**

- “We use company-provided Azure OpenAI credentials, primarily GPT-4o. I don't personally track or manage API expenses, as the billing and budget are handled at the organizational level.”
- “Yes, I think a free calculator would be useful for estimating API costs and comparing different models before starting a project.”
- “I just remembered that I heard about an application our team has built in one of our scrum calls where senior team members mentioned implementing model routing and model tiering to select models based on task requirements.”

**Most surprising thing they said:** Even inside a team where individual developers never see an API bill, senior engineers still built custom task-based model routing and tiering—confirming both real production demand for routing and a sharp organizational split between who writes application code and who owns cost architecture.

**What it changed in Submeter:** Sharpened the target-buyer definition in [GTM.md](GTM.md) to explicitly prioritize founding engineers and senior technical leads who directly own API spend rather than enterprise ICs on org-managed credentials, and noted pre-project cost scoping as a distinct secondary use case.

## Additional Real Async Signals (Not Full Interviews)

### J.K. — Managing Partner, Forward-Deployed Engineering (FDE) Agency

- **Channel & date:** Public comment on a community builder's LinkedIn post sharing Submeter and its booking link (December 20, 2026); direct text follow-up sent, awaiting reply.
- **Direct quote:** “Auditing token costs gets tricky once batch endpoints and prompt caching change the base pricing logic.”
- **Takeaway:** Independently validated Submeter's core design decision to model levers sequentially on each candidate plan's actual billing rules rather than multiplying independent discounts.

### K.T. — Developer (Disqualified Cold Outreach)

- **Channel & date:** LinkedIn DM reply (December 21, 2026).
- **Direct quote:** “I'm currently not paying for APIs, but I'll check your product out it sounds interesting.”
- **Takeaway:** Highlighted how frequently general developer outreach reaches engineers who do not pay out-of-pocket for API tokens, reinforcing why outreach must qualify billing ownership first.

## Outreach Summary and What Remains Open

Between December 18 and December 21, 2026, I ran cold LinkedIn outreach with a Google Calendar booking link, partnered with a founder in the IDK Builders Discord community to share the live link and booking slot on LinkedIn, and followed up with short asynchronous text questions when contacts declined calls. Cold calendar requests from a student builder saw near-zero live call conversion.

**Immediate next step post-submission:** Complete three live 10–15 minute walkthroughs with direct paid-API budget owners (starting with the pending FDE agency lead follow-up and warm engineering referrals requested from contacts) to validate Submeter's routing splits, cache-hit assumptions, and `$1,000/month` call-request threshold against real invoices.
