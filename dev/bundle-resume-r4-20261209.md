# Pinball round 4 — AURORALIGHT polish + depth: bundle resume (parent's job)

- Repo: Abkhas/pinball-entry-v6. Head: `38c16c9ba63e5a7c7244035f496b0510c243bbec`
  (main + master pushed, remote tree verified via GitHub API: 40 entries,
  main.ts + game/src/bonus.js + all 4 screenshots present).
- Model: ipnext/avocado-5.17-v2, native in-session (builder session
  d6ee2f33-af46-4c6b-8bf6-96df11867110, verified live via muse.db agent.agents).
  No Jerouter used for code or drafts. Declare --model ipnext/avocado-5.17-v2
  --provider meta at bundle time.
- Fresh kit 168 (tarball sha256 93d875e1c8eb09a87c9416dcdd3e5f29060323e38ea88ac8a477f59bda13a8bc,
  re-downloaded 04:10 WIB 9 Dec, matches header; kit dir
  ~/workspace/kit-fresh/pinball-entry-v6-kit-r4).
- Run-gate on the head: 3x byte-identical (1x self + 2x nobody),
  dossier 901,461 B, sha256 1d172dd706d8d1b80d5b130665a16102c8b974a7e91e52d59d1219435bd0d46f.
- Kit check on the head: 6 passed / 1 failed (transcripts_present only —
  expected, no bundle yet) / 16 skipped / 3 submission-time.
- Playtest (desktop Chrome, dev/playtest-cdp.mjs): 13/13 PASS twice in a row
  (skill shot 25,000, ribbon + glacier rides, orb, WHITEOUT 3 balls, drain to
  game over, 0 page errors). Plus a 3-min soak with random play: 180 s,
  1 restart, max score 342,200, best combo x12, 1 snap hit, 0 page errors.
- New systems, all verified live in desktop Chrome: combo chain (2.5 s window,
  banks chain x 500, feeds aurora charge, x5 milestone steps the multiplier,
  full charge surges it), audited end-of-ball bonus tally (bonus.js, panel
  renders with lines summing exactly), snap bonus (1,000 for a hard flipper
  throw, control case does not pay).
- Proof rebalanced and re-verified: 540,000 exactly (bumpers 370 x 200,
  slings 20 x 100, snap 3 x 1,000, bonus 9,000 x 4 = 36,000).
- Screenshots byte-identical on double capture, all <= 256 KiB; contact-sheet
  shrink test passed.
- Bundle: run the kit bundle step from the parent session (usage rows write
  at turn end; this builder's session is d6ee2f33 — include it plus the
  parent/rolling-loop session in the bundle). Then the parent gates vs FB3
  (bar >= 0.65) and submits ONLY on a decisive win. Do NOT submit from the PC.
  No fee is due from this round (resubmit fee rules are the parent's call).
