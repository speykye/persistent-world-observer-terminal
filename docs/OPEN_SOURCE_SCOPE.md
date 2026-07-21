# Open-source Scope

This repository exposes the observer-facing front-end experiment, not the complete Persistent World system.

## Public in this repository

- Angular source code
- Controlled command parser and renderer
- BIOS / POST presentation
- Synthetic Experiment-01 projections
- Tests, CI configuration, and documentation

## Not present

- Python world kernel and rule handlers
- PostgreSQL Event Store
- Persistent Worker and scheduler
- Private administration endpoints
- Internal validation reports and non-public fixtures
- AI integrations

## Why the fixture is included

The fixture lets contributors reproduce the exact E1 interaction without access to the private runtime. It is synthetic and contains no user data.

## Contribution boundary

The public front end must not invent or mutate world facts. New display behavior should consume typed projections and preserve traceability to source event IDs.
