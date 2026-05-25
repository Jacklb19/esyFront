import { Injectable, signal, computed } from '@angular/core';
import { Property } from '../models/property.model';

const RECENT_KEY = 'esy_recently_viewed';
const COMPARE_MAX = 3;
const RECENT_MAX = 5;

@Injectable({ providedIn: 'root' })
export class PropertyHistoryService {
  /** IDs of recently viewed properties (ordered most-recent first) */
  private readonly _recentIds = signal<number[]>(this.loadRecent());

  /** Properties selected for comparison */
  private readonly _compareList = signal<Property[]>([]);

  readonly recentIds = computed(() => this._recentIds());
  readonly compareList = computed(() => this._compareList());
  readonly compareCount = computed(() => this._compareList().length);
  readonly canAddMore = computed(() => this._compareList().length < COMPARE_MAX);

  // ── Recent views ──────────────────────────────────────────────────────────

  trackView(propertyId: number): void {
    const current = this._recentIds().filter((id) => id !== propertyId);
    const updated = [propertyId, ...current].slice(0, RECENT_MAX);
    this._recentIds.set(updated);
    this.persistRecent(updated);
  }

  clearRecent(): void {
    this._recentIds.set([]);
    try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ }
  }

  // ── Comparator ────────────────────────────────────────────────────────────

  isInComparator(propertyId: number): boolean {
    this._compareList(); // subscribe to signal
    return this._compareList().some((p) => p.id === propertyId);
  }

  toggleCompare(property: Property): void {
    const current = this._compareList();
    const exists = current.some((p) => p.id === property.id);
    if (exists) {
      this._compareList.set(current.filter((p) => p.id !== property.id));
    } else if (current.length < COMPARE_MAX) {
      this._compareList.set([...current, property]);
    }
  }

  removeFromComparator(propertyId: number): void {
    this._compareList.set(this._compareList().filter((p) => p.id !== propertyId));
  }

  clearComparator(): void {
    this._compareList.set([]);
  }

  // ── Persistence ───────────────────────────────────────────────────────────

  private loadRecent(): number[] {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw) as number[];
      return Array.isArray(arr) ? arr.slice(0, RECENT_MAX) : [];
    } catch { return []; }
  }

  private persistRecent(ids: number[]): void {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
  }
}
