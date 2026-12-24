# WaterfordPubs.ie daily social post: playbook

This file is read by the scheduled "daily post" task each day. It says what to make and what to write.
The task's own instructions say which accounts may be posted to and how to report; this file never changes those.
Never invent anything: use only the listings from the feed and the handles in `data/pubs.json`.

## A. Get the listings

Run `node tools/render-instagram.mjs --feed`. It prints the next 14 days as JSON:
`{from, events:[{title,venue,date,end_date,time,category,free,tickets,weekly}]}`.
"Tonight" = entries whose `date` equals `from` and that have no `end_date`.
Work out today's weekday in Irish time (Europe/Dublin) from `from`.

- If it is **Friday**, do the weekend round-up in section D instead of sections B and C.
- If tonight's list is **empty** (and it is not Friday), make and post nothing. Report "nothing listed tonight".

## Yearly job: the Six Nations date for the home page countdown

On the first run in **November** each year (and on any run in December or January if it is still missing):
the home page countdown in `index.html` works out its yearly dates by itself, but the Six Nations date changes every year.
Look in the `data-events` list on the `id="cd"` element. If it has no entry for the coming February, look up Ireland's
first match of next year's men's Six Nations on irishrugby.ie or sixnationsrugby.com and add one entry in the same format:
`["the Six Nations","<date and kick-off time in UTC>","The Six Nations is under way. <Home> v <Away> tonight"]`
(write "today" instead of "tonight" for a kick-off before 5pm). Change nothing else in that file, commit and push,
and mention it in the report. If the fixtures are not published yet, say so in the report and try again on the next run.

## B. The image (every day except Friday)

1. Run `node tools/render-instagram.mjs social/out/instagram-today.jpg`.
2. Read the image and check it: text readable, nothing cut off, today's date in Irish time.
   On quiet nights the lower part shows a greeting, a countdown and a "Coming up" list; that is intended.
   If it looks wrong or the render fails, post nothing and report the error.
