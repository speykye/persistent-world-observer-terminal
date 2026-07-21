# Testing Guide

## Automated checks

```bash
npm run check
```

The command runs:

1. English-copy validation
2. Angular unit tests in non-watch mode
3. Production build

## Manual smoke test

Start the application:

```bash
npm start
```

Then verify:

1. POST completes and reports `WORLD INTEGRITY: VERIFIED`.
2. Entering the shell automatically displays the world brief.
3. `feed` shows typed event rows.
4. `event main-K000002` displays the significant fact and aftermath.
5. `compare luna echo main-K000002` displays different information boundaries.
6. `entity luna` and `entity echo` show public projections.
7. An unknown command returns a suggestion instead of breaking the session.
8. `reboot` returns to POST.
9. `exit` disconnects the observer without claiming the world stopped.

## Usability testing

Do not explain the event chain before the test. Record whether the tester can distinguish world fact from entity interpretation and whether the shell helps or obstructs understanding.
