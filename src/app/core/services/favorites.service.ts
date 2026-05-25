import { Injectable, signal, computed } from '@angular/core';

const STORAGE_KEY = 'esy_favorites';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly ids = signal<Set<number>>(this.load());

  /** Reactive set of favorited property IDs */
  readonly favoriteIds = computed(() => this.ids());

  isFavorite(propertyId: number): boolean {
    return this.ids().has(propertyId);
  }

  toggle(propertyId: number): void {
    const current = new Set(this.ids());
    if (current.has(propertyId)) {
      current.delete(propertyId);
    } else {
      current.add(propertyId);
    }
    this.ids.set(current);
    this.persist(current);
  }

  count(): number {
    return this.ids().size;
  }

  private load(): Set<number> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw) as number[];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  private persist(ids: Set<number>): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
    } catch {
      // ignore quota errors
    }
  }
}
