# Front-end Architecture

## Runtime boundary

```text
Synthetic Experiment-01 projections
                ↓ HTTP asset loading
ExperimentDataService
                ↓ typed ExperimentData
App phase controller
        ┌───────┴────────┐
        ↓                ↓
BIOS / POST          World Shell
                         ↓
                 WorldCommandService
                         ↓
                 structured UI messages
```

The application is deliberately read-only. It consumes projections rather than rebuilding world state in the browser.

## Key modules

### `ExperimentDataService`

Loads all Experiment-01 JSON projections and assembles a typed `ExperimentData` object.

### `WorldCommandService`

Parses a small domain command language and returns structured terminal messages. It does not call `eval`, spawn processes, or proxy commands to a server shell.

### `BootScreen`

Displays integrity fields from `boot-report.json` as a BIOS-inspired POST sequence.

### `WorldShell`

Maintains the local observer session, command history, completion state, and structured output.

## Information layers

- `FACT`: committed world events and their direct effects
- `VIEW`: entity observations and beliefs based on locally available information
- `OBSERVER`: reserved for future human notes; not implemented in E1

These layers must not be merged into a single truth representation.

## Fixture boundary

Files in `public/experiment-01/` are synthetic read-only projections. They are public test data, not a database export containing personal information.
