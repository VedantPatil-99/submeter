## Day 1 — 2026-12-16
**Hours worked:** 9
**Shipped today:** Scaffolded Submeter with Next.js App Router, TypeScript, Bun, and the core project dependencies. Researched model pricing and worked through the initial spec interview. Set up `submeter.dpdns.org`, verified it in AWS SES Sydney with DKIM through Cloudflare, and authenticated `notifications@submeter.dpdns.org` in Brevo.
**Learned:** DeepSeek lists two current first-party models, so a third catalog slot needs a separately priced hosted checkpoint. Gemini's delayed billing controls also make a shared Postgres budget ledger necessary for our hard daily cap.
**Stuck on:** SES is still in the Sydney sandbox. Gmail rejected the Brevo test emails with `550 5.7.1`, so I opened a Brevo support ticket and am waiting for a response.
**Tomorrow:** Finalize the spec, wire up the pre-commit checks and CI, and publish the landing page so I can use its URL to request SES production access.
