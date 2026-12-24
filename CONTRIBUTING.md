# Contributing

Thank you for helping. You do not need to be an expert, and your first pull request is welcome here.

## Report a problem

[Open an issue](https://github.com/ayushman1-coder/typing_desk/issues/new/choose) and choose a form. There is one for something that does not work and one for a wrong exam rule.

## Fix something yourself

You need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) 22.19 or newer.

1. Press **Fork** at the top of the GitHub page. This makes your own copy.
2. Download your copy and start it. Put your GitHub name in place of `YOUR-NAME`.

   ```bash
   git clone https://github.com/YOUR-NAME/typing_desk.git
   cd typing_desk
   npm install
   npm run dev
   ```

   Open <http://localhost:3847>. The page changes as you save files.
3. Make a branch for your change.

   ```bash
   git checkout -b fix-short-name
   ```

4. Make the change, then run the checks.

   ```bash
   npm run lint
   npm run typecheck
   npm test
   ```

5. Save your work and send it to your copy.

   ```bash
   git add .
   git commit -m "Say in one line what you changed"
   git push -u origin fix-short-name
   ```

6. Open your copy on GitHub and press **Compare & pull request**.

The same checks run on your pull request. The maintainer reads the change and may ask for something. After it is merged, it goes live by itself.

## Where to change what

| To change | Open |
| --- | --- |
| Words on the buttons and pages | `src/lib/i18n.ts` |
| Practice words | `src/data/practiceWords.ts`, `src/data/adaptiveWords.ts` |
| Mock passages | `src/data/examPassages.ts` |
| Time limit, speed or marking of an exam | `src/data/examPresets.ts` |
| Text of an exam page | `src/data/examPages.ts` |
| How a mock is marked | `src/lib/examScore.ts` |
| Colours, buttons and keys | `src/app/globals.css` |

Good first changes: a spelling mistake, a better Hindi sentence, new practice words, or an exam rule that has changed.

## What we ask

- Keep each pull request to one change. For something large, open an issue first so we can agree on the approach.
- Write new text in both English and Hindi.
- For an exam rule, add a link to the official notice.
- Passages must be your own writing or out of copyright. Please do not copy them from books, coaching sites or test papers.
- Never put passwords, keys or other people's details in the code.
