# Chart Room

A working prototype of a Duolingo-style app for learning the **Nashville Number System** — the number-based chord shorthand used by session and gigging musicians.

The name is the concept: a session chart is written in numbers, and the key can change while the numbers stay put.

## Live app

**https://kyeoldham.github.io/chart-room/**

Pushes to `main` deploy automatically through GitHub Actions (`.github/workflows/deploy-pages.yml`). The Vite `base` is relative, so the same build works at a domain root or under the `/chart-room/` project path.

## Run it

```bash
npm install
npm run dev
```

Open the local URL Vite prints (for example `http://127.0.0.1:5173`).

Other commands:

```bash
npm run typecheck   # TypeScript
npm test            # 54 Vitest tests across 8 files
npm run build       # typecheck + production bundle in dist/
npm run preview     # serve the production build
```

## What is in the prototype

- **Today** — the next lesson, a preview session chart, unit progress, daily goal, streak, XP, and shortcuts to the practice rooms.
- **Lessons** — 4 units × 3 lessons × 5 exercises = **60 exercises**:
  - Unit 1, *Read the Chart* — the 1, the 4 and 5, and the 2m / 3m / 6m colors.
  - Unit 2, *Lock In the Changes* — 1–4–5–1, 1–5–6m–4, and the 1–6m–4–5 turnaround.
  - Unit 3, *Ear to the Numbers* — major vs. minor, hearing the 1/4/5, and naming progressions by ear.
  - Unit 4, *Call the Key* — transposing, slash chords (`1/3`, `5/7`, `4/6`), and a mixed session-ready review.
  - Lessons unlock in order. **Free play** opens every lesson for exploring.
- **Ear Gym** — a 10-question listening session generated from six progression patterns across all eight keys. Replays are unlimited.
- **Chord Lab** — pick any of 8 keys, tap the seven diatonic chord pads to hear and append them to a tape, play the tape back with bar-by-bar highlighting, and load four classic progressions.
- **Lesson player** — three exercise formats (multiple choice, build-a-chart, listen-and-name), four "takes" per run, instant feedback with explanations, retries, a fail/retry path, and a completion screen with XP, first-try accuracy, takes left, and confetti.
- **Persistence** — completed lessons, best scores, XP, streak, Ear Gym log, Free play, and mute preference are saved to `localStorage` under `chartroom.progress.v1`. Use *Reset progress* in the sidebar to clear it.

### Exercise formats

| Kind | What the learner does |
| --- | --- |
| `choice` | Picks one of 2–4 options. May include a bar chart and/or an audio example. |
| `listen` | Hears a generated four-chord loop and names the number progression. |
| `build` | Taps tiles into slots to build a number chart, a chord chart, or the notes of a chord. |

## Audio

All sound is synthesized in the browser with the **Web Audio API** — no audio files or third-party samples, so there is nothing to license for the prototype.

- `src/audio/synth.ts` schedules a warm electric-piano-style voicing (triangle chord tones + sine bass) with a gentle strum.
- Single chords ring for about 1.45 s; two-chord examples step every 0.84 s; four-bar loops step every 0.66 s.
- Audio starts after the first user gesture (starting a session, pressing play, or tapping a pad), which keeps browser autoplay policies happy.
- The speaker button in the top bar mutes/unmutes; while muted, audio examples are disabled and active sound stops.

## Design notes

- **Identity:** a 1970s session-chart-meets-control-room look: midnight navy, warm paper, signal orange, cobalt, mint, and seven functional colors for scale degrees. Caprasimo carries the numerals and headlines; Figtree handles UI copy.
- **Signature element:** the "number strip" — oversized chord numbers with chord names underneath — appears in the Today hero, exercise charts, Chord Lab pads, tape chips, and Ear Gym loops.
- **Accessibility:** semantic buttons, visible focus rings, `aria-pressed` answer states, live feedback regions, progressbar semantics, large tap targets for answers, pads, and primary actions, and a reduced-motion mode. Icons are decorative unless labelled.
- **Responsive:** desktop sidebar at wide widths; sticky top bar, bottom tab bar, and single-column stacked layouts below 1120 px. Verified at 1280 px and 390 px, plus a 768 px tablet pass.

## Project map

```text
src/
  App.tsx                  app shell / view + session routing
  main.tsx                 entry point, font imports
  styles.css               complete design system + responsive rules
  audio/
    synth.ts               Web Audio chord/progression synthesizer
  data/
    curriculum.ts          60 hand-built exercises across 4 units
    earGym.ts               seeded Ear Gym session generator
  hooks/
    useProgress.ts         localStorage-backed progress state
  lib/
    theory.ts              keys, degree definitions, chord lookup
    progress.ts            XP, streaks, daily goal, sanitization
    path.ts                unlocking, next lesson, unit counts
    random.ts              seeded PRNG + hash helpers
  components/
    AppShell.tsx           sidebar, top bar, goal ring, mobile tabs
    TodayView.tsx          dashboard
    LessonsView.tsx        unit path + Free play
    EarGymView.tsx         ear training landing
    ChordLabView.tsx       playable chord board + tape
    SessionPlayer.tsx      exercise engine + completion / fail screens
    ChartCard.tsx          hero session-chart card
    ExerciseChart.tsx      in-question four-bar chart
    BrandMark.tsx          vinyl logo mark
  test/setup.ts
```

Tests live next to the code (`*.test.ts`, `*.test.tsx`) and cover music theory, voicings, every curriculum exercise's structural validity, Ear Gym generation, progress/streak logic, path unlocking, the session engine (perfect run, mistakes, fail/retry, build, listen), and the main app flow.

## Prototype limits / sensible next steps

- **No accounts or backend yet.** Progress is device-local. Supabase/Firebase auth + sync would be the next step for real users.
- **No spaced-repetition scheduler.** Best scores are stored, but missed items are not yet re-queued in future sessions.
- **Audio is synthesized, not recorded.** A real product would likely add recorded backing tracks, instrument-specific voicings, and tempo/feel variations.
- **Content depth.** 60 exercises is enough to validate the loop; a production curriculum would add rhythm/feel, more slash chords, capo/transposition tricks, and 7th chords.
- **No app-store packaging.** It is a responsive web app. A PWA manifest/service worker or Capacitor wrapper would be the path to installable/mobile distribution.
- **Slash-chord questions are text-based**, not yet playable in the Chord Lab.
- **No analytics or experiments**, so retention and lesson difficulty still need real-user validation.
