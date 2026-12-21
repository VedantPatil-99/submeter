# Unit economics

All figures here are planning assumptions for Meterline, the fictional sponsor. They describe a possible committed-capacity business. They are separate from public calculator estimates and from observed customer spend or conversions.

## Contract value

Assume a customer has **$5,000 per month** in applicable list-price spend after self-serve changes. Meterline buys equivalent capacity at **30% below list**, or **$3,500 per month**, and sells it at **20% below list**, or **$4,000 per month**. The contract produces **$48,000 ARR** and **$500 monthly gross profit** before gateway usage and support, a **12.5% gross margin**. It assumes the commitment covers all of that spend and is utilized. Unused capacity or a smaller procurement discount would compress the margin. Add a modeled **$150 per month** for gateway and support to leave **$350 per month** in contribution before acquisition cost.

## Acquisition by channel

The [GTM plan](GTM.md) spends $0 on paid distribution. Price founder time at **$50 per hour**. Assume **8%** of completed reports lead to a booked call and **25%** of those calls close. This is **2% report-to-paid**. In the app, a qualified call request is an earlier step than a booked call. The booking assumption includes the work of following up and getting a slot confirmed.

| Channel                                                | Modeled reports and effort | Cost per report | CAC at 2% |
| ------------------------------------------------------ | -------------------------: | --------------: | --------: |
| Warm founder and engineering referrals                 |                  30 / $150 |           $5.00 |      $250 |
| Show HN cost teardown                                  |                  45 / $250 |           $5.56 |      $278 |
| Practitioner communities and newsletter outreach       |                  25 / $250 |          $10.00 |      $500 |
| First-100 blend                                        |                 100 / $650 |           $6.50 |      $325 |
| Meterline's own prospect replies, incremental scenario |                   10 / $50 |           $5.00 |      $250 |

The Meterline scenario is outside the first-100 blend. Add a modeled **$250 per close** for sales time, making blended CAC **$575**. At $350 monthly contribution, acquisition pays back in approximately **1.64 months** for a retained customer.

## Required conversion

The gross-profit-only one-year floor is **$6.50 ÷ ($500 × 12) ≈ 0.108% report-to-paid**. With the extra support and sales assumptions above, one-year contribution after sales effort is **$350 × 12 − $250 = $3,950**. Covering $6.50 per report then requires **0.165% report-to-paid**. With a 25% close rate, about **0.66%** of reports need to book a call. With an 8% booking rate, about **2.06%** of calls need to close. These floors assume a full year of retention and omit fixed overhead. Recompute them with actual delivery, sales, and renewal costs.

## $1 million ARR by month 18

At $48,000 ARR per contract, **21 active customers** generate **$1.008 million ARR**. Assume steady volume of **75 reports per month**, 2% report-to-paid, and 2% monthly customer churn. That gives 1.5 expected new customers a month. Summing retained cohorts gives `1.5 × (1 − 0.98^18) ÷ 0.02 ≈ 22.9` active customers, or **about $1.10 million ARR**. This idealized model assumes deals go live in the acquisition month. The report target needs to hold after the launch traffic fades.

At **5% churn**, the same funnel leaves about **18.1** active customers and **$868,000 ARR**. At **$2,000 monthly revenue per customer**, base-case retention and acquisition leave roughly **$549,000 ARR**. Validate contract size, time to close, and retained contribution before assuming the launch funnel can fund sustained growth.
