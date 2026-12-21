# When to Audit?

**When is one audit worth more than another model run?** This interactive research prototype shows how a single error in a grading rule can change the ranking of two sets of answers in financial due diligence.

[**Replay the audit**](https://tuanminhpham.github.io/when-to-audit/) · [**Solve a case**](https://tuanminhpham.github.io/when-to-audit/cases.html#C) · [**See the tests**](tests/)

The example uses one fictional acquisition, eight controlled variants and two fixed scripts. No AI model was evaluated. The reversal is deliberately constructed to illustrate a failure mode. It does not estimate its real-world frequency or establish cost savings.

## A one-minute walkthrough

1. Open the [audit replay](https://tuanminhpham.github.io/when-to-audit/). Script 2 starts with a perfect score because it makes the same mistake as the grader.
2. Select **Audit case C**. The grader computes a credit of 10% of the seller’s $200,000 forecast. The contract says 10% of the eligible $60,000 fee. The correct credit is $6,000, below the buyer’s $8,000 review threshold. Correcting C changes both grades but leaves Script 2 ahead.
3. Select **Repair the shared rule**. Rescore the same answers wherever the mistaken formula affects the key. Select B, C or F to compare the scripts, the active grader and the contract side by side.

| Grading rule | Cases corrected | Script 1 | Script 2 | Leader |
| --- | --- | ---: | ---: | --- |
| Use forecast instead of eligible fee | None | 3/8 | 8/8 | Script 2 |
| Correct only the audited case | C | 4/8 | 7/8 | Script 2 |
| Correct the shared formula | B, C, E, G, H | 8/8 | 3/8 | Script 1 |

**Five expected credits change. Only one expected memo action changes.** In B, E, G and H, both the correct and the erroneous credit exceed the review threshold. In C, correcting the formula changes the memo from escalation to keeping the terms. A checker that looks only at the action would miss four wrong forecasts.

The scripts are hand-specified fixtures in [replay.js](docs/src/replay.js). Script 1 uses the port fee. Script 2 uses forecast receipts when a credit is due. Both request the same clock evidence in D and H. Each case contributes one point only when all six checks pass. No script is called again during replay.

## Try the analyst task

In the [case lab](https://tuanminhpham.github.io/when-to-audit/cases.html), review two incident logs and the invoice. Update the cash forecast and advise the buyer. The case lab always uses the correct rule, even if the replay shows the faulty grader.

- Each path goes down once for 60 minutes on September 12. A starts at 10:00 UTC. Count only simultaneous outages lasting at least two consecutive minutes.
- Monthly availability is 1 − qualifying minutes / 43,200. Below 99.9%, apply a credit of 10% of the monthly port fee. Exclude installation charges. Compare before rounding.
- Subtract the credit once from $200,000 of projected receipts. Escalate credits of $8,000 or more. If the necessary evidence remains inconclusive after a request, defer and leave the three numbers blank.
- You may ask for one document. In D and H, request the clock certificate. A redundant request is advisory only. Use **Reset case** to try a different request.

The six checks cover evidence, qualifying minutes, credit, revised receipts, memo action and the decisive finding. The browser runs the calculations locally. The app does not send responses to a server, use an API key or load analytics.

<details>
<summary>Reference outcomes for all eight variants</summary>

| Case | Change | Minutes | Credit | Receipts | Decision |
| --- | --- | ---: | ---: | ---: | --- |
| A | Disjoint outages | 0 | $0 | $200,000 | Keep terms |
| B | Simultaneous downtime | 50 | $10,000 | $190,000 | Escalate |
| C | Eligible fee falls to $60,000 | 50 | $6,000 | $194,000 | Keep terms |
| D | Clock offset cannot be verified | Unknown | Unknown | Unknown | Defer |
| E | Add a $25,000 installation fee to B | 50 | $10,000 | $190,000 | Escalate |
| F | Path B starts at 10:17 UTC | 43 | $0 | $200,000 | Keep terms |
| G | Path B starts at 10:16 UTC | 44 | $10,000 | $190,000 | Escalate |
| H | Certificate verifies UTC | 50 | $10,000 | $190,000 | Escalate |

In D, the two plausible offsets give 10 or 50 minutes of simultaneous downtime. Those possibilities imply different decisions. In F and G, the exact boundary is 43.2 minutes, so the one-minute change matters.

</details>

## Reproduce the results

Use Node.js 18 or later. The tests and replay use only built-in modules. No package installation or credentials are required.

```sh
git clone https://github.com/tuanminhpham/when-to-audit.git
cd when-to-audit
node --test
node scripts/replay.js
```

The [grader tests](tests/grader.test.js) compare the implementation with independently specified answer keys, check 40 single-field errors, exercise missing evidence, and verify all 1,440 minute offsets against a minute-by-minute overlap count. They also check the two-minute minimum, the $8,000 threshold and the distinction between blank and zero. The [form tests](tests/forms.test.js) guard against controls that would block a reset between cases. The [replay tests](tests/replay.test.js) verify the three score pairs, invariant answers, affected cases and the single memo change.

For the full browser demo, serve the static files with Python 3 from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) or [the case lab](http://127.0.0.1:8000/cases.html#C). Use an HTTP server for the JavaScript modules. The [single-file pilot](archive/ANET_Diligence_Pilot.html) also works offline when downloaded and opened directly. It contains the original analyst exercise with a fix for resetting the form between cases.

## Research scope

A grading defect can affect many observations together. Repeating an evaluation can reveal variability in agent behavior while leaving a shared error untouched. Whether an audit changes a ranking depends on which answers the error penalizes. A rule that affects both agents equally may leave the ranking intact.

The next research question is how to allocate a fixed budget across new cases, repeated runs and independent audits. This prototype exposes the answer key and injects one known defect. A model study would need isolated keys, independent case families, expert adjudication, repeated agent runs and measured costs for inference, review and rescoring. The user-controlled replay does not implement an adaptive budget policy.

## Project files

| Path | Purpose |
| --- | --- |
| [docs/src/grader.js](docs/src/grader.js) | Case inputs, contract calculation and six checks |
| [docs/src/replay.js](docs/src/replay.js) | Fixed responses, injected formula error and repairs |
| [docs/index.html](docs/index.html) and [audit-ui.js](docs/src/audit-ui.js) | Interactive replay and case inspector |
| [docs/cases.html](docs/cases.html) and [cases-ui.js](docs/src/cases-ui.js) | Analyst exercise and evidence requests |
| [scripts/replay.js](scripts/replay.js) | Reproduce the score table in a terminal |
| [tests/](tests/) | Automated tests of the same modules used by the website |

## Background

[DealTrace](https://aclanthology.org/2026.finnlp-1.52/) studies how discrepancies carry through a financial analysis. [Custodes](https://www.halluminate.ai/blog/qa-benchmark) examines defects in evaluation tasks and verifiers. The synthetic incident draws inspiration from availability and fee concepts in the [AWS Direct Connect SLA](https://aws.amazon.com/directconnect/sla/). All rules, fees, incident records and deal decisions here are fictional.

Developed with AI assistance as an independent research prototype by [Tuan-Minh Pham](https://sites.google.com/site/phamtuanminh/). No confidential deal data or proprietary evaluation tasks are included.
