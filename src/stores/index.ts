import { useGameStore } from "./game";

/**
 * Initialize all stores that require initialization
 */
export function initializeStores(): void {
  const gameStore = useGameStore();
  gameStore.initStore();
}
