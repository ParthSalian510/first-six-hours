# First Six Hours

India gives organisations six hours to tell CERT-In about a cyber incident. This page lets you practise that on a made-up one, and helps you write the report when it is real.

[**Open First Six Hours**](https://parthsalian510.github.io/first-six-hours/). There is nothing to install and no account.

![A practice incident at 11:50. A stripe shows that nearly half of the six hours has gone. The newest message is on the left. On the right, one question is open, and the answered ones are folded into single lines.](docs/first-six-hours.png)

*A made-up incident. The stripe is the sky over those six hours, and the red paint is the time already gone.*

## Why

The six hours start when you notice an incident, not when you understand it. In that time the same few people are also trying to stop it. They lose time on three questions:

- When did the clock start?
- Does this one count?
- What do we have to write?

It is easier to think about these on a calm day.

## Practise

There are five incidents. Allow about ten minutes for each. Messages arrive, the clock moves, and you decide when to report and what to say. Afterwards you see your answers beside ours, with a link to the official text for each rule. There is no score.

## When it is real

- **The clock** runs from when you noticed or were told, in Indian time.
- **Does it count?** You get a reason and its source. Where CERT-In's own documents disagree, the page shows both.
- **The report** is plain text in the order of CERT-In's form. Copy it into an email. What you do not know yet says so.
- **The follow-up** shows what has changed since your first report. For this, save your work as a file.

**Nothing you type leaves the page.** The browser blocks it from connecting to anything, and [a test](tools/browser.ts) checks that. You can also save the page as one file and use it with no internet.

## What it does not do

- It is **not legal advice**, and it is not from CERT-In.
- It does not send the report.
- It covers CERT-In's rule on reporting incidents, not the rest of its Directions. For commercial banks, SEBI-regulated firms and personal data, it only points to the other duty. Insurers, listed companies and other firms under RBI have rules that it does not cover.
- It is new. No one has used it in a real incident, and no lawyer or compliance officer has checked it.

## Where the rules come from

All were read in the official documents on 27 December 2026.

| Document | Used for |
| --- | --- |
| [Directions, 28 April 2022](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf) | The six hours, the 20 kinds of incident, logs, where to report |
| [FAQ, May 2022](https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf) | Which cases the six hours apply to, partial reports, vendors |
| [Reporting form](https://www.cert-in.org.in/PDF/certinirform.pdf) | The order of the report |
| [Extension, 27 June 2022](https://www.cert-in.org.in/PDF/CERT-In_directions_extension_MSMEs_and_validation_27.06.2022.pdf) | Small firms |

Once a week, GitHub checks whether these four have changed. If one has, or cannot be opened, it opens an issue and a person reads it.

**One thing to know:** the Directions say to report every kind of incident on the list. The FAQ keeps the six hours for certain cases, but also says it is not a legal document. When yours is in between, the page tells you to ask whoever decides on compliance.

## Help

The most useful thing you can send is [a rule that is wrong or out of date](https://github.com/ParthSalian510/first-six-hours/issues/new?template=wrong-rule.yml). Next is [an idea for a practice incident](https://github.com/ParthSalian510/first-six-hours/issues/new?template=incident.yml). Neither needs code. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

## Other tools

[certin-ir-assistant](https://github.com/Balajis111/certin-ir-assistant) also writes an internal incident report. [BitScore's clock](https://www.bitscore.in/tools/incident-reporting-clock) covers many more regulators.

## Run it yourself

```
npm install
npm run dev
```

Built by [Parth Salian](https://github.com/ParthSalian510) with Claude. [Apache-2.0](LICENSE).
