import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, shareReplay } from 'rxjs';
import {
  ActorView,
  BootReport,
  EntityDetail,
  EventDetail,
  ExperimentData,
  ExperimentManifest,
  FeedItem,
  PerspectiveComparison,
  WorldBrief,
  WorldEvent,
} from '../models/experiment.models';

@Injectable({ providedIn: 'root' })
export class ExperimentDataService {
  private readonly http = inject(HttpClient);
  private readonly basePath = 'experiment-01';

  readonly data$: Observable<ExperimentData> = forkJoin({
    manifest: this.get<ExperimentManifest>('manifest.json'),
    bootReport: this.get<BootReport>('boot-report.json'),
    brief: this.get<WorldBrief>('brief.json'),
    feed: this.get<FeedItem[]>('feed.json'),
    eventDetail: this.get<EventDetail>('event-key.json'),
    comparison: this.get<PerspectiveComparison>('comparison-luna-echo.json'),
    luna: this.get<EntityDetail>('entity-luna.json'),
    echo: this.get<EntityDetail>('entity-echo.json'),
    actorViews: this.get<Record<string, ActorView>>('actor-views.json'),
    eventStream: this.get<WorldEvent[]>('event-stream.json'),
  }).pipe(
    map(({ luna, echo, ...data }) => ({
      ...data,
      entities: {
        Luna: luna,
        Echo: echo,
      },
    })),
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  private get<T>(filename: string): Observable<T> {
    return this.http.get<T>(`${this.basePath}/${filename}`);
  }
}
