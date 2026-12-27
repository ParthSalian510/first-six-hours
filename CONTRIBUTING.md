# Contributing

Thank you for helping. Questions are welcome too: [open an issue](https://github.com/ParthSalian510/first-six-hours/issues/new/choose).

## One rule first

**Never use a real incident**, even with the names changed. Nothing from your employer or a customer either. Make it up:

| Instead of | Use |
| --- | --- |
| IP addresses | `192.0.2.x`, `198.51.100.x` or `203.0.113.x` |
| Web and email addresses | `example.com`, `school.example.com` |
| Organisations | "Example Clinic" |
| People | a first name |
| Phone numbers | `00000 00000` |

## Tell me about a rule that is wrong

You do not need to write code. [Say what the page says and what the official text says](https://github.com/ParthSalian510/first-six-hours/issues/new?template=wrong-rule.yml). A link and a section number are enough.

## Add a practice incident

[Send me the story](https://github.com/ParthSalian510/first-six-hours/issues/new?template=incident.yml) and I will make the file. Or make it yourself:

1. Copy a file in `practice/`. The page finds new files by itself.
2. Write three to six `messages`, in order. Good ones include somebody giving bad advice.
3. Fill in `expected`: when the clock started, the kind, which of the FAQ's points apply (`yes`), and the decision. Each `why` needs a `source` and `where`. Leave both out if it is only advice, and the page will say so.
4. List `alsoFine` answers where sensible people could disagree.
5. List `facts`. `known` is the number of the message that reveals it, starting from 1. Use 0 if nobody finds out.
6. Run `npm test`. It checks that your answers agree with the rules, and that the addresses are made up.
7. Run `npm run dev` and play it.

[story.ts](practice/story.ts) lists every part.

## Change a rule

1. Read the official text. A blog or a law firm's summary is not enough.
2. Add or change a case in `rules/cases.json` **first**, with the section it comes from. Watch it fail.
3. Change the rule.
4. Update the date in `rules/sources.ts`.

The page must never tell anyone that they do not need to report. A test checks this.

## Change the code

You need [Node.js](https://nodejs.org) 24 or newer.

```
npm install
npm run dev
```

Before you open a pull request, run `npm run types`, `npm test`, `npm run build` and `npm run browser`. The last one needs Chrome. For anything big, open an issue first, so that nobody does work that cannot go in.

Using an AI tool is fine. Check what it wrote, and be ready to explain it.

By contributing, you agree that your work is shared under the [Apache-2.0 licence](LICENSE) and that you will follow the [code of conduct](CODE_OF_CONDUCT.md).
