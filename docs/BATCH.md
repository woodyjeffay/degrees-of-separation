# Brief for a research batch

Read docs/RESEARCH.md in full first. It is binding.

You have a prefix (such as `b5-century19`) and a pool of candidate names, more than you need.

- **Goal: about 50 people from the pool, each joined to the main group, and 65 to 80 links.** Fewer is fine if the evidence is thin. A weak link is worse than a missing person.
- Choose the best known people whose meetings you can prove, and keep a mix of countries, women and men, and fields. Skip anyone you cannot prove quickly.
- Add only people from your pool, plus up to 5 bridges who are needed to connect several others. Check first that a person is not already in `data/people/` (grep by surname): other batches are being written at the same time.
- Everyone you add must end up connected to people who were already in the data, directly or through your other people, without relying on disputed links.
- Prefer links that join different circles (a painter and a president) over a tenth link inside one circle. Give well-connected people 2 to 4 links and others 1 or 2.
- Write only your own three files: `data/people/<prefix>.jsonl`, `data/links/<prefix>.jsonl`, `data/sources/<prefix>.jsonl`. Start source ids with the letter and number of your prefix (`b5-…`). `written` must be a single year. Do not commit, and do not run `apply-reviews.ts` or `build-data.ts`.
- Work in batches: several searches at once, then many pages at once with `scripts/evidence.ts --batch`. Save lines to your files as you go, so nothing is lost.
- Use generic search terms. Never cite from a search snippet or from memory: open the page and read the passage.
- Dates: use the narrowest range the source supports for the meeting itself. Loose date ranges were the commonest fault in the last audit.

Before you finish, run `check.ts`, `wikidata.ts` and `verify-sources.ts` for your prefix and fix what they find.

Report in under 200 words: people and links added, who from the pool you tried and could not prove, your three weakest links, and anything a reviewer should look at first.
