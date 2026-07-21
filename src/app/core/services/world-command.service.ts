import { Injectable } from '@angular/core';
import {
  CommandExecutionResult,
  ComparisonSide,
  EntityDetail,
  ExperimentData,
  FeedItem,
  InformationLayer,
  TerminalLine,
  TerminalMessage,
  TerminalRow,
  TerminalSection,
  WorldEvent,
} from '../models/experiment.models';

interface ParsedCommand {
  name: string;
  args: string[];
}

@Injectable({ providedIn: 'root' })
export class WorldCommandService {
  readonly commandNames = [
    'help',
    'brief',
    'feed',
    'entity',
    'event',
    'compare',
    'status',
    'clear',
    'reboot',
    'exit',
  ] as const;

  private messageId = 0;

  execute(rawCommand: string, data: ExperimentData): CommandExecutionResult {
    const parsed = this.parse(rawCommand);
    const commandMessage = this.message('command', { command: rawCommand.trim() });

    if (!parsed.name) {
      return { action: 'append', messages: [] };
    }

    switch (parsed.name) {
      case 'help':
        return this.append(commandMessage, this.help(parsed.args[0]));
      case 'brief':
      case 'status':
        return this.append(commandMessage, this.brief(data));
      case 'feed':
        return this.append(commandMessage, this.feed(data.feed));
      case 'entity':
        return this.append(commandMessage, this.entity(parsed.args[0], data));
      case 'event':
        return this.append(commandMessage, this.event(parsed.args[0], data));
      case 'compare':
        return this.append(commandMessage, this.compare(parsed.args, data));
      case 'clear':
        return { action: 'clear', messages: [] };
      case 'reboot':
        return { action: 'reboot', messages: [commandMessage] };
      case 'exit':
        return { action: 'exit', messages: [commandMessage] };
      default:
        return this.append(commandMessage, this.unknown(parsed.name));
    }
  }

  welcome(data: ExperimentData): TerminalMessage[] {
    return [
      this.message('system', {
        title: 'Persistent World Observer Shell 0.1',
        description: `Kernel ${data.bootReport.firmwareVersion} · ${data.bootReport.worldId}/${data.bootReport.branchId}`,
        lines: [
          { label: 'Rule version', value: data.bootReport.ruleVersion },
          { label: 'Observer mode', value: 'READ ONLY', tone: 'warning' },
          { label: 'World integrity', value: data.bootReport.integrity, tone: 'success' },
          { value: 'Type help to list commands. The brief command has been run automatically.', tone: 'muted' },
        ],
      }),
      this.brief(data),
    ];
  }

  completionCandidates(input: string, data: ExperimentData): string[] {
    const normalized = input.trimStart();
    const parts = normalized.split(/\s+/);

    if (parts.length <= 1) {
      return this.commandNames.filter((name) => name.startsWith(parts[0]?.toLowerCase() ?? ''));
    }

    const command = parts[0]?.toLowerCase();
    const current = parts.at(-1)?.toLowerCase() ?? '';

    if (command === 'entity') {
      return data.brief.entities
        .map((entity) => `entity ${entity.entityId.toLowerCase()}`)
        .filter((value) => value.startsWith(normalized.toLowerCase()));
    }

    if (command === 'event') {
      return data.eventStream
        .map((event) => `event ${event.eventId}`)
        .filter((value) => value.toLowerCase().startsWith(normalized.toLowerCase()))
        .slice(0, 8);
    }

    if (command === 'compare') {
      const base = `compare luna echo ${data.manifest.keyEventId}`;
      return base.includes(current) || base.startsWith(normalized.toLowerCase()) ? [base] : [];
    }

    return [];
  }

  private parse(rawCommand: string): ParsedCommand {
    const tokens = rawCommand.trim().match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
    const [name = '', ...args] = tokens;
    return {
      name: name.toLowerCase(),
      args: args.map((arg) => arg.replace(/^"|"$/g, '')),
    };
  }

