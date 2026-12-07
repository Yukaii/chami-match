import { computed, ref } from "vue";
import { DEFAULT_DISPLAY_NAME, useGameStore } from "../stores/game";

/**
 * A "your name" field for challenge forms. Players who never picked a name
 * still carry the default ("Player"), which makes leaderboards unreadable,
 * so the field starts empty for them and must be filled before joining.
 * `commit()` saves the name to preferences (the store then syncs it to the
 * current challenge) and returns it for the request payload.
 */
export function useDisplayNameInput() {
  const store = useGameStore();

  const fromPreferences = () => {
    const stored = store.preferences.displayName?.trim() ?? "";
    return stored === DEFAULT_DISPLAY_NAME ? "" : stored;
  };

  const name = ref(fromPreferences());
  const isValid = computed(() => name.value.trim().length > 0);

  /** Re-read the saved name, e.g. when a long-lived form is reopened. */
  function reset(): void {
    name.value = fromPreferences();
  }

  function commit(): string {
    store.updateDisplayName(name.value);
    return store.preferences.displayName;
  }

  return { name, isValid, reset, commit };
}
