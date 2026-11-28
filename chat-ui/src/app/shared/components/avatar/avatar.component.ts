import { Component, computed, input } from '@angular/core';
import { getAvatarColor, getInitials } from '../../../core/utils/media.utils';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <div
      class="avatar"
      [class.avatar--sm]="size() === 'sm'"
      [class.avatar--lg]="size() === 'lg'"
      [style.background-color]="bgColor()"
      [attr.aria-label]="name()"
    >
      <span>{{ initials() }}</span>
      @if (showStatus()) {
        <span
          class="status-dot"
          [class.status-dot--online]="online()"
          [title]="online() ? 'Online' : 'Offline'"
        ></span>
      }
    </div>
  `,
  styles: `
    .avatar {
      position: relative;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      color: #fff;
      font-weight: 600;
      font-size: 0.95rem;
      letter-spacing: 0.02em;
      flex-shrink: 0;
      user-select: none;
    }

    .avatar--sm {
      width: 36px;
      height: 36px;
      font-size: 0.8rem;
    }

    .avatar--lg {
      width: 48px;
      height: 48px;
      font-size: 1.05rem;
    }

    .status-dot {
      position: absolute;
      right: 1px;
      bottom: 1px;
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background-color: var(--text-muted);
      border: 2px solid var(--bg-panel);
    }

    .status-dot--online {
      background-color: var(--accent-primary);
    }
  `,
})
export class AvatarComponent {
  readonly name = input<string>('');
  readonly seed = input<string>('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly online = input<boolean | null>(null);

  protected readonly initials = computed(() => getInitials(this.name()));
  protected readonly bgColor = computed(() => getAvatarColor(this.seed() || this.name()));
  protected readonly showStatus = computed(() => this.online() !== null);
}