3. Commit only `social/out/instagram-today.jpg` and push to `main` (see the task's own rules for how to push).
4. Public address: `https://waterfordpubs.ie/social/out/instagram-today.jpg?v=<YYYYMMDD>`.

## C. The caption (every day except Friday)

Line 1, the greeting. Use the weekday:

| Day | Line 1 |
|---|---|
| Monday | Monday, sorted 🍻 Tonight in Waterford |
| Tuesday | Happy Tuesday, Waterford 🍻 Here's tonight |
| Wednesday | Halfway there 🍻 Tonight in Waterford |
| Thursday | Nearly the weekend 🍻 Tonight in Waterford |
| Saturday | Saturday night in Waterford 🍻 |
| Sunday | Easy like Sunday 🍻 Tonight in Waterford |

Line 2: the date, as `<Weekday D Month>`. From 1 to 23 December add ` · <N> sleeps to Christmas`
(N = 25 minus the day of the month). On 24 December add ` · Christmas Eve`.
On 25 December add ` · Happy Christmas`. From 26 to 30 December add ` · <N> sleeps to the New Year`
(N = 32 minus the day of the month, so 6 on the 26th and 2 on the 30th). On 31 December add ` · New Year's Eve`. On 1 January add ` · Happy New Year`. From 2 January add nothing.

**Christmas Day (25 December).** Pubs in Ireland are closed, so nothing is on tonight. Still post:
- Line 1 is `Happy Christmas, Waterford 🎄` (on a Friday: `Happy Christmas, Waterford 🎄 Your weekend, sorted`).
- Add the line `Pubs are closed today for Christmas Day. Back tomorrow for St Stephen's night.`
- On a Friday round-up, leave out the `TONIGHT` heading and start with `ST STEPHEN'S NIGHT` (Saturday), then `SUNDAY`.
- If it is not a Friday, post the St Stephen's Day image (`node tools/render-instagram.mjs social/out/instagram-today.jpg <26 December date>`)
  with up to 5 of that night's listings under the heading `ST STEPHEN'S NIGHT`. This overrides the "empty list, post nothing" rule in section A.
**New Year's Day (1 January).** Line 1 is `Happy New Year, Waterford 🎆` (on a Friday add ` Your weekend, sorted`). Post as normal otherwise.

Then a blank line, then up to 5 lines: `• <title> at <venue>, <time>` (leave the time out if there is none).
Prefer ticketed shows, named acts and trad sessions.

**Tagging (Instagram caption only).** Open `social/handles.json`. It is a list of `"pub name": "handle"`.
Match the listing's venue to a pub name there (the feed's venue may add a room in brackets, e.g.
"The Granville Hotel (Meagher Bar)"; match on the pub). If there is a match, write the venue as
`<venue> (@handle)`. If the pub is not in that file, also check its `ig` value in `data/pubs.json`.
Use only handles found in those two files. Never guess a handle; no match means no tag.

Then a blank line and one question to get replies. Rotate by day of the month so it is not the same every day:
- "Who are you bringing? Tag them 👇"
- "Where's your local? Tell us 👇"
- "Which one are you heading to?"
- "Know a gig we missed? Add it free at waterfordpubs.ie/add-a-gig"

Then the link line:
- Instagram: `Full list for every pub: link in bio`
- Facebook: `Full list for every pub 👉 https://waterfordpubs.ie`

Then the hashtags, such as `#Waterford #WaterfordCity #WhatsOnWaterford #LiveMusicIreland #IrishPubs
#TradSession #PubQuiz`. Use `#Winterval` only until 23 December.
- Instagram: **exactly 5 hashtags, never more** (Instagram refuses a post with more than 5).
- Facebook: 6 to 10 hashtags.

Alt text for the image: `Tonight in Waterford: <the acts and venues listed>`.

Schedule both posts for 17:00 Irish time (post straight away if 17:00 has passed).

## D. Friday: the weekend round-up (a swipeable set of images)

1. Work out the three dates: Friday (`from`), Saturday, Sunday.
2. For each date that has at least one listing (no `end_date`), render an image:
   - `node tools/render-instagram.mjs social/out/weekend-1.jpg <Friday date>`
   - `node tools/render-instagram.mjs social/out/weekend-2.jpg <Saturday date>`
   - `node tools/render-instagram.mjs social/out/weekend-3.jpg <Sunday date>`
   Skip a day with nothing listed. Read each image and check it as in section B.
3. Also copy the Friday image to `social/out/instagram-today.jpg` so that address stays current.
4. Commit only the files in `social/out/` that you made today and push to `main`.
5. Public addresses: `https://waterfordpubs.ie/social/out/weekend-1.jpg?v=<YYYYMMDD>` and so on.
6. Post **one** post per platform with all the images, in order, in `mediaUrls` (a carousel on Instagram,
   a multi-photo post on Facebook). If a platform refuses several images, post the Friday image alone there
   and say so in the report.
7. Caption: line 1 `It's Friday, Waterford 🍻 Your weekend, sorted`; line 2 the date range
   (`Fri D to Sun D Month`, plus the Christmas countdown as in section C); then for each day a heading line
   (`TONIGHT`, `SATURDAY`, `SUNDAY`) with up to 3 lines `• <title> at <venue>, <time>` under it, tagging as in
   section C; then `Swipe for all three nights 👉`; then the link line and hashtags as in section C, adding
   `#WeekendInWaterford`.
8. If only Friday has listings, fall back to sections B and C.

## E. Instagram Story (every day something was posted)

After the feed post is scheduled, also schedule the first image's **story copy** as an Instagram **story**
(`mediaType` "story") for the same time, with no caption. The renderer saves it beside each image as
`<name>-story.jpg` (for example `instagram-today-story.jpg`, `weekend-1-story.jpg`): the whole picture on a
tall 9:16 background, so Instagram does not cut off the sides. Never use the 4:5 feed image itself as a story,
and commit the story copy with the other images. Read it before posting: nothing cut off at either side. If this fails, do not retry and do not treat the
day as failed; mention it in the report.

## F. Report

In the report email, add one line: `Playbook followed: section <B+C or D>, story <scheduled / failed / skipped>`.

One-off check (remove once reported): run `ffmpeg -version` and `python3 -c "import imageio, cv2"` and add a
line `Video tools: ffmpeg <yes/no, first line of output>; imageio/cv2 <yes/no>`. Do not install anything.

Then add a short block headed `Facebook tags`. A separate task on Rory's PC adds a tagged comment after 5pm
for pubs listed in `social/facebook-pages.json`. List each venue in today's caption, one per line, marked
`will be tagged automatically` if it is in that file, or `no Facebook page on file (tag by hand if you like)`
if it is not.