  private append(command: TerminalMessage, ...messages: TerminalMessage[]): CommandExecutionResult {
    return { action: 'append', messages: [command, ...messages] };
  }

  private help(command?: string): TerminalMessage {
    const usage: Record<string, { description: string; syntax: string; example: string }> = {
      help: { description: 'List all commands or show help for one command.', syntax: 'help [command]', example: 'help event' },
      brief: { description: 'Show the current world summary, key event, and cognitive divergence.', syntax: 'brief', example: 'brief' },
      feed: { description: 'Show the world event feed ordered by logical tick.', syntax: 'feed', example: 'feed' },
      entity: { description: "Show an entity's public state, memories, beliefs, and recent events.", syntax: 'entity <id>', example: 'entity luna' },
      event: { description: "Show an event's facts, effects, perspectives, and aftermath.", syntax: 'event <eventId>', example: 'event main-K000002' },
      compare: { description: 'Compare what two entities know about the same event.', syntax: 'compare <actorA> <actorB> <eventId>', example: 'compare luna echo main-K000002' },
      status: { description: 'Alias for brief.', syntax: 'status', example: 'status' },
      clear: { description: 'Clear the current terminal output.', syntax: 'clear', example: 'clear' },
      reboot: { description: 'Return to World POST and rerun the startup checks.', syntax: 'reboot', example: 'reboot' },
      exit: { description: 'Disconnect the observer terminal without stopping the world.', syntax: 'exit', example: 'exit' },
    };

    if (command) {
      const item = usage[command.toLowerCase()];
      if (!item) {
        return this.error(`No command named "${command}" was found.`, this.closestCommands(command));
      }
      return this.message('help', {
        title: `HELP — ${command.toLowerCase()}`,
        description: item.description,
        lines: [
          { label: 'Usage', value: item.syntax, tone: 'accent' },
          { label: 'Example', value: item.example },
        ],
      });
    }

    const rows: TerminalRow[] = Object.entries(usage).map(([name, item]) => ({
      id: name,
      primary: name,
      secondary: item.description,
      meta: item.syntax,
    }));

    return this.message('help', {
      title: 'AVAILABLE COMMANDS',
      description: 'Commands separate world-fact queries from observer actions. This build exposes read-only world queries only.',
      rows,
      suggestions: ['brief', 'feed', 'event main-K000002'],
    });
  }

  private brief(data: ExperimentData): TerminalMessage {
    const brief = data.brief;
    const resources = Object.entries(brief.resources).map(([name, value]) => ({
      label: name,
      value: String(value),
    }));
    const entities = brief.entities.map((entity) => ({
      id: entity.entityId,
      primary: `${entity.displayName} · ${entity.lifecycle}`,
      secondary: `Location ${entity.location} · Energy ${entity.energy} · Satiety ${entity.satiety}`,
      meta: `entity ${entity.entityId.toLowerCase()}`,
    }));
    const divergences = brief.cognitiveDivergences.map((item) => ({
      layer: 'VIEW' as InformationLayer,
      id: item.eventId,
      primary: `${item.observerId} has incomplete information`,
      secondary: `Missing: ${item.missingFacts.join(', ')}`,
      meta: item.eventId,
    }));

    return this.message('brief', {
      title: `WORLD BRIEF — TICK ${brief.tick}`,
      description: `${brief.worldId}/${brief.branchId} · ${brief.ruleVersion} · ${brief.runtimeStatus}`,
      sections: [
        { title: 'PUBLIC RESOURCES', lines: resources },
        { title: 'ACTIVE ENTITIES', rows: entities },
        {
          title: 'SIGNIFICANT FACT',
          rows: [
            {
              layer: 'FACT',
              id: brief.significantEvent.eventId,
              tick: brief.significantEvent.tick,
              primary: this.localizeEventType(brief.significantEvent.type),
              secondary: this.localizeSummary(brief.significantEvent.type, brief.significantEvent.summary, 'Echo'),
              importance: brief.significantEvent.importance,
              meta: `event ${brief.significantEvent.eventId}`,
            },
          ],
        },
        { title: 'COGNITIVE DIVERGENCE', rows: divergences },
      ],
      suggestions: [...brief.suggestedCommands, 'compare luna echo main-K000002'],
    });
  }

