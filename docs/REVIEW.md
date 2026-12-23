# The disproof pass

Every link is reviewed by someone who did not write it, and whose job is to **break it**.
A link survives only if you fail.

Read docs/RESEARCH.md first for the rule and the grades. Then, for each link:

1. Open the cited page with the evidence tool, using terms you choose yourself as well as the stored ones, and read enough around the passage to understand it.
2. Try to break the claim:
   - Does the passage put both people **in each other's presence, interacting**? Or does it only show a letter, an order, an appointment made at a distance, a shared city, a kinship, or one person writing about the other?
   - Are they the right two people? Watch for namesakes, and for "Caesar", "the emperor", "the king", "the duke".
   - Are the year and place in the source, or at least consistent with it and with where both people were known to be?
   - Is the source reporting it as fact, or as rumour, legend, fiction, a dream, or a later editor's note?
   - Do later historians reject it? Search the web for doubts about anything famous or surprising.
   - Is the source honestly described: right author, right date of writing, right locator? A late source must be `disputed`.
   - Does the explanation say anything the passage does not?
   - Is the grade right? If the passage gives only a relationship that makes contact hard to doubt, it is `near-certain`, not `documented`.
3. For living and recent people, also ask:
   - Were they **in the same room**, or on a video link, or only in the same film, team or event?
   - Is it a proper source, or a fan site, a tabloid, a content farm or a joke?
   - Is it public or professional, neutral, and fair to both people? Remove anything that is rumour or guilt by association. For a child, remove anything beyond a public professional appearance.
   - Is a person marked `living` still alive?
4. Record a verdict, one JSON object per line, in `data/reviews/<prefix>.jsonl`. Every link needs one.

```
{"a":"x","b":"y","verdict":"keep"}
{"a":"x","b":"y","verdict":"change","kind":"grade","set":{"grade":"near-certain"},"why":"The passage gives the marriage but no meeting."}
{"a":"x","b":"y","verdict":"remove","kind":"no-meeting","why":"Ch. 4 describes letters only."}
```

`set` may hold any link fields: start, end, circa, place, grade, source, locator, url, explain, terms.
`kind` names the problem: `no-meeting`, `wrong-person`, `date`, `place`, `grade`, `source`, `overstated`, `legend`, `terms`.
Use `change` when better evidence or wording saves the link, and check that evidence in the same way. Use `remove` when you cannot save it. When in doubt, downgrade or remove.

Do not edit the link files. Do not wave links through: open every page.
