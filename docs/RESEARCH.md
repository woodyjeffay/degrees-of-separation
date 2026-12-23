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

1. Think of a likely link. Wikipedia and Wikidata may give ideas but are not evidence, except for close ties (see below).
2. Find a named source you can open: ideally the participant's own words, a contemporary history, a diary, or else a scholarly reference work.
3. Open it with the evidence tool and **read the passage**:
   `node scripts/evidence.ts "<url>" "term one" "term two" -w 1200 -n 2`
   For many at once, put `url | term | term` lines in a file: `node scripts/evidence.ts --batch lookups.txt -n 1`
4. Record it only if the passage itself supports presence and interaction. If you cannot find such a passage, drop the link. **Never write from memory. Never invent a citation.**
5. Write one plain sentence, in your own words, that says what happened. Do not copy the source's phrasing.

## Close ties: Wikipedia is enough

For two people whose tie makes meeting obvious, cite one of their English Wikipedia articles. No other source is needed.

- Add `"relation"` to the link: `spouse`, `partner`, `parent`, `sibling`, `grandparent`, `aunt-uncle`, `in-law`, `cousin`, `step-family`, or `colleague`. Use `cousin` only where the article describes them together. Use `colleague` only where the job meant meeting often: a monarch and prime minister, a president and vice-president, bandmates, a comedy duo.
- Still open the article and find the sentence that states the tie. `terms` come from it. The source is `{"title":"<article title>","author":"Wikipedia","kind":"scholarly","written":2026,"url":"https://en.wikipedia.org/wiki/…"}`, one per article, and is shared by every link that uses it.
- Grade `documented` if the article describes them together (a wedding, a shared home, working together). Grade `near-certain` if it states only the tie.
- Dates: a year the article puts them together, or when both were alive and the tie existed.
- Leave the pair out if they may never have met: tiny overlap, a baby and a distant relative, in-laws in different countries, estranged from birth. Teacher and pupil needs the article to say one taught the other.
- Unconfirmed romances are still out, and so is anything that breaks the rules for living people.

## Living and recent people

Everything above applies, and these rules too:

- **In the same room.** A video call, a remote interview or a phone-in is not a meeting. Being in the same film, team, party or awards show is not one either, unless the source shows the two of them together: a scene they shot together, an on-stage handover, a match they played, a conversation.
- **Interviews count** when the host and guest were face to face. A chat show, a panel show or a podcast recorded together is good evidence. Programme notes for a podcast are not enough by themselves: something must show they were in the same place.
- **Only public or professional meetings**, or ones a participant has described publicly. No rumours, no romances the pair have not confirmed, nothing about health, and nothing whose point is an accusation or a crime. If a link would embarrass someone by association, leave it out.
- **Children.** Add nobody under 18 who is not already on your list. For a child on the list, use only their public professional appearances. Never mention home, school, family or location beyond the show or event.
- **Dates.** An anecdote counts only if the source, or another page you cite, pins it to within about 10 years. If someone just says "I met him once", drop it.
- **Photo captions** count when they say the two met, talked or were presented to each other. Standing in the same picture is not enough.
- **Awards**: the person who hands over the prize met the winner. Fellow winners did not, unless the source says so.
- **Working together** face to face counts as documented when the source describes it: co-hosts of a studio show, a double act, a film director and the lead actor, team-mates, opponents in a singles match.
- **Good sources**: the participant's own interview, a broadcaster or newspaper report, an official record (White House, royal, parliamentary or UN archives, a prize or sports body), a museum or oral history archive.
- **Not sources**: partisan or low-reliability outlets (GB News, Fox News opinion, the Sun, Mail, Express, Mirror, New York Post, Hello), Wikipedia (except for close ties), fan wikis, IMDb, Know Your Meme, gossip sites, tabloids, content farms, AI-written pages, or social media posts by third parties.
- A news report from the time is `primary`. A later profile, history or biography is `scholarly`. `written` is the year it was published.
- `role` describes what they are known for, neutrally.

## Files

Only edit files that start with your own cluster prefix. One JSON object per line.

`data/people/<prefix>.jsonl`
`{"id":"matteo-ricci","name":"Matteo Ricci","wiki":"Matteo Ricci","born":1552,"died":1610,"region":"East Asia","role":"Jesuit missionary in China"}`

- `wiki` is the exact English Wikipedia title, used only to cross-check dates.
- BC years are negative. Add `"bornCirca":true` or `"diedCirca":true` for estimates, and choose the earliest plausible birth and latest plausible death.
- For someone still alive, leave out `died` and add `"living":true`. Check that they are still alive: news moves faster than memory.
- `region` is one of: Europe, North Africa, Sub-Saharan Africa, West Asia, Central Asia, South Asia, Southeast Asia, East Asia, Oceania, North America, Latin America. Use where they mainly belonged.
- `role` is a few plain words, in sentence case.
- Reuse ids that already exist: `grep -h '"id"' data/people/*.jsonl`.

`data/sources/<prefix>.jsonl`
`{"id":"41-ricci-journals","title":"China in the Sixteenth Century","author":"Matteo Ricci, translated by L. J. Gallagher","kind":"primary","written":1615,"url":"https://…"}`

Copy a source's `title` exactly from the page or title page, in its own language. Never describe the page instead: a made-up title is a made-up citation.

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

For the 20th and 21st centuries, these also open: CBS News, PBS (`www.pbs.org`), The Independent, Evening Standard, Irish Times, Times of India, South China Morning Post, Straits Times, Korea Herald, Premium Times, Channels TV, VOA, RFE/RL, Los Angeles Times, Smithsonian Magazine, Chortle (UK comedy), Time Out, Interview Magazine, Grammy.com, Rock Hall, NBC Insider (`www.nbc.com/nbc-insider`), Television Academy interviews (`interviews.televisionacademy.com`), Academy of Achievement (`achievement.org`), Formula1.com, Goal, Sky Sports, WTA, MLB, NHL, and the archived White House sites (`obamawhitehouse.archives.gov`, `bidenwhitehouse.archives.gov`, `trumpwhitehouse.archives.gov`, `georgewbush-whitehouse.archives.gov`), `2009-2017.state.gov`, `en.kremlin.ru`, `www.royal.uk`, `www.un.org`, `www.gov.uk`.

Also tried and open: Obama and Biden White House archives, `media.un.org`, `dalailama.com` (its "Dignitaries Met" pages list names, places and dates), RTÉ, KQED, Salon, Gulf News, Express Tribune, Big Issue, WhatsOnStage, TV Guide, Sports Illustrated, National Geographic, History.com, South African History Online. TIME mostly refuses.

WebSearch's written summaries mix up dates and people. Trust only the page you open. Pick `terms` from the sentence that shows the contact, never from a headline or menu.

The evidence tool obeys each site's robots.txt. If it says `BLOCKED` or returns 403, that site does not want us (BBC, CNN, Guardian, New York Times, AP, NPR, Variety, Rolling Stone, Britannica, Iranica, Oxford DNB and others). Do not get round it with another tool, a mirror, a cache or an archive copy, and do not cite it from a search snippet. Use another source. The same goes for a page that itself bans AI tools.
