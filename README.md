# Womentum - Women workout Coach

Guided workouts for iPhone, with a Today view, a timer or a rep counter, and on-screen form cues.

Built with Expo, React Native, and Expo Router.

## Features
- 11-screen onboarding (story, real questions, programme match, what you get, trial) ending on the paywall
- Four 4-week programmes, matched to the onboarding answers; Today greets you by name
- Limited free mode: every welcome workout and the Strength basics programme; everything else with Womentum Pro
- Purchases, paywall and Customer Center through RevenueCat; reminders through OneSignal (after consent)

## Run
```bash
npm ci
npx expo start
```

## Scripts
- `npm run typecheck`
- `npm run lint` (same as typecheck)
- `npm test` (pure logic in `lib/` and `data/`)

Exercise start and end illustrations in `assets/exercise-media-women/` are AI-generated (one two-panel image per move, split into start and end). Exercises without an illustration are hidden from the library. Do not add files under `assets/gifs/`.