  private feed(items: FeedItem[]): TerminalMessage {
    const rows = [...items]
      .sort((left, right) => right.tick - left.tick || right.eventId.localeCompare(left.eventId))
      .map((item) => ({
        layer: item.layer,
        id: item.eventId,
        tick: item.tick,
        primary: this.localizeEventType(item.type),
        secondary: this.localizeSummary(item.type, item.summary, item.actorId),
        meta: `${item.actorId} · observers: ${item.visibility.directObservers.join(', ') || 'none'}`,
        importance: item.importance,
      }));

    return this.message('feed', {
      title: 'WORLD EVENT FEED',
      description: 'Events are ordered by logical tick in descending order. FACT is world record; VIEW is an entity perspective.',
      rows,
      suggestions: ['event main-K000002', 'compare luna echo main-K000002'],
    });
  }

  private entity(rawEntityId: string | undefined, data: ExperimentData): TerminalMessage {
    if (!rawEntityId) {
      return this.error('Entity ID is required.', ['entity luna', 'entity echo', 'entity moss']);
    }

    const entityId = this.resolveEntityId(rawEntityId, data);
    if (!entityId) {
      return this.error(`Entity "${rawEntityId}" was not found.`, data.brief.entities.map((entity) => `entity ${entity.entityId.toLowerCase()}`));
    }

    const entity = data.entities[entityId];
    if (entity) {
      return this.entityDetail(entity);
    }

    const briefEntity = data.brief.entities.find((candidate) => candidate.entityId === entityId);
    const actorView = data.actorViews[entityId];
    if (!briefEntity || !actorView) {
      return this.error(`No public projection is available for entity "${entityId}".`);
    }

    const self = actorView.visible_facts.self;
    return this.message('entity', {
      title: `ENTITY — ${entityId.toUpperCase()}`,
      description: `Public ActorView · as of tick ${actorView.tick}`,
      sections: [
        {
          title: 'PUBLIC STATE',
          lines: [
            { label: 'Lifecycle', value: briefEntity.lifecycle, tone: 'success' },
            { label: 'Location', value: briefEntity.location },
            { label: 'Energy', value: String(briefEntity.energy) },
            { label: 'Satiety', value: String(briefEntity.satiety) },
            { label: 'Health', value: this.stringify(self['health']) },
            { label: 'Mood', value: this.stringify(self['mood']) },
          ],
        },
        {
          title: 'ACTOR VIEW BOUNDARY',
          lines: [
            { label: 'View hash', value: actorView.view_hash, tone: 'muted' },
            { label: 'Known targets', value: actorView.known_targets.join(', ') || 'none' },
            { label: 'Active beliefs', value: String(actorView.active_beliefs.length) },
            { label: 'Active memories', value: String(actorView.active_memories.length) },
          ],
        },
      ],
      suggestions: ['feed', `event ${data.manifest.keyEventId}`],
    });
  }

