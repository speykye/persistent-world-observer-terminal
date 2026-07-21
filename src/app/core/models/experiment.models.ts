export type InformationLayer = 'FACT' | 'VIEW' | 'OBSERVER';

export interface ExperimentManifest {
  experimentId: string;
  ruleVersion: string;
  branchId: string;
  seed: number;
  aiEnabled: boolean;
  keyEventId: string;
  cooperationRequestEventId: string;
  cooperationDecisionEventId: string;
  finalTick: number;
  finalStateHash: string;
  eventHash: string;
  eventCount: number;
  replayMatched: boolean;
  files: Record<string, string>;
}

export interface BootReport {
  firmwareVersion: string;
  worldId: string;
  branchId: string;
  ruleVersion: string;
  currentTick: number;
  eventCount: number;
  snapshotCount: number;
  snapshotHash: string;
  rebuiltHash: string;
  replayStatus: string;
  identityRegistryStatus: string;
  identityCount: number;
  archiveWriteProtection: string;
  archivedIdentityCount: number;
  runtimeStatus: string;
  integrity: string;
}

export interface BriefEntity {
  entityId: string;
  displayName: string;
  lifecycle: string;
  location: string;
  energy: number;
  satiety: number;
}

export interface CognitiveDivergence {
  eventId: string;
  observerId: string;
  missingFacts: string[];
}

export interface WorldBrief {
  worldId: string;
  branchId: string;
  tick: number;
  ruleVersion: string;
  runtimeStatus: string;
  resources: Record<string, number>;
  entities: BriefEntity[];
  significantEvent: {
    eventId: string;
    tick: number;
    type: string;
    summary: string;
    importance: number;
  };
  cognitiveDivergences: CognitiveDivergence[];
  suggestedCommands: string[];
}

export interface Visibility {
  directObservers: string[];
}

export interface FeedItem {
  feedItemId: string;
  layer: InformationLayer;
  eventId: string;
  tick: number;
  type: string;
  actorId: string;
  summary: string;
  importance: number;
  causeRefs: string[];
  visibility: Visibility;
}

export interface WorldEffect {
  path: string;
  op: string;
  value: unknown;
}

export interface WorldEvent {
  eventId: string;
  worldId: string;
  branchId: string;
  tick: number;
  type: string;
  ruleVersion: string;
  causeRefs: string[];
  commandRef: string | null;
  planRef: string | null;
  participants: string[];
  preconditions: Record<string, unknown>;
  outcome: string;
  effects: WorldEffect[];
  visibility: Visibility;
  randomEvidence: unknown;
  importance: number;
  metadata: Record<string, unknown>;
  causalDepth?: number;
}

export interface Observation {
  observationId: string;
  eventId: string;
  observerId: string;
  branchId: string;
  tick: number;
  perceivedFacts: Record<string, unknown>;
  missingFacts: string[];
  visibilityBasis: Record<string, unknown>;
}

export interface Belief {
  beliefId: string;
  ownerId: string;
  branchId: string;
  formedTick: number;
  proposition: string;
  confidence: number;
  sourceObservationIds: string[];
  targetId: string;
  dimension: string;
  valence: number;
  status: string;
}

export interface MemoryRecord {
  memoryId: string;
  ownerId: string;
  branchId: string;
  formedTick: number;
  sourceEventIds: string[];
  sourceObservationIds: string[];
  beliefId: string | null;
  summary: string;
  importance: number;
  active: boolean;
}

export interface EventPerspective {
  observations: Observation[];
  beliefs: Belief[];
}

export interface EventDetail {
  layer: InformationLayer;
  event: WorldEvent;
  summary: string;
  perspectives: Record<string, EventPerspective>;
  aftermath: WorldEvent[];
}

export interface ComparisonSide {
  actorId: string;
  observations: Observation[];
  beliefs: Belief[];
  observedFacts: Array<Record<string, unknown>>;
  missingFacts: string[];
}

export interface PerspectiveComparison {
  eventId: string;
  fact: WorldEvent;
  left: ComparisonSide;
  right: ComparisonSide;
  sharedFactKeys: string[];
  divergentFactKeys: string[];
}

export interface EntityPublicState {
  displayName: string;
  energy: number;
  satiety: number;
  health: number;
  mood: number;
  curiosity: number;
  lifecycle: string;
  knownLocations: string[];
  location: string;
}

export interface IdentityLineage {
  identityId: string;
  subjectId: string;
  parentIdentityId: string | null;
  originSnapshotId: string | null;
  originEventId: string | null;
  branchId: string;
  continuityMode: string;
  lifecycle: string;
}

export interface EntityDetail {
  entityId: string;
  asOfTick: number;
  publicState: EntityPublicState;
  identityLineage: IdentityLineage;
  activeMemories: MemoryRecord[];
  activeBeliefs: Belief[];
  recentEvents: WorldEvent[];
}

export interface ActorView {
  actor_view_id: string;
  actor_id: string;
  branch_id: string;
  tick: number;
  visible_facts: {
    self: Record<string, unknown>;
    facilities: Record<string, number>;
    weather: string;
  };
  known_targets: string[];
  public_resources: Record<string, number>;
  perceived_actors: Record<string, Record<string, unknown>>;
  active_memories: MemoryRecord[];
  active_beliefs: Belief[];
  view_hash: string;
}

export interface ExperimentData {
  manifest: ExperimentManifest;
  bootReport: BootReport;
  brief: WorldBrief;
  feed: FeedItem[];
  eventDetail: EventDetail;
  comparison: PerspectiveComparison;
  entities: Record<string, EntityDetail>;
  actorViews: Record<string, ActorView>;
  eventStream: WorldEvent[];
}

export type TerminalTone = 'normal' | 'muted' | 'success' | 'warning' | 'error' | 'accent';

export interface TerminalLine {
  label?: string;
  value: string;
  tone?: TerminalTone;
  layer?: InformationLayer;
}

export interface TerminalRow {
  id?: string;
  layer?: InformationLayer;
  tick?: number;
  primary: string;
  secondary?: string;
  meta?: string;
  importance?: number;
}

export interface TerminalSection {
  title: string;
  lines?: TerminalLine[];
  rows?: TerminalRow[];
}

export type TerminalMessageKind =
  | 'system'
  | 'command'
  | 'text'
  | 'error'
  | 'brief'
  | 'feed'
  | 'entity'
  | 'event'
  | 'compare'
  | 'help';

export interface TerminalMessage {
  id: number;
  kind: TerminalMessageKind;
  title?: string;
  description?: string;
  command?: string;
  lines?: TerminalLine[];
  rows?: TerminalRow[];
  sections?: TerminalSection[];
  suggestions?: string[];
}

export interface CommandExecutionResult {
  action: 'append' | 'clear' | 'exit' | 'reboot';
  messages: TerminalMessage[];
}
