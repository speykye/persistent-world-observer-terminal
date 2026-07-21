import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { BootReport } from '../../core/models/experiment.models';

interface PostLine {
  label: string;
  value: string;
  state: 'ok' | 'warning' | 'error' | 'info';
}

@Component({
  selector: 'app-boot-screen',
  templateUrl: './boot-screen.html',
  styleUrl: './boot-screen.scss',
  host: {
    '(document:keydown.enter)': 'continueIfReady()',
    '(document:keydown.escape)': 'skip()',
  },
})
export class BootScreen implements OnInit {
  readonly report = input.required<BootReport>();
  readonly completed = output<void>();

  private readonly destroyRef = inject(DestroyRef);
  private timer: ReturnType<typeof setInterval> | undefined;

  readonly visibleCount = signal(0);
  readonly ready = signal(false);
  readonly failed = computed(() => this.report().integrity !== 'VERIFIED');
  readonly postLines = computed<PostLine[]>(() => {
    const report = this.report();
    return [
      { label: 'Loading axiom core', value: report.ruleVersion, state: 'ok' },
      { label: 'Detecting world branch', value: report.branchId, state: 'ok' },
      { label: 'Reading event stream', value: `${report.eventCount} EVENTS`, state: 'ok' },
      { label: 'Reading snapshot chain', value: `${report.snapshotCount} SNAPSHOTS`, state: 'ok' },
      { label: 'Snapshot checksum', value: report.snapshotHash === report.rebuiltHash ? 'MATCHED' : 'MISMATCH', state: report.snapshotHash === report.rebuiltHash ? 'ok' : 'error' },
      { label: 'Replay verification', value: report.replayStatus, state: report.replayStatus === 'MATCHED' ? 'ok' : 'error' },
      { label: 'Identity registry', value: `${report.identityRegistryStatus} / ${report.identityCount}`, state: report.identityRegistryStatus === 'OK' ? 'ok' : 'error' },
      { label: 'Archive write protection', value: report.archiveWriteProtection, state: report.archiveWriteProtection === 'ENABLED' ? 'ok' : 'warning' },
      { label: 'Observer interface', value: report.runtimeStatus, state: report.runtimeStatus === 'READY' ? 'ok' : 'warning' },
    ];
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopTimer());
  }

  ngOnInit(): void {
    this.startPost();
  }

  skip(): void {
    this.stopTimer();
    this.visibleCount.set(this.postLines().length);
    this.ready.set(true);
  }

  continueIfReady(): void {
    if (this.ready() && !this.failed()) {
      this.completed.emit();
    }
  }

  private startPost(): void {
    this.stopTimer();
    this.visibleCount.set(0);
    this.ready.set(false);
    this.timer = setInterval(() => {
      const next = this.visibleCount() + 1;
      this.visibleCount.set(next);
      if (next >= this.postLines().length) {
        this.stopTimer();
        setTimeout(() => this.ready.set(true), 280);
      }
    }, 185);
  }

  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
}