  private entityDetail(entity: EntityDetail): TerminalMessage {
    const state = entity.publicState;
    const memories: TerminalRow[] = entity.activeMemories.map((memory) => ({
      layer: 'VIEW',
      id: memory.memoryId,
      tick: memory.formedTick,
      primary: memory.summary,
      secondary: `importance ${memory.importance.toFixed(2)} · source ${memory.sourceEventIds.join(', ')}`,
    }));
    const beliefs: TerminalRow[] = entity.activeBeliefs.map((belief) => ({
      layer: 'VIEW',
      id: belief.beliefId,
      tick: belief.formedTick,
      primary: belief.proposition,
      secondary: `confidence ${(belief.confidence * 100).toFixed(0)}% · ${belief.dimension} ${belief.valence}`,
    }));
    const recentEvents = entity.recentEvents.slice(-6).reverse().map((event) => this.eventRow(event));

    const sections: TerminalSection[] = [
      {
        title: 'PUBLIC STATE',
        lines: [
          { label: 'Lifecycle', value: state.lifecycle, tone: state.lifecycle === 'Active' ? 'success' : 'warning' },
          { label: 'Location', value: state.location },
          { label: 'Energy / Satiety', value: `${state.energy} / ${state.satiety}` },
          { label: 'Health / Mood', value: `${state.health} / ${state.mood}` },
          { label: 'Curiosity', value: String(state.curiosity) },
          { label: 'Known locations', value: state.knownLocations.join(', ') },
        ],
      },
      {
        title: 'IDENTITY LINEAGE',
        lines: [
          { label: 'Identity', value: entity.identityLineage.identityId },
          { label: 'Subject', value: entity.identityLineage.subjectId },
          { label: 'Branch', value: entity.identityLineage.branchId },
          { label: 'Continuity', value: entity.identityLineage.continuityMode },
        ],
      },
    ];

    if (beliefs.length) {
      sections.push({ title: 'ACTIVE BELIEFS', rows: beliefs });
    }
    if (memories.length) {
      sections.push({ title: 'ACTIVE MEMORIES', rows: memories });
    }
    sections.push({ title: 'RECENT FACTS', rows: recentEvents });

    return this.message('entity', {
      title: `ENTITY — ${entity.entityId.toUpperCase()}`,
      description: `Public projection · as of tick ${entity.asOfTick}`,
      sections,
      suggestions: [`event main-K000002`, 'feed'],
    });
  }

  private event(rawEventId: string | undefined, data: ExperimentData): TerminalMessage {
    if (!rawEventId) {
      return this.error('Event ID is required.', [`event ${data.manifest.keyEventId}`]);
    }

    const event = data.eventStream.find((candidate) => candidate.eventId.toLowerCase() === rawEventId.toLowerCase());
    if (!event) {
      return this.error(`Event "${rawEventId}" was not found.`, [`event ${data.manifest.keyEventId}`, 'feed']);
    }

    const detail = event.eventId === data.eventDetail.event.eventId ? data.eventDetail : undefined;
    const factLines: TerminalLine[] = [
      { label: 'Event ID', value: event.eventId },
      { label: 'Tick / Branch', value: `${event.tick} / ${event.branchId}` },
      { label: 'Type', value: event.type },
      { label: 'Participants', value: event.participants.join(', ') || 'none' },
      { label: 'Outcome', value: this.localizeSummary(event.type, event.outcome, event.participants[0] ?? '') },
      { label: 'Rule version', value: event.ruleVersion },
      { label: 'Causes', value: event.causeRefs.join(', ') || 'genesis / direct rule' },
      { label: 'Observers', value: event.visibility.directObservers.join(', ') || 'none' },
      { label: 'Importance', value: event.importance.toFixed(2) },
    ];
    const effectRows: TerminalRow[] = event.effects.map((effect) => ({
      primary: `${effect.op.toUpperCase()} ${effect.path}`,
      secondary: this.stringify(effect.value),
    }));
    const sections: TerminalSection[] = [
      { title: 'FACT', lines: factLines },
      { title: 'EFFECTS', rows: effectRows },
    ];

    if (detail) {
      for (const [actorId, perspective] of Object.entries(detail.perspectives)) {
        const rows: TerminalRow[] = [
          ...perspective.observations.map((observation) => ({
            layer: 'VIEW' as InformationLayer,
            id: observation.observationId,
            tick: observation.tick,
            primary: `${actorId} observed ${Object.keys(observation.perceivedFacts).join(', ')}`,
            secondary: `missing: ${observation.missingFacts.join(', ') || 'none'}`,
          })),
          ...perspective.beliefs.map((belief) => ({
            layer: 'VIEW' as InformationLayer,
            id: belief.beliefId,
            tick: belief.formedTick,
            primary: belief.proposition,
            secondary: `confidence ${(belief.confidence * 100).toFixed(0)}% · valence ${belief.valence}`,
          })),
        ];
        sections.push({ title: `PERSPECTIVE — ${actorId.toUpperCase()}`, rows });
      }

      sections.push({
        title: 'AFTERMATH',
        rows: detail.aftermath.map((item) => this.eventRow(item)),
      });
    }

    return this.message('event', {
      title: `[FACT] EVENT — ${event.eventId}`,
      description: this.localizeEventType(event.type),
      sections,
      suggestions: event.eventId === data.manifest.keyEventId
        ? [`compare luna echo ${event.eventId}`, 'entity luna', 'entity echo']
        : ['feed'],
    });
  }

