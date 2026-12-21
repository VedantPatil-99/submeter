# Metrics

## North Star

**Qualified Meterline call requests per week from completed estimates.** A qualified request has explicit consent and a published report with more than $1,000 in unrounded estimated monthly self-serve savings. Count the first accepted request for a given published report in the reporting funnel, and exclude test submissions. This measures the handoff that the calculator can actually produce. An engineer may come back only when a bill changes or a new workload launches. Daily active users would say little about how often the tool finds a spend problem worth solving. A request still needs sales follow-up before it becomes a booked call.

## Three inputs

1. **Completed reports by channel.** Count the first successful calculation in a visitor session. Exclude the synthetic landing sample and known fixtures. A recalculation in the same session belongs to the same visit.
2. **High-savings share.** Divide completed sessions whose first calculated estimate clears $1,000 monthly self-serve savings by all completed sessions. Record the threshold as a boolean.
3. **Call-request conversion from high-savings sessions.** Divide qualified requests attributed to eligible completed sessions by the count of those eligible sessions. Measure the step on the live funnel before using bookings or revenue to judge the CTA.

## Instrument first

Postgres currently increments daily `report_published` and `call_requested` counters when those writes create new records. First calculation per session, high-savings share, channel attribution, and share-referral conversion still need instrumentation. Publication volume omits people who calculate and leave, so the existing counters lack the funnel denominator. [Database counters](supabase/migrations/20261217140100_backend_actions.sql)

Start with a completed-calculation event carrying a short-lived session deduplication value, an allowlisted channel label, and the high-savings boolean. Pass an allowlisted shared-report source label when someone follows the public report's calculator link. Measure share-referral conversion as completed calculations divided by referred visits. Associate successful publication and accepted call requests with the session using short-lived deduplication. Keep email, description, token counts, and public report UUIDs out of analytics exports. Compare analytics totals against server write counters before relying on them.

## Decision threshold

The week-one target is **25 completed reports and two qualified call requests**. If 25 reports yield zero qualified requests, review the high-savings share by channel. With **zero** high-savings reports, shift outreach toward people managing larger API workloads. With **five or more** high-savings reports and zero requests, observe those visitors using the CTA and address the consent or follow-through step before widening distribution.
