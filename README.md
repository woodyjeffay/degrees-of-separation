# Degrees of Separation

Choose two well-known people, living or dead, and see the shortest chain of people who met in person, with the evidence for every meeting.

**Live site: https://degreesofseparation.vercel.app**

2,288 people, 3,564 meetings, 2,512 sources. 445 of the people are living. The longest showcase chain runs from Cleopatra to Elizabeth II: 78 meetings, none disputed.

## The rule

Two people are linked only if they were in each other's presence and interacted.
Letters, a shared city, overlapping lives, and family ties between people who may never have met do not count.
For living people, a video call, a part in the same film or a place in the same crowd is not enough. Only public or professional meetings are recorded, or ones a participant has described publicly.

| Grade | Meaning |
| --- | --- |
| Documented | A reliable source describes the meeting, or a relationship that needs one, such as tutor and pupil. |
| Near certain | The source gives a relationship that makes contact hard to doubt, such as spouses who lived together. |
| Disputed | Sources conflict, historians doubt it, or the only early account came more than 150 years later. Off by default. |

The fewest links always wins. The grade only decides between chains of equal length. If they still tie, the site picks the chain that steps back in time least. The older person always comes first.

## Who is in it

The first 968 people had all died, and were chosen as good bridges between places and centuries. The 1,320 added later were drawn from Wikipedia's lists of vital articles and its most-read biographies, then balanced by region, period and field, plus a few people needed as bridges. Being famous was not enough: anyone without a meeting we could prove was left out.

Living people appear only through public or professional meetings, or ones they have described themselves. No one under 18 is included except The Rizzler, and only for a television appearance.

Wikipedia suggested people. It counts as evidence only for close ties, such as spouses, relatives, or a monarch and prime minister. Those links carry a `relation`. Every other meeting needs another source.

## How links are made and checked

1. **Research.** AI agents, each covering a region and period, looked for meetings. The rule: open the source and read the passage first, then write the link in your own words. See [docs/RESEARCH.md](docs/RESEARCH.md).
2. **Automatic checks.** `src/lib/validate.ts` rejects meetings outside either person's life, impossible lifespans, a year 0, missing fields, and Wikidata used as a source. Wikipedia is accepted only for close ties. An early source written more than 150 years after the event must be graded disputed. Life dates are compared with Wikidata, and so is whether someone is still alive. Fan sites and gossip sites are refused as sources.
3. **Citation check.** `npm run verify` reopens every cited page and looks for the stored search terms close together. This shows that the passage exists, not that it is true. Four links cite books by their publisher or library page, which does not show the text, so this step skips them.
4. **Disproof pass.** A second agent, which had not written the link, reopened the source and tried to break the claim. See [docs/REVIEW.md](docs/REVIEW.md). Every verdict is in `data/reviews/`.
5. **Audit.** Links were then drawn at random and read against their sources one by one: 50 from the first set of people, 50 from those added later, and 50 from the well-known pairs added last. Every result is in `data/audit.json`.

The disproof pass covered every link. It kept 2,531 as written, corrected 1,033 and removed 30. The commonest problems were a weak source, a detail the source does not give, and too high a grade.

### Audit result

**4 of 150 links had a fault (3%).** In all 150, the source supported the meeting.

| Round | Sample | Faults | What was wrong | What was done about it |
| --- | --- | --- | --- | --- |
| First 1,322 links | 50 | 2 | Dates given too loosely | Every link with a long date range was checked, and two more were corrected |
| Links added later | 50 | 1 | A place that was right but not in the source | Every new link was searched for the same fault. 53 were read again, and 24 were corrected |
| Relatives, colleagues and other well-known pairs (440 links) | 50 | 1 | A place the source does not give | Every new link was searched for the same fault, and one more was corrected |

The last 41 well-known pairs came after this round, so they have been through the disproof pass but not the audit.

The samples and results are in `data/audit.json`. The second can be drawn again until the links change:

```
node scripts/sample.ts 43 20261224 --only a0,a1,a2,a3,a4,a5,a6,b1,b2,b4,b5,b6,b7,b8,b9,c1,c2,c3
node scripts/sample.ts 7 20261224 --only a7,b3,c4,d1,d2
```

