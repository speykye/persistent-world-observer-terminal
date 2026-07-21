import { ExperimentData } from '../models/experiment.models';
import { WorldCommandService } from './world-command.service';

function createExperimentData(): ExperimentData {
  return {
    manifest: {
      experimentId: 'experiment-01',
      ruleVersion: 'rules-0.5-exp01',
      branchId: 'main',
      seed: 41,
      aiEnabled: false,
      keyEventId: 'main-K000002',
      cooperationRequestEventId: 'main-K000008',
      cooperationDecisionEventId: 'main-K000012',
      finalTick: 3,
      finalStateHash: 'state-hash',
      eventHash: 'event-hash',
      eventCount: 12,
      replayMatched: true,
      files: {},
    },
    bootReport: {
      firmwareVersion: '0.5',
      worldId: 'PW-EXPERIMENT-01',
      branchId: 'main',
      ruleVersion: 'rules-0.5-exp01',
      currentTick: 3,
      eventCount: 12,
      snapshotCount: 4,
      snapshotHash: 'state-hash',
      rebuiltHash: 'state-hash',
      replayStatus: 'MATCHED',
      identityRegistryStatus: 'OK',
      identityCount: 3,
      archiveWriteProtection: 'ENABLED',
      archivedIdentityCount: 0,
      runtimeStatus: 'READY',
      integrity: 'VERIFIED',
    },
    brief: {
      worldId: 'PW-EXPERIMENT-01',
      branchId: 'main',
      tick: 3,
      ruleVersion: 'rules-0.5-exp01',
      runtimeStatus: 'READY',
      resources: { food: 0 },
      entities: [
        {
          entityId: 'Luna',
          displayName: 'Luna',
          lifecycle: 'ACTIVE',
          location: 'habitat-a',
          energy: 70,
          satiety: 60,
        },
        {
          entityId: 'Echo',
          displayName: 'Echo',
          lifecycle: 'ACTIVE',
          location: 'storage',
          energy: 40,
          satiety: 50,
        },
      ],
      significantEvent: {
        eventId: 'main-K000002',
        tick: 1,
        type: 'resource.consume',
        summary: 'Echo consumed the final food unit.',
        importance: 0.9,
      },
      cognitiveDivergences: [
        {
          eventId: 'main-K000002',
          observerId: 'Luna',
          missingFacts: ['echo.health'],
        },
      ],
      suggestedCommands: ['event main-K000002'],
    },
    feed: [],
    eventDetail: {
      layer: 'FACT',
      event: {
        eventId: 'main-K000002',
        worldId: 'PW-EXPERIMENT-01',
        branchId: 'main',
        tick: 1,
        type: 'resource.consume',
        ruleVersion: 'rules-0.5-exp01',
        causeRefs: [],
        commandRef: null,
        planRef: null,
        participants: ['Echo'],
        preconditions: {},
        outcome: 'success',
        effects: [],
        visibility: { directObservers: ['Luna', 'Echo'] },
        randomEvidence: null,
        importance: 0.9,
        metadata: {},
      },
      summary: 'Echo consumed the final food unit.',
      perspectives: {},
      aftermath: [],
    },
    comparison: {
      eventId: 'main-K000002',
      fact: {
        eventId: 'main-K000002',
        worldId: 'PW-EXPERIMENT-01',
        branchId: 'main',
        tick: 1,
        type: 'resource.consume',
        ruleVersion: 'rules-0.5-exp01',
        causeRefs: [],
        commandRef: null,
        planRef: null,
        participants: ['Echo'],
        preconditions: {},
        outcome: 'success',
        effects: [],
        visibility: { directObservers: ['Luna', 'Echo'] },
        randomEvidence: null,
        importance: 0.9,
        metadata: {},
      },
      left: {
        actorId: 'Luna',
        observations: [],
        beliefs: [],
        observedFacts: [],
        missingFacts: ['echo.health'],
      },
      right: {
        actorId: 'Echo',
        observations: [],
        beliefs: [],
        observedFacts: [],
        missingFacts: [],
      },
      sharedFactKeys: [],
      divergentFactKeys: ['echo.health'],
    },
    entities: {},
    actorViews: {},
    eventStream: [],
  };
}

describe('WorldCommandService', () => {
  const data = createExperimentData();
  let service: WorldCommandService;

  beforeEach(() => {
    service = new WorldCommandService();
  });

  it('returns no output for an empty command', () => {
    expect(service.execute('   ', data)).toEqual({ action: 'append', messages: [] });
  });

  it('keeps the shell read-only and exposes the expected command set', () => {
    expect(service.commandNames).toContain('brief');
    expect(service.commandNames).not.toContain('set' as never);
    expect(service.commandNames).not.toContain('exec' as never);
  });

  it('suggests the closest controlled command for a typo', () => {
    const result = service.execute('breif', data);
    expect(result.action).toBe('append');
    expect(result.messages.at(-1)?.suggestions).toContain('brief');
  });

  it('completes known entity commands', () => {
    expect(service.completionCandidates('entity l', data)).toEqual(['entity luna']);
  });

  it('renders a world brief from typed experiment data', () => {
    const result = service.execute('brief', data);
    expect(result.action).toBe('append');
    expect(result.messages.at(-1)?.title).toBe('WORLD BRIEF — TICK 3');
  });
});
