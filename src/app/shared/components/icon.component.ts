import { Component, Input } from '@angular/core';

export type IconName =
  | 'search'
  | 'view'
  | 'edit'
  | 'delete'
  | 'bell'
  | 'help'
  | 'dashboard'
  | 'properties'
  | 'contracts'
  | 'payments'
  | 'maintenance'
  | 'users'
  | 'reports'
  | 'profile'
  | 'plus'
  | 'logout'
  | 'settings'
  | 'chevron-right'
  | 'mail'
  | 'lock'
  | 'arrow-right'
  | 'close'
  | 'filter'
  | 'heart'
  | 'heart-filled';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      class="esy-icon"
      [class.esy-icon--sm]="size === 'sm'"
      [class.esy-icon--md]="size === 'md'"
      [attr.width]="dimension"
      [attr.height]="dimension"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name) {
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" />
        }
        @case ('view') {
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="2.5" />
        }
        @case ('edit') {
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
        }
        @case ('delete') {
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M10 11v6M14 11v6" />
          <path d="M5 6l1 14h12l1-14" />
        }
        @case ('bell') {
          <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
          <path d="M13.7 21a2 2 0 01-3.4 0" />
        }
        @case ('help') {
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 014.8 1c0 1.5-2.3 1.7-2.3 3.2" />
          <circle cx="12" cy="17" r="0.5" fill="currentColor" stroke="none" />
        }
        @case ('dashboard') {
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        }
        @case ('properties') {
          <path d="M3 10.5L12 4l9 6.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />
        }
        @case ('contracts') {
          <path d="M6 4h9l5 5v11a1 1 0 01-1 1H6a1 1 0 01-1-1V5a1 1 0 011-1z" />
          <path d="M15 4v5h5" />
        }
        @case ('payments') {
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        }
        @case ('maintenance') {
          <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2 2 0 01-2.83 0l-.8-.8a2 2 0 010-2.83l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
        }
        @case ('users') {
          <circle cx="9" cy="8" r="3" />
          <path d="M2 20c1.5-3 4.5-5 7-5s5.5 2 7 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M15 20c.8-1.5 2.2-2.5 4-2.5" />
        }
        @case ('reports') {
          <path d="M4 20V10M10 20V4M16 20v-6M22 20H2" />
        }
        @case ('profile') {
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.8-4 5.2-6 8-6s6.2 2 8 6" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('logout') {
          <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        }
        @case ('settings') {
          <circle cx="12" cy="12" r="3" />
          <path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
          />
        }
        @case ('chevron-right') {
          <path d="M9 6l6 6-6 6" />
        }
        @case ('mail') {
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        }
        @case ('lock') {
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 118 0v3" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14M13 6l6 6-6 6" />
        }
        @case ('close') {
          <path d="M6 6l12 12M18 6L6 18" />
        }
        @case ('filter') {
          <path d="M4 6h16M7 12h10M10 18h4" />
        }
        @case ('heart') {
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        }
        @case ('heart-filled') {
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="currentColor" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: inherit;
    }
    .esy-icon {
      flex-shrink: 0;
    }
    .esy-icon--sm {
      width: 16px;
      height: 16px;
    }
    .esy-icon--md {
      width: 20px;
      height: 20px;
    }
  `
})
export class IconComponent {
  @Input({ required: true }) name!: IconName;
  @Input() size: 'sm' | 'md' = 'sm';

  get dimension(): number {
    return this.size === 'md' ? 20 : 16;
  }
}
