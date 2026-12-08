---
name: honeyhum-daily
description: Make the daily HoneyHum nursery-rhyme YouTube uploads for free - 2 new 3D sing-along songs (classic public-domain rhymes or originals) added to the song library, a vertical Short of each, and a ~30-minute compilation with chapters and thumbnail, hosted on the honeyhum-media GitHub repo and scheduled on YouTube through Uplika. Use for the daily scheduled run or when the owner asks for new HoneyHum songs or videos.
---

# HoneyHum daily nursery-rhyme video

Channel: **HoneyHum** (new kids' channel, CoComelon-style). Original recurring family: toddler **Pip** (blue tee, curl
of hair), big sister **Posy** (pink dress, pigtails), **Mummy**, **Daddy** and puppy **Biscuit**, plus a friendly
**Star** and farm animals. Audience: babies to 5-year-olds. Every video is **made for kids**.

Every day: **2 new songs** go into the library, **3 vertical Shorts** are published (one per new song + one from an
older song that has no Short yet; if none is left, a third new song's or the most-watched song's), and one
**~30-minute compilation** (today's 2 new songs first, then library favourites). Publish times (Europe/Amsterdam):
Shorts 10:30, 13:30, 18:30; compilation 15:30. Before the library holds 28 minutes of songs, see "Bootstrap".

Rules
- Everything is made for free in this workspace with the bundled engine (three.js 3D render, Kokoro voice, Praat
  tuning, GeneralUser GS SoundFont). Never use vidIQ, Higgsfield, ElevenLabs, Artlist or any paid generation tool.
- Songs: only public-domain rhymes (list below) or original songs you write. Never use or imitate copyrighted
  songs ("Baby Shark", "Wheels on the Bus", "I'm a Little Teapot", "You Are My Sunshine", "Five Little Monkeys",
  CoComelon/Pinkfong/Super Simple originals), their characters, names or branding. Never mention CoComelon in
  titles, tags or descriptions.
- Kid-safe: kind, no conflict, nothing scary, no falling/hurting (skip "Humpty Dumpty"'s fall, "Three Blind Mice",
  "Rock-a-bye"'s falling cradle verse, "Oranges and Lemons" ending). No calls to comment; no external links.
- The owner is usually asleep. Do not ask questions; decide, and say what you decided in the final message.
- Keep a task list.

## 0. Is there anything to do?
Publish day = today (Europe/Amsterdam). If Uplika `list_posts` (status scheduled,published; since today) already
shows today's HoneyHum YouTube posts, or `https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/manifest.json`
already has today's date, stop and tell the owner in one line.

## 1. Set up (about 5 minutes)
```bash
mkdir -p /home/claude/hh /home/claude/tts
add_repo: owner ShubhanshuJaiswal, repo honeyhum-media, access push   # tool call, not bash
git clone -q https://github.com/ShubhanshuJaiswal/honeyhum-media /home/claude/hh/repo
# engine: the repo copy is the newest (earlier runs may have added sets); fall back to this skill's copy
[ -d /home/claude/hh/repo/engine ] && cp -r /home/claude/hh/repo/engine /home/claude/hh/ || cp -r <this skill>/engine /home/claude/hh/
[ -d /home/claude/hh/repo/songs ] && cp -r /home/claude/hh/repo/songs /home/claude/hh/ || cp -r <this skill>/songs /home/claude/hh/
cd /home/claude/hh/engine/web && npm i >/dev/null 2>&1
pip install --break-system-packages -q kokoro-onnx praat-parselmouth soundfile && pip install --break-system-packages -q --no-deps tinysoundfont
cd /home/claude/tts && curl -sL -o kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -sL -o voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
curl -sL -o /home/claude/hh/engine/gu.sf2 https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/GeneralUser-GS.sf2
```
If the repo does not exist or add_repo is refused: render the songs anyway, deliver by step 7b, and tell the owner to
create a public empty repo `ShubhanshuJaiswal/honeyhum-media`. Chrome is at /usr/bin/google-chrome. If a download
fails, retry once; if it still fails, stop and tell the owner.

Hosting (GitHub releases are not available to these sessions, so everything is plain git; every file < 100 MB):
- branch `main`: engine/, songs/ (all specs), library.json, history.json, skill/ (a copy of this skill).
- branch `library`: `<id>.mp4` + `<id>.json` + `<id>_thumb.jpg` for every finished song.
- branch `daily`: one commit, replaced each day: compilation.mp4, thumb.jpg, manifest.json.
`library.json` (main) lists the songs: `[{"id","title","duration","kind","sets","added","last_used"}]`.
Download only the songs today's compilation needs: `curl -sL -o /home/claude/hh/library/<id>.mp4 https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/library/<id>.mp4`
(same for `<id>.json`).

## 2. Write today's 2 song specs: /home/claude/hh/songs/<id>.json
Read library.json and history.json first: never repeat a song id; alternate one classic + one original most days;
vary sets and themes. `songs/twinkle-star.json` and `songs/baa-baa-black-sheep.json` are complete examples: copy their
structure, never their words.

```json
{"id": "kebab-id", "title": "Title Case Name", "kind": "classic|original", "tags": ["..."],
 "bpm": 84-120, "transpose": 0, "set": "park", "time": "day|night",
 "cast": ["baby","sis","mom","dad","pup", "+ star / sheep / blacksheep / cow / pig / duck / chick / cat / bunny / frog / horse"],
 "arrangement": {"melody": "glock|music_box|xylophone|marimba|flute|recorder|piano|kalimba|whistle|ocarina|vibes|celesta",
                 "melody2": null|"flute", "chords": "guitar|piano|harp|strings|accordion|banjo",
                 "chord_style": "strum|bounce|arp|block", "bass": "acoustic_bass|tuba|finger_bass", "drums": "soft|pop|march|lullaby|none", "pad": "slow_strings"|null},
 "intro_bars": 2, "intro_chords": "C:4 G:4", "outro_bars": 2, "outro_chords": "C:8", "outro_text": "Yay! ...", "thumb_t": 12.0,
 "sections": [
   {"name": "Verse 1", "set": "bedroom", "time": "night", "place": {"baby": [x, z, yaw]}, "lines": [
      {"lyric": "Twin-kle, twin-kle, lit-tle star,", "notes": "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2", "chords": "C:4 F:2 C:2",
       "singer": "baby", "shot": "medium:baby", "do": {"baby": "point_up", "*": "sway"}}]},
   {"name": "Dance Break", "instrumental": "C:4 F:4 G:4 C:4", "melody": "C5:1 ...", "shot": "orbit", "do": {"*": "dance"}}]}
```
- Lyrics: hyphens split syllables (`lit-tle`); one note per syllable; `R:1` is a rest. Note = name+octave:beats
  (`F#4:.5`). Keep melodies between C4 and A4 (the voices are clearest there); use `transpose` to change key.
  Write numbers with a leading zero in JSON (`0.5`, not `.5`).
- Chords per line must add up to the same beats as its notes. Chords: `C`, `Am`, `G7`, `Fmaj7`, `Dm7`, `Csus4`, `C/E`.
- Singers: baby, sis, mom, dad, star, pup, `all` (whole family), or `baby+mom`. Call-and-response between two
  singers is very CoComelon ("Will you brush your teeth?" / "Yes, I will!").
- Actions (`do`): idle sway dance clap wave wave2 point_up point wonder hug jump spin fly sleep march nod shake
  peekaboo brush wash eat row swim stomp tiptoe cheer; star: sparkle glow twinkle spin; animals/pup: wag jump spin.
  `"*"` = everyone else on stage. Change actions every line; match the words (brush on "brush", jump on "jump").
- Shots: `wide`, `medium:<who>`, `close:<who>`, `low:<who>`, `two:<a>,<b>`, `orbit`, or a set camera
  (bedroom: window; sky: star, fly; farm: barn). Use the toddler's eye level; cut every line; start with a wide,
  favour close-ups on the singer, end each section on `wide` or `orbit`.
- Sets: `bedroom` (day/night: window, bed, rug, toys, lamp), `sky` (night clouds, moon, stars), `park` (grass,
  trees, slide, swings), `farm` (barn, fence, hay). Default `place` comes from the set; override per section.
  You may add ONE new set per day in engine/web/sets.js (e.g. bathroom, kitchen, beach, classroom, garden, road with
  a toy bus) copying the bedroom/park pattern (group, light, anchors, layout, cams, update) - test it with stills
  (step 3) before rendering, and commit the engine back in step 5 so later days can use it.
- Length: 1:45-3:00 per song. Repeat the chorus, add a second verse in another set/time, a dance break, and a
  final "everyone together" verse. Each song should take about 25-45 min to render.

What works (research on CoComelon, Little Baby Bum, Bebefinn, NuNu, Super Simple, Dec 2026)
- A recurring family the kids recognise, gentle repetition, bright colours, low toddler-level camera, no conflict.
- Originals teach a daily-life skill or milestone: bath time, brushing teeth, bedtime, eating vegetables, potty,
  first day at school, sharing, saying sorry, feelings, colours, numbers, shapes, animals, opposites, weather.
  Originals can use a public-domain tune (Twinkle, Frère Jacques, Mulberry Bush, London Bridge, Mary Had a Little
  Lamb, Skip to My Lou, This Old Man, Bingo, Farmer in the Dell, Row Your Boat, Muffin Man) or a new simple melody.
- Classic searchable rhymes give a twist with the family + a learning payoff (NuNu formula: "[known rhyme] [twist] |
  [learning promise] | HoneyHum Nursery Rhymes & Kids Songs").
- Compilations of 30+ minutes, opening with the strongest/most searched song, are the backbone of these channels.

Public-domain classics (safe): Twinkle Twinkle Little Star, Baa Baa Black Sheep, Mary Had a Little Lamb, Old MacDonald
Had a Farm, Row Row Row Your Boat, London Bridge, Hickory Dickory Dock, Itsy Bitsy Spider, Jack and Jill (happy
version), Hey Diddle Diddle, Little Bo Peep, Pat-a-Cake, Hush Little Baby, The Muffin Man, Pop Goes the Weasel,
Farmer in the Dell, Here We Go Round the Mulberry Bush, Frère Jacques / Are You Sleeping, Bingo, Skip to My Lou,
This Old Man, Lavender's Blue, Hot Cross Buns, Rain Rain Go Away, Little Miss Muffet (friendly spider), Jack Be
Nimble, Polly Put the Kettle On, Sing a Song of Sixpence (gentle verses), Ring Around the Rosie, Head Shoulders Knees
and Toes, Yankee Doodle, Ten Little Fingers, Little Jack Horner, Mary Mary Quite Contrary, Old King Cole.

## 3. Check before rendering (each song)
```bash
cd /home/claude/hh/engine && python3 spec.py ../songs/<id>.json web/data/<id>.json   # validates syllables/beats
python3 shoot.py "scene.html?t=data/<id>.json" /home/claude/hh/check/<id>.jpg "renderFrame(3)" "renderFrame(<line 1 + 1s>)" ...
```
Shoot 6-8 moments (title card, each section's first line, a close-up, the dance break, the outro) and look at them
stitched into one sheet: faces visible, nobody blocking the singer, lyric pill readable, nothing black. Fix the spec
(place, shot) and re-check.

## 4. Build (about 1-1.5 h for 2 songs; resumable)
```bash
cd /home/claude/hh/engine && nohup python3 make_song.py ../songs/<id>.json /home/claude/hh/library > /home/claude/hh/<id>.log 2>&1 &
```
Run the two songs one after the other (not in parallel: 2 CPU cores). Poll with `tail -2 <id>.log` every few
minutes from the foreground (a foreground command may wait up to 10 minutes). Rerunning resumes from finished parts.
Output: library/<id>.mp4 (1080p30, AAC) + library/<id>.json.

Then the Shorts (about 15-25 min each), one after the other:
```bash
cd /home/claude/hh/engine && python3 make_short.py ../songs/<id>.json /home/claude/hh/shorts   # -> shorts/<id>-short.mp4, 30-58 s, 1080x1920
```
It keeps the song's first section (and later sections only if they fit whole), with a 1-bar intro, the title card and
a short outro. Check 4 stills of each Short (`shoot.py "scene.html?t=data/<id>-short.json&v=1" ...`): nobody cut off
at the frame edge, lyric pill readable, nothing outside the set. For a backlog song, its spec is in songs/ on main.
Mark `"short": true` for that song in library.json.

Then the compilation. Choose songs: today's 2 new songs first, then library songs by oldest `last_used` (never the
same order as yesterday), until 30:00-33:00 in total. Write /home/claude/hh/plan.json:
```json
{"date": "YYYY-MM-DD", "title": "<title>", "songs": ["new-1", "new-2", "..."],
 "thumb": {"song": "new-1", "t": <thumb_t>, "text": "LINE1\nLINE2"},
 "description": "<2-3 sentences>\n\n{CHAPTERS}\n\nNew nursery rhymes and kids songs every day on HoneyHum!\n#nurseryrhymes #kidssongs #HoneyHum",
 "tags": ["nursery rhymes", "kids songs", "...10-14 tags"]}
```
```bash
cd /home/claude/hh/engine && python3 compile.py ../plan.json /home/claude/hh/library /home/claude/hh/out
```
Output: out/compilation.mp4 (720p tuned for animation, at most 95 MB so GitHub can serve it), out/thumb.jpg, out/manifest.json
(description with chapters filled in). Titles: lead with the strongest song + "& More Nursery Rhymes & Kids Songs |
HoneyHum" (<= 100 characters), or a theme ("Bedtime Songs for Babies | 30 Min | HoneyHum"). Thumbnail text: 1-2 short
uppercase lines from the lead song, never the full title.

Check: duration 28-35 min, size under 95 MB, thumb.jpg under 2 MB, a contact sheet of ~10 frames across the compilation, the thumbnail.

### Bootstrap (library under 28 minutes)
On the first days render the 2 new songs and the 3 Shorts as usual (start with `baa-baa-black-sheep` if it is not in
the library yet; `twinkle-star` is already there and has no Short), publish the Shorts, and skip the compilation. Send the owner the new songs (step 7b
style, one at most if large) and say how many minutes the library has and when the first compilation will go out.

## 5. Host on GitHub
New songs onto `library` without downloading the old ones (partial clone), then drop old history so the repo stays
small:
```bash
cd /home/claude/hh && rm -rf lib && git clone -q --depth 1 --filter=blob:none --no-checkout -b library https://github.com/ShubhanshuJaiswal/honeyhum-media lib
cd lib && git sparse-checkout set --no-cone '/*.json' && git checkout -q library
cp /home/claude/hh/library/<new-id>.mp4 /home/claude/hh/library/<new-id>.json . && cp /home/claude/hh/out/thumb.jpg <new-id>_thumb.jpg  # thumb only for the lead song
git add --sparse -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Add <ids>"
# squash to a single commit that reuses the same tree (no re-upload), so deleted songs' history can be collected
NEW=$(git -c user.name=Claude -c user.email=noreply@anthropic.com commit-tree HEAD^{tree} -m "HoneyHum song library")
git push -f https://github.com/ShubhanshuJaiswal/honeyhum-media $NEW:library
```
Keep at most 60 songs: when over, `git rm --sparse` the songs with the oldest `last_used` (never one added in the last
14 days) before the commit, and drop them from library.json.
Daily branch (orphan, replaced):
```bash
rm -rf /tmp/hhday && mkdir /tmp/hhday && cd /tmp/hhday && git init -q -b daily
cp /home/claude/hh/out/compilation.mp4 /home/claude/hh/out/thumb.jpg /home/claude/hh/out/manifest.json . 2>/dev/null; cp /home/claude/hh/shorts/*-short.mp4 . && git add -A
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "HoneyHum YYYY-MM-DD" && git push -f https://github.com/ShubhanshuJaiswal/honeyhum-media HEAD:daily
curl -sI https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/compilation.mp4 | grep -iE "^HTTP|content-length"   # expect 200 and the file size
```
Then main (normal push, not force): library.json (new songs + `last_used` for every song in today's compilation),
history.json (append `{"date", "title", "songs", "new"}`, keep 60 days), songs/ (today's specs), engine/ (copy back
/home/claude/hh/engine without node_modules, web/data and gu.sf2) and skill/ (this skill's folder). If a push is
refused, go to 7b and say so.

## 6. Schedule on YouTube with Uplika
HoneyHum's YouTube channel is connected in Uplika (account `conn_9dcf28730d7d7ceb`, handle honeyhum-m6f). Never use
Metricool for HoneyHum (Metricool belongs to TinyBlockWorld, blogId 8640985).
1. `list_accounts`: the YouTube account above must be `active` with health `ok` and empty publishMissing; otherwise
   go to 7b and tell the owner to reconnect it at https://uplika.com/dashboard/connections. If the id changed, use
   the YouTube account whose displayName is Honeyhum. `get_quota` for it: YouTube allows 5 posts a day.
2. Media: `media_from_url` with `https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/compilation.mp4` and again with
   `https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/thumb.jpg` (both `aiGenerated: false`: an obvious cartoon, not realistic footage;
   give the thumbnail an altText). Uploading from the workspace with media_presign does not work (the upload host is
   blocked here). If media_from_url fails, retry once after a minute, then go to 7b.
3. `publish` with accountIds [that id], content = the description from manifest.json (YouTube counts 5000 UTF-8
   bytes; check it), mediaIds [video id], scheduledAt = today 15:30 with +01:00 (winter) / +02:00 (summer), and
```json
{"youtube": {"title": "<title, <= 100 chars, no < >>", "privacyStatus": "public", "madeForKids": true,
             "categoryId": "27", "tags": ["..."], "thumbnailMediaId": "<thumb id>", "defaultLanguage": "en",
             "containsSyntheticMedia": false}}
```
   (27 = Education.) The response says `scheduled`; keep its post id for the report. A thumbnail refusal means the
   channel is not verified yet: publish again without thumbnailMediaId and tell the owner to verify the channel at
   youtube.com/verify (also needed for videos over 15 minutes). On any error call `get_help` with the code, and if it
   cannot be fixed in the run, go to 7b.
4. Shorts: for each `<id>-short.mp4`, `media_from_url` with `https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/<id>-short.mp4`
   (aiGenerated false), then `publish` with scheduledAt today 10:30 / 13:30 / 18:30 (+01:00 winter, +02:00 summer)
   and `{"youtube": {"title": "<Song Title> | Sing Along #Shorts", "privacyStatus": "public", "madeForKids": true,
   "categoryId": "27", "tags": [...5-8], "containsSyntheticMedia": false}}` (no thumbnail: YouTube ignores it on
   Shorts). Description: one friendly line about the song, "Full songs every day on HoneyHum!", 3 hashtags incl.
   #shorts #nurseryrhymes. If a slot time has already passed, use the next free hour.
5. Uplika allows 5 YouTube posts a day: 3 Shorts + 1 compilation. Never schedule twice for the same slot; on a
   rerun check `list_posts` first.

## 7. Tell the owner
`SendUserMessage`: today's compilation title and time (or "bootstrap: no compilation yet"), the 3 Shorts with
their times, the 2 new songs (classic/original, sets), library size in songs and
minutes, anything decided or fixed, anything that failed. `SendUserFile` (proactive): thumb.jpg and one new song
(the smaller one) so he can spot-check. He can change or cancel the post in Uplika (https://uplika.com/dashboard) before 15:30.

### 7b. Fallback: manual upload
Send thumb.jpg with `SendUserFile` (proactive, attach) and one message with: the download link of the compilation
(`https://raw.githubusercontent.com/ShubhanshuJaiswal/honeyhum-media/daily/compilation.mp4`; if it is not hosted, send the file itself), title, description (with
chapters), tags, and the upload settings: Audience "Yes, it's made for kids", category Education, altered or
synthetic content "No" (obvious cartoon), publish today 15:30. Say why automatic scheduling did not happen and
what would fix it.
