import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ExperimentData } from './core/models/experiment.models';
import { ExperimentDataService } from './core/services/experiment-data.service';
import { BootScreen } from './features/boot-screen/boot-screen';
import { WorldShell } from './features/world-shell/world-shell';

type AppPhase = 'loading' | 'boot' | 'shell' | 'error';

@Component({
  selector: 'app-root',
  imports: [BootScreen, WorldShell],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly dataService = inject(ExperimentDataService);

  readonly phase = signal<AppPhase>('loading');
  readonly data = signal<ExperimentData | null>(null);
  readonly errorMessage = signal('');

  async ngOnInit(): Promise<void> {
    try {
      const data = await firstValueFrom(this.dataService.data$);
      this.data.set(data);
      this.phase.set('boot');
    } catch (error) {
      console.error(error);
      this.errorMessage.set('Failed to load Experiment-01 data. Verify that the public/experiment-01 fixture is complete.');
      this.phase.set('error');
    }
  }

  enterShell(): void {
    this.phase.set('shell');
  }

  reboot(): void {
    this.phase.set('boot');
  }
}