  private compare(args: string[], data: ExperimentData): TerminalMessage {
    const actorA = args[0] ?? 'luna';
    const actorB = args[1] ?? 'echo';
    const eventId = args[2] ?? data.manifest.keyEventId;

    if (eventId.toLowerCase() !== data.comparison.eventId.toLowerCase()) {
      return this.error('This fixture provides a full perspective comparison only for the key event.', [
        `compare luna echo ${data.comparison.eventId}`,
      ]);
    }

    const leftRequested = actorA.toLowerCase();
    const rightRequested = actorB.toLowerCase();
    const sourceLeft = data.comparison.left;
    const sourceRight = data.comparison.right;
    let left: ComparisonSide;
    let right: ComparisonSide;

    if (sourceLeft.actorId.toLowerCase() === leftRequested && sourceRight.actorId.toLowerCase() === rightRequested) {
      left = sourceLeft;
      right = sourceRight;
    } else if (sourceRight.actorId.toLowerCase() === leftRequested && sourceLeft.actorId.toLowerCase() === rightRequested) {
      left = sourceRight;
      right = sourceLeft;
    } else {
      return this.error('This comparison currently includes Luna and Echo only.', [
        `compare luna echo ${data.comparison.eventId}`,
      ]);
    }

    const sections: TerminalSection[] = [
      {
        title: 'SHARED FACT KEYS',
        lines: [{ value: data.comparison.sharedFactKeys.join(', '), tone: 'success' }],
      },
      {
        title: 'DIVERGENT FACT KEYS',
        lines: [{ value: data.comparison.divergentFactKeys.join(', '), tone: 'warning' }],
      },
      this.comparisonSection(left),
      this.comparisonSection(right),
    ];

    return this.message('compare', {
      title: `PERSPECTIVE COMPARISON — ${data.comparison.eventId}`,
      description: 'The same FACT can produce different VIEWs because each entity reasons only from the information available to it.',
      sections,
      suggestions: [`event ${data.comparison.eventId}`, `entity ${left.actorId.toLowerCase()}`, `entity ${right.actorId.toLowerCase()}`],
    });
  }

  private comparisonSection(side: ComparisonSide): TerminalSection {
    const factRows: TerminalRow[] = side.observedFacts.map((facts, index) => ({
      layer: 'VIEW',
      id: `${side.actorId}-facts-${index}`,
      primary: Object.entries(facts)
        .map(([key, value]) => `${key}=${this.stringify(value)}`)
        .join(' · '),
      secondary: `missing: ${side.missingFacts.join(', ') || 'none'}`,
    }));
    const beliefRows: TerminalRow[] = side.beliefs.map((belief) => ({
      layer: 'VIEW',
      id: belief.beliefId,
      primary: belief.proposition,
      secondary: `confidence ${(belief.confidence * 100).toFixed(0)}% · ${belief.dimension} ${belief.valence}`,
    }));

    return {
      title: `VIEW — ${side.actorId.toUpperCase()}`,
      rows: [...factRows, ...beliefRows],
    };
  }