The first can no longer be drawn again, because links have been corrected and removed since.

During the second round, a few sources turned out to have a description in place of their real title. All 1,411 new sources in hand at that point were compared with their pages, and about 60 titles were corrected. Later batches had the same check.

No historian has reviewed this data. The audit was done by AI too, so treat the error rate as an estimate.

## Where the long chain is weakest

Cleopatra to Elizabeth II has 19 meetings with no known way round them. `npm run chain -- elizabeth-ii cleopatra` marks them with `!`.

The early Middle Ages were expected to break the chain, but Bede and the Frankish sources carry it. The thin place is the **third century**. The only undisputed way across leaves Rome: Shapur I of Persia captured the emperor Valerian in 260, and Shapur's great-grandson Hormizd fled to the Roman court. The three father-and-son steps between them are near certain, because no early source describes them together.

Who might bridge it another way:

- **Iamblichus**, if he studied under Porphyry. The account is about a century later and scholars disagree.
- **Faustus of Alexandria**, if the man tried with Bishop Dionysius in 257 is the priest who suffered with Bishop Peter around 311.

Socrates and Alexander the Great connect only through disputed links, because the surviving accounts of Aristotle, Alexander and Ptolemy together were written centuries later.

## Data format

One JSON object per line. BC years are negative and there is no year 0.

- `data/people/*.jsonl`: id, name, birth and death years, region, role, and the Wikipedia title used to look up dates.
- `data/links/*.jsonl`: both people, `start` and `end` year, place, grade, source id, `locator` (where in the source), one-sentence explanation, and the `terms` the citation check looks for.
- `data/sources.jsonl`, `data/sources/*.jsonl`: title, author, year written, whether it is `primary` or `scholarly`, and the address.
- `data/wikidata.json`: ids and life dates from Wikidata, for cross-checking only.

The files are split by region and period to make them easier to work on. The split has no other meaning.

## Commands

Needs Node 22.18 or later.

```
npm install
npm run dev                                  # run the site locally
npm test                                     # date checks, path search, formatting
npm run build                                # check the data, check types, build the site into dist/
npm run chain -- elizabeth-ii cleopatra      # print a chain; add --disputed to allow disputed links
npm run verify -- 10                         # reopen the sources for files starting with 10
npm run evidence -- "<url>" "term" "term"    # find a passage on a page
node scripts/check.ts 10                     # check the record format of files starting with 10
node scripts/apply-reviews.ts                # apply the verdicts in data/reviews
node scripts/wikidata.ts                     # fetch missing Wikidata ids and compare life dates
node scripts/sample.ts 50 7                 # draw 50 random links to audit, using seed 7
```

## Sources

Mostly free editions of the original texts, plus older scholarly reference works. The main hosts:

- [Internet Archive](https://archive.org) and [Project Gutenberg](https://www.gutenberg.org): diaries, memoirs, letters, chronicles and biographies
- [Wikisource](https://en.wikisource.org): Dictionary of National Biography, Encyclopædia Britannica (1911), Catholic Encyclopedia
- [Fordham Sourcebooks](https://sourcebooks.fordham.edu), [New Advent](https://www.newadvent.org), [tertullian.org](https://www.tertullian.org), [LacusCurtius](https://penelope.uchicago.edu/Thayer/E/), [ToposText](https://topostext.org): ancient and medieval texts
- [US Office of the Historian](https://history.state.gov), [American Presidency Project](https://www.presidency.ucsb.edu), [King Institute](https://kinginstitute.stanford.edu): 20th-century records
- [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu) and other scholarly sites

Every link names its own source and links to the page. Text from sources is not copied here: explanations are our own, and `terms` hold only a few words each.
Sites that refuse automated reading were not used. The fetch tool checks each site's robots.txt and stops if it turns away automated readers in general or Claude by name (`scripts/robots.ts`). This rules out many large news sites, so the best-known report of a modern meeting is often not the one cited.

## Built with

Vite, React and TypeScript, as a static site with no server. Fonts: Alegreya and Alegreya Sans, under the SIL Open Font License.
