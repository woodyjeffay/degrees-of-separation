# How to add people and meetings

## The rule

Two people are linked only if they were **in each other's presence and interacted**.
Letters, living in the same city, overlapping lives, and family ties between people who may never have met do not count.
Being in the same large crowd or army does not count unless the source shows contact between the two.

## Grades

- `documented`: a reliable source describes the meeting, or describes a relationship that needs one (he was her tutor, she nursed him).
- `near-certain`: the source gives a relationship that makes contact hard to doubt, though it describes no meeting. Examples: spouses or parent and child who lived together, a chief minister and his king.
- `disputed`: sources conflict, historians doubt it, or the only early account was written much later.

An early (`primary`) source finished more than 150 years after the event supports only `disputed`. The checker enforces this.
You may not dodge that by citing a modern book. If the only evidence behind the modern book is late or legendary, grade it `disputed`.
Do not use the Historia Augusta. Be wary of famous anecdotes: many celebrated meetings never happened.

## Steps for every link

1. Think of a likely link. Wikipedia and Wikidata may give ideas but are never evidence.
2. Find a named source you can open: ideally the participant's own words, a contemporary history, a diary, or else a scholarly reference work.
3. Open it with the evidence tool and **read the passage**:
   `node scripts/evidence.ts "<url>" "term one" "term two" -w 1200 -n 2`
   For many at once, put `url | term | term` lines in a file: `node scripts/evidence.ts --batch lookups.txt -n 1`
4. Record it only if the passage itself supports presence and interaction. If you cannot find such a passage, drop the link. **Never write from memory. Never invent a citation.**
5. Write one plain sentence, in your own words, that says what happened. Do not copy the source's phrasing.

## Files

Only edit files that start with your own cluster prefix. One JSON object per line.

`data/people/<prefix>.jsonl`
`{"id":"matteo-ricci","name":"Matteo Ricci","wiki":"Matteo Ricci","born":1552,"died":1610,"region":"East Asia","role":"Jesuit missionary in China"}`

- `wiki` is the exact English Wikipedia title, used only to cross-check dates.
- BC years are negative. Add `"bornCirca":true` or `"diedCirca":true` for estimates, and choose the earliest plausible birth and latest plausible death.
- Everyone must have died.
- `region` is one of: Europe, North Africa, Sub-Saharan Africa, West Asia, Central Asia, South Asia, Southeast Asia, East Asia, Oceania, North America, Latin America. Use where they mainly belonged.
- `role` is a few plain words, in sentence case.
- Reuse ids that already exist: `grep -h '"id"' data/people/*.jsonl`.

`data/sources/<prefix>.jsonl`
`{"id":"41-ricci-journals","title":"China in the Sixteenth Century","author":"Matteo Ricci, translated by L. J. Gallagher","kind":"primary","written":1615,"url":"https://…"}`

- Start each id with your cluster number. `written` is when the text was finished (the event's own era), not when it was translated or put online.
- `kind` is `primary` (a participant or early historian) or `scholarly` (modern reference work or history).
- For a reference work with many articles, use one source per article.

`data/links/<prefix>.jsonl`
`{"a":"id-one","b":"id-two","start":1601,"end":1610,"place":"Beijing","grade":"documented","source":"41-ricci-journals","locator":"Book 4, ch. 12","explain":"One sentence.","terms":["exact words","in the passage"]}`

- `start` and `end` cover the meeting itself, not the whole relationship, where the source allows. Add `"circa":true` if the year is an estimate.
- `terms` are 2 or 3 short exact strings (a few words at most) that sit within 1,500 characters of each other in the passage you read. Copy spelling from the page. The checker reopens the page to find them.
- Add `"url"` when the exact page differs from the source's main address.
- `explain` is at most 260 characters.

## Before you finish

```
node scripts/check.ts <prefix>            # record format, impossible dates, late sources
node scripts/wikidata.ts <prefix>         # life dates against Wikidata
node scripts/verify-sources.ts <prefix>   # every citation found on its page
```

All three must be clean, or each remaining warning explained.

## Where to find sources

These open from the command line:
- Wikisource (`en.wikisource.org`): Dictionary of National Biography `Dictionary_of_National_Biography,_1885-1900/Surname,_Forename`, 1911 Britannica `1911_Encyclopædia_Britannica/Title`, Catholic Encyclopedia, many full texts. Search: `https://en.wikisource.org/w/api.php?action=query&list=search&format=json&srsearch=…`
- Project Gutenberg plain text: `https://www.gutenberg.org/cache/epub/<n>/pg<n>.txt`. Find numbers with `https://gutendex.com/books?search=…` or web search.
- Internet Archive full text: `https://archive.org/stream/<id>/<id>_djvu.txt`. Search: `https://archive.org/advancedsearch.php?q=…&fl[]=identifier&fl[]=title&rows=10&output=json` (only items open to all).
- Fordham Sourcebooks, New Advent (Church Fathers), tertullian.org, Perseus, LacusCurtius (`http://penelope.uchicago.edu/Thayer/E/`, use http), Livius, ToposText, Attalus.
- Dictionary of Canadian Biography (`http://www.biographi.ca/en/bio/…`), Australian Dictionary of Biography (`adb.anu.edu.au`), Jewish Encyclopedia, Stanford Encyclopedia of Philosophy, Silk Road Seattle (`depts.washington.edu/silkroad/texts/…`), Avalon Project, `history.state.gov`, Miller Center, nobelprize.org, presidential libraries.

Some sites (Britannica, Iranica, Oxford DNB, Founders Online, Te Ara) refuse automated reading. Do not try to get round that. Use another source.
