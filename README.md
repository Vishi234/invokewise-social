# invokewise-social

Daily Instagram content engine for [@invokewise](https://www.instagram.com/invokewise/).
This repo is public on purpose: Instagram's publishing API only fetches media from a public URL,
so rendered images and reels are served straight from this public repo at
`https://raw.githubusercontent.com/Vishi234/invokewise-social/main/media/<date>/...`
(tested 2026-12-14: JPEG carousels and MP4 reels both accepted by the API).

Nothing private goes in this repo: no tokens, no customer data, no app code.

## Layout

| Path | What |
| --- | --- |
| `calendar/plan.md` | Weekly rhythm + topic queue (ticked when used) |
| `calendar/<date>.json` | One day's post spec (format, slides or reel script, caption, story) |
| `templates/` | `slide.html` (carousel 1080×1350 + story 1080×1920), `reel.html` (1080×1920 animation), brand CSS, logo mark |
| `scripts/render.js` | `node scripts/render.js calendar/<date>.json` → `media/<date>/` |
| `media/<date>/` | Rendered `s1.jpg…`, or `reel.mp4` + `cover.jpg`, and `story.jpg` |
| `log.md` | What was published, when, permalink, and later insights |

## Daily run (what the scheduled task does, ~7:15 PM IST)

1. Clone/pull this repo. Read `calendar/plan.md`, the last 14 lines of `log.md`, and insights for
   the last 7 posts (views, reach, saved, shares) via the Instagram connector.
2. Pick today's format and pillar from the weekly rhythm; take the first unticked topic for that
   pillar (or a follow-up on the best performer of the week). Write `calendar/<date>.json`.
3. Rules for copy: Hinglish, short lines, one ask per post, 3 hashtags, no em dashes, no fake
   testimonials or fake real-customer claims (demo data is labelled DEMO), no features that don't
   exist (no GST filing, no payments), CTA "Join Free Beta", link in bio. Product name "Invokewise".
   Language line exactly "Hindi, English ya Hinglish, jaise chahein boliye". Don't market as garment-only.
4. Render, look at the output (contact sheet), fix anything broken, commit + push, then check each raw URL
   returns HTTP 200 (`curl -sI`).
5. Publish: carousel → `instagram_create_carousel_container` with `child_image_urls` + caption, then
   `instagram_post_ig_user_media_publish`. Reel → `instagram_post_ig_user_media` with `media_type=REELS`,
   `video_url`, `cover_url`, caption, `share_to_feed=true`, then publish. Do NOT send `trial_params`: the connected app lacks that
   permission ("Application does not have permission", 2026-12-16). Story → `media_type=STORIES`, `image_url` story.jpg, then publish.
   Video containers take 1-3 minutes to reach `FINISHED` (check `status_code` with `instagram_get_ig_media`) before publishing.
   If a create or publish call errors or times out, list recent media before retrying: a timed-out publish may still
   have gone live. Never publish twice.
6. Append to `log.md`, tick the topic in `plan.md`, push. Report one short line in the project thread.
7. Sundays: add a weekly review (best/worst post and why, what to change) to the thread.

If any step fails, do not post a half-finished piece: report the failure and stop.
