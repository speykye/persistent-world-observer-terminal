import {
  AfterViewInit,
  Component,
  ElementRef,
  ViewChild,
  input,
  output,
  signal,
} from '@angular/core';
import { ExperimentData, TerminalMessage } from '../../core/models/experiment.models';
import { WorldCommandService } from '../../core/services/world-command.service';

@Component({
  selector: 'app-world-shell',
  templateUrl: './world-shell.html',
  styleUrl: './world-shell.scss',
})
export class WorldShell implements AfterViewInit {
  readonly data = input.required<ExperimentData>();
  readonly disconnected = output<void>();
  readonly rebooted = output<void>();

  @ViewChild('commandInput') private commandInput?: ElementRef<HTMLInputElement>;
  @ViewChild('scrollRegion') private scrollRegion?: ElementRef<HTMLElement>;

  readonly inputValue = signal('');
  readonly messages = signal<TerminalMessage[]>([]);
  readonly completionHint = signal('');
  readonly sessionStatus = signal<'connected' | 'disconnected'>('connected');

  private readonly commandHistory: string[] = [];
  private historyIndex = -1;
  private initialized = false;

  constructor(readonly commandService: WorldCommandService) {}

  ngAfterViewInit(): void {
    if (!this.initialized) {
      this.messages.set(this.commandService.welcome(this.data()));
      this.initialized = true;
      queueMicrotask(() => {
        this.focusInput();
        this.scrollToBottom();
      });
    }
  }

  submit(): void {
    if (this.sessionStatus() === 'disconnected') return;
    const value = this.inputValue().trim();
    if (!value) return;

    this.commandHistory.push(value);
    this.historyIndex = this.commandHistory.length;
    const result = this.commandService.execute(value, this.data());
    this.inputValue.set('');
    this.completionHint.set('');

    switch (result.action) {
      case 'clear':
        this.messages.set([]);
        break;
      case 'exit':
        this.messages.update((messages) => [
          ...messages,
          ...result.messages,
          {
            id: Date.now(),
            kind: 'system',
            title: 'OBSERVER SESSION DISCONNECTED',
            description: 'The world is still running. Refresh the page or run reboot to reconnect.',
          },
        ]);
        this.sessionStatus.set('disconnected');
        this.disconnected.emit();
        break;
      case 'reboot':
        this.rebooted.emit();
        return;
      case 'append':
        this.messages.update((messages) => [...messages, ...result.messages]);
        break;
    }

    queueMicrotask(() => {
      this.focusInput();
      this.scrollToBottom();
    });
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.submit();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.navigateHistory(-1);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.navigateHistory(1);
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      this.completeInput();
      return;
    }

    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      this.messages.update((messages) => [
        ...messages,
        { id: Date.now(), kind: 'system', description: '^C output interrupted by observer' },
      ]);
      this.inputValue.set('');
      this.completionHint.set('');
      queueMicrotask(() => this.scrollToBottom());
    }
  }

  updateInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.inputValue.set(value);
    const candidates = this.commandService.completionCandidates(value, this.data());
    this.completionHint.set(candidates.length === 1 && candidates[0] !== value ? candidates[0]! : '');
  }

  runSuggestion(command: string): void {
    this.inputValue.set(command);
    this.submit();
  }

  focusInput(): void {
    if (this.sessionStatus() === 'connected') {
      this.commandInput?.nativeElement.focus();
    }
  }

  formatImportance(value: number | undefined): string {
    if (value === undefined) return '';
    return `${Math.round(value * 100)}%`;
  }

  private navigateHistory(direction: -1 | 1): void {
    if (!this.commandHistory.length) return;
    this.historyIndex = Math.min(
      this.commandHistory.length,
      Math.max(0, this.historyIndex + direction),
    );
    this.inputValue.set(this.commandHistory[this.historyIndex] ?? '');
    this.completionHint.set('');
  }

  private completeInput(): void {
    const candidates = this.commandService.completionCandidates(this.inputValue(), this.data());
    if (candidates.length) {
      this.inputValue.set(candidates[0]!);
      this.completionHint.set(candidates.length > 1 ? `${candidates.length} matches` : '');
    }
  }

  private scrollToBottom(): void {
    const element = this.scrollRegion?.nativeElement;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }
}