  private eventRow(event: WorldEvent): TerminalRow {
    return {
      layer: event.type.startsWith('observation.') || event.type.startsWith('belief.') || event.type.startsWith('memory.') ? 'VIEW' : 'FACT',
      id: event.eventId,
      tick: event.tick,
      primary: this.localizeEventType(event.type),
      secondary: this.localizeSummary(event.type, event.outcome, event.participants[0] ?? ''),
      meta: event.causeRefs.length ? `cause: ${event.causeRefs.join(', ')}` : undefined,
      importance: event.importance,
    };
  }

  private resolveEntityId(raw: string, data: ExperimentData): string | undefined {
    return data.brief.entities.find((entity) => entity.entityId.toLowerCase() === raw.toLowerCase())?.entityId;
  }

  private unknown(command: string): TerminalMessage {
    return this.error(`Unknown command: ${command}`, this.closestCommands(command));
  }

  private closestCommands(command: string): string[] {
    const ranked = [...this.commandNames]
      .map((candidate) => ({ candidate, score: this.distance(command.toLowerCase(), candidate) }))
      .sort((left, right) => left.score - right.score)
      .slice(0, 3)
      .map(({ candidate }) => candidate);
    return ranked;
  }

  private distance(left: string, right: string): number {
    const matrix = Array.from({ length: left.length + 1 }, () => Array<number>(right.length + 1).fill(0));
    for (let row = 0; row <= left.length; row += 1) matrix[row]![0] = row;
    for (let column = 0; column <= right.length; column += 1) matrix[0]![column] = column;

    for (let row = 1; row <= left.length; row += 1) {
      for (let column = 1; column <= right.length; column += 1) {
        const cost = left[row - 1] === right[column - 1] ? 0 : 1;
        matrix[row]![column] = Math.min(
          matrix[row - 1]![column]! + 1,
          matrix[row]![column - 1]! + 1,
          matrix[row - 1]![column - 1]! + cost,
        );
      }
    }
    return matrix[left.length]![right.length]!;
  }

  private error(description: string, suggestions: string[] = []): TerminalMessage {
    return this.message('error', {
      title: 'COMMAND ERROR',
      description,
      suggestions,
    });
  }

  private message(kind: TerminalMessage['kind'], value: Omit<TerminalMessage, 'id' | 'kind'>): TerminalMessage {
    this.messageId += 1;
    return { id: this.messageId, kind, ...value };
  }

  private localizeEventType(type: string): string {
    const labels: Record<string, string> = {
      'system.need_tick': 'Baseline needs update',
      'action.eat': 'Food consumed',
      'observation.recorded': 'Partial observation recorded',
      'belief.formed': 'Belief formed',
      'memory.formed': 'Memory formed',
      'action.request_cooperation': 'Cooperation requested',
      'action.decline_cooperation': 'Cooperation declined',
      'action.accept_cooperation': 'Cooperation accepted',
      'action.gather_food': 'Food gathered',
    };
    return labels[type] ?? type;
  }

  private localizeSummary(type: string, summary: string, actorId: string): string {
    const labels: Record<string, string> = {
      'system.need_tick': 'Active entities consumed baseline energy and satiety.',
      'action.eat': `${actorId || 'Entity'} consumed 1 unit of food.`,
      'observation.recorded': `${actorId || 'Entity'} formed a partial observation of the key event.`,
      'belief.formed': `${actorId || 'Entity'} formed a new belief: ${summary}`,
      'memory.formed': `${actorId || 'Entity'} retained a memory derived from fact and observation.`,
      'action.request_cooperation': `${actorId || 'Entity'} requested cooperation.`,
      'action.decline_cooperation': `${actorId || 'Entity'} declined the cooperation request.`,
      'action.accept_cooperation': `${actorId || 'Entity'} accepted the cooperation request.`,
      'action.gather_food': `${actorId || 'Entity'} gathered food.`,
    };
    return labels[type] ?? summary;
  }

  private stringify(value: unknown): string {
    if (value === null) return 'null';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return JSON.stringify(value);
  }
}
