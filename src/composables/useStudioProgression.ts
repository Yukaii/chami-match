// Reactive studio progression (Painter Rank, Daily Ritual, 12 Studio Stamps)
// derived from the store's history.
import { computed } from "vue";
import { useGameStore } from "../stores/game";
import { computeStudioStats } from "../utils/progression";

export function useStudioProgression() {
  const store = useGameStore();
  const stats = computed(() => computeStudioStats(store.history));
  return {
    stats,
    rank: computed(() => stats.value.rank),
    daily: computed(() => stats.value.daily),
    achievements: computed(() => stats.value.achievements),
    unlockedCount: computed(() => stats.value.unlockedCount),
    totalAchievements: computed(() => stats.value.achievements.length),
  };
}
