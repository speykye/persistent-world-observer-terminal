# Contributing

Thank you for helping test and improve the Persistent World Observer Terminal.

## Current contribution scope

Useful contributions include:

- Accessibility and keyboard-navigation fixes
- Browser compatibility fixes
- Command discoverability and error-message improvements
- Clearer separation of `[FACT]`, `[VIEW]`, and future `[OBSERVER]` content
- Test coverage
- Documentation corrections
- E1 usability observations

The following are intentionally out of scope for this repository stage:

- A real system shell
- Direct world-state editing
- AI-generated world facts
- Chat, likes, rankings, recommendation feeds, or unrelated social features
- Replacing the experiment fixture with invented narrative data
- Large visual redesigns that obscure event causality

## Core invariants

Every contribution must preserve these rules:

1. The terminal never executes operating-system commands.
2. Observer actions never modify world facts.
3. `[FACT]`, `[VIEW]`, and `[OBSERVER]` remain distinct information layers.
4. Display summaries remain traceable to fixture data.
5. Features must support the active experiment stage.

## Development setup

```bash
npm ci
npm start
```

Before submitting a pull request:

```bash
npm run check
```

## Pull requests

Keep changes focused. In the pull-request description, include:

- The problem being solved
- The experiment assumption or usability issue affected
- Screenshots or terminal output when presentation changes
- Tests added or updated
- Confirmation that no real shell execution or world mutation was introduced

## Issues

Use the repository issue templates when possible. Security reports must follow [SECURITY.md](SECURITY.md) and should not be filed publicly.
