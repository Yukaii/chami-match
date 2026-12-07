import { type RemovableRef, useStorage } from "@vueuse/core";
import { nanoid } from "nanoid";
import { defineStore } from "pinia";
import { v4 as uuidv4 } from "uuid"; // Import uuid
import { watch } from "vue";
import { useChallengeApi } from "../composables/useChallengeApi"; // Import challenge API
import {
  computeStudioStats,
  diffStudioProgression,
} from "../utils/progression";
import {
  countSwatches,
  defaultStorySeen,
  storyUnlockFor,
  type SceneId,
  type StorySeen,
} from "../utils/story";
import {
  computeMissHint,
  computeRoundDelta,
  isStreakMilestone,
} from "../utils/studio";
import type {
  AnyColor,
  ColorMode,
  ColorSpace,
  DisplayHistoryRecord,
  GameModeInfo,
  GameType,
  HistoryRecord,
  JoinedChallenge,
  LegacyHistoryRecord,
  MatTone,
  ModeState,
  Preferences,
  RelativeModeState,
  RoundEvent,
  Session,
  VisionLens,
} from "../types/game";
import type { SubmitAttemptPayload } from "../types/challenge";
import { createGameMode, type GameMode } from "./modes";

/** Name every new player starts with; challenge forms ask to replace it. */
export const DEFAULT_DISPLAY_NAME = "Player";

export interface GameState {
  // Persistent (localStorage via VueUse); Pinia unwraps these refs.
  sessions: RemovableRef<Session[]>;
  preferences: RemovableRef<Preferences>;
  history: RemovableRef<HistoryRecord[]>;
  challengeServerUrl: RemovableRef<string>;
  deviceId: RemovableRef<string>;
  joinedChallenges: RemovableRef<JoinedChallenge[]>;
  /** Story scenes this device has seen (Phase 3 exhibition story). */
  storySeen: RemovableRef<StorySeen>;

  // Session state
  currentSession: Session | null;
  currentChallengeId: string | null;
  currentParticipantId: string | null;
  isServerAvailable: boolean;

  // Game state
  currentRound: number;
  score: number;
  currentGameMode: GameMode | null;

  // UI state
  recordPopupOpen: boolean;
  settingsPopupOpen: boolean;
  aboutPopupOpen: boolean;
  resetPopupOpen: boolean;
  createChallengePopupOpen: boolean;
  challengePopupOpen: boolean;
  leaderboardPopupOpen: boolean;
  settingsMode: "global" | "game";

  // Other state
  lives: number;
  attemptCount: number;
  /** Latest round result for the UI to react to; see `RoundEvent`. */
  lastRoundEvent: RoundEvent | null;

  gameModes: GameModeInfo[];
}

/** Pre-mode history entries lack `id`; see `migrateHistoryRecords`. */
function isLegacyHistoryRecord(record: unknown): record is LegacyHistoryRecord {
  if (typeof record !== "object" || record === null) return false;
  const r = record as Partial<LegacyHistoryRecord> & { id?: unknown };
  // Same condition as before: record?.sessionId && record.round && !record.id
  return Boolean(r.sessionId && r.round && !r.id);
}

function createSession({
  maxLife,
  precision,
  mode,
  gameType,
}: Pick<Session, "maxLife" | "precision" | "mode" | "gameType">): Session {
  return {
    id: nanoid(),
    startedAt: Math.floor(Date.now() / 1000), // UNIX timestamp
    maxLife,
    precision,
    mode,
    gameType,
  };
}

export const useGameStore = defineStore("game", {
  state: (): GameState => ({
    // Persistent storage (using useStorage from VueUse)
    sessions: useStorage<Session[]>("sessions", []),
    preferences: useStorage<Preferences>("preferences", {
      maxLife: 5,
      precision: 10,
      mode: "Color",
      colorSpace: "hsv", // Default color space
      realtimePreview: false,
      gameType: "standard",
      enableConfetti: true,
      lastPlayedGameType: null, // Track the last played game type
      recallTimeout: 5, // Default recall timeout
      displayName: DEFAULT_DISPLAY_NAME,
    }),
    history: useStorage<HistoryRecord[]>("history", []),

    challengeServerUrl: useStorage<string>(
      "challengeServerUrl",
      import.meta.env.VITE_API_BASE_URL || "http://localhost:8787", // Use correct env var or fallback
    ), // Default URL, make it persistent
    deviceId: useStorage<string>("deviceId", uuidv4()), // Generate and store device ID persistently

    // Session state
    currentSession: null,
    currentChallengeId: null, // ID of the active challenge, if any
    currentParticipantId: null, // ID of the current user within the active challenge
    joinedChallenges: useStorage<JoinedChallenge[]>("joinedChallenges", []), // Store { id, name, accessCode }
    storySeen: useStorage<StorySeen>(
      "storySeen",
      defaultStorySeen(),
      undefined,
      {
        mergeDefaults: true,
      },
    ),
    isServerAvailable: false, // Track server availability

    // Game state
    currentRound: 0,
    score: 0,
    currentGameMode: null,

    // UI state
    recordPopupOpen: false,
    settingsPopupOpen: false,
    aboutPopupOpen: false,
    resetPopupOpen: false,
    createChallengePopupOpen: false,
    challengePopupOpen: false, // State for the new challenge popup
    leaderboardPopupOpen: false, // State for leaderboard popup
    settingsMode: "global",

    // Other state
    lives: 5,
    attemptCount: 0,
    lastRoundEvent: null,

    // Moved gameModes here for global access
    gameModes: [
      {
        type: "standard",
        name: "startStandardGame", // Corresponds to i18n key
        color:
          "bg-green-500 dark:bg-green-600 hover:bg-green-600 dark:hover:bg-green-700 border-b-4 border-green-700 dark:border-green-800",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>`,
        route: "/game",
      },
      {
        type: "contextual",
        name: "startContextualGame",
        color:
          "bg-purple-500 dark:bg-purple-600 hover:bg-purple-600 dark:hover:bg-purple-700 border-b-4 border-purple-700 dark:border-purple-800",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>`,
        route: "/context-game",
      },
      {
        type: "relative",
        name: "startRelativeGame",
        color:
          "bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 border-b-4 border-blue-700 dark:border-blue-800",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" /></svg>`,
        route: "/relative-game",
      },
      {
        type: "image",
        name: "startColorGame", // Note: i18n key might need update if specific to image game
        color:
          "bg-amber-500 dark:bg-amber-600 hover:bg-amber-600 dark:hover:bg-amber-700 border-b-4 border-amber-700 dark:border-amber-800",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>`,
        route: "/image-game",
      },
      {
        type: "recall",
        name: "startRecallGame",
        color:
          "bg-pink-500 dark:bg-pink-600 hover:bg-pink-600 dark:hover:bg-pink-700 border-b-4 border-pink-700 dark:border-pink-800",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
        route: "/recall-game",
      },
      {
        type: "mixing",
        name: "startMixingGame",
        color:
          "bg-orange-500 dark:bg-orange-600 hover:bg-orange-600 dark:hover:bg-orange-700 border-b-4 border-orange-700 dark:border-orange-800",
        // Palette with a drop of paint
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3a9 9 0 100 18c1.1 0 1.5-.8 1.5-1.6 0-.9-.6-1.4-.6-2.2 0-.9.7-1.7 1.7-1.7H17a4 4 0 004-4C21 6.6 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></svg>`,
        route: "/mix-game",
      },
    ],
  }),

  getters: {
    // Expose gameModes through getters if preferred, or access directly via store.gameModes
    // gameModesList(state) { return state.gameModes; },

    maxLife(state): number {
      // Override maxLife for contextual and image mode to always be 2
      if (
        state.preferences.gameType === "contextual" ||
        state.preferences.gameType === "image" ||
        state.preferences.gameType === "recall"
      ) {
        return 2;
      }
      return state.preferences.maxLife || 5;
    },
    precision(state): number {
      return state.preferences.precision || 10;
    },
    mode(state): ColorMode {
      return state.preferences.mode || "Color";
    },
    colorSpace(state): ColorSpace {
      return state.preferences.colorSpace || "hsv";
    },
    realtimePreview(state): boolean {
      return state.preferences.realtimePreview || false;
    },
    gameType(state): GameType {
      return state.preferences.gameType || "standard";
    },
    recallTimeout(state): number {
      return state.preferences.recallTimeout || 5;
    },
    // Optional field added by the Paint Studio redesign; preferences saved
    // before it existed don't have it (useStorage doesn't merge defaults).
    matTone(state): MatTone {
      return state.preferences.matTone === "n5" ? "n5" : "n8";
    },
    soundMuted(state): boolean {
      return state.preferences.soundMuted === true;
    },
    visionLens(state): VisionLens {
      const lens = state.preferences.visionLens;
      return lens === "protan" || lens === "deutan" ? lens : "none";
    },

    // Current game mode state accessors
    currentModeState(state): ModeState | null | undefined {
      return state.currentGameMode?.state;
    },
    randomColor(state): AnyColor | undefined {
      return state.currentGameMode?.state?.randomColor;
    },
    userColor(state): AnyColor | undefined {
      return state.currentGameMode?.state?.userColor;
    },
    relativeColors(state): RelativeModeState["relativeColors"] | undefined {
      return state.currentGameMode?.state?.relativeColors;
    },
    userValueDifference(state): number | undefined {
      return state.currentGameMode?.state?.userValueDifference;
    },
    surroundingColor(state): AnyColor | undefined {
      return state.currentGameMode?.state?.surroundingColor;
    },
    colorOptions(state): AnyColor[] {
      return state.currentGameMode?.state?.colorOptions || [];
    },

    // Game statistics
    winRate(state): string {
      if (state.currentRound === 1) {
        return "0%";
      }

      const successfulRounds = state.history
        .filter((item) => item.sessionId === state.currentSession?.id)
        .filter((item, i, arr) => {
          // Is this the last try of the round or last item in history?
          return (
            item.wasSuccess &&
            (i === arr.length - 1 || arr[i + 1].round !== item.round)
          );
        }).length;

      const winPercentage = (successfulRounds / (state.currentRound - 1)) * 100;
      // parseInt(String(n)) is what parseInt(n) does implicitly.
      return `${Number.parseInt(String(winPercentage), 10)}%`;
    },

    winningStreak(state): number {
      let streak = 0;
      let roundToCheck = state.currentRound - 1;

      while (roundToCheck > 0) {
        // Find the last try of the round
        const lastTryOfRound = state.history
          .slice()
          .reverse()
          .find((item) => item.round === roundToCheck);

        if (lastTryOfRound?.wasSuccess) {
          streak++;
          roundToCheck--;
        } else {
          break;
        }
      }

      return streak;
    },

    lastTriesOfEachRound(state): DisplayHistoryRecord[] {
      try {
        // Check if history is valid
        if (!Array.isArray(state.history)) {
          console.warn("History is not an array:", state.history);
          return [];
        }

        // Group records by session
        const recordsBySession: Record<string, Map<number, HistoryRecord>> = {};

        // Process all records from history
        state.history.forEach((record) => {
          if (!record || !record.sessionId || !record.round) return;

          // Initialize session if needed
          if (!recordsBySession[record.sessionId]) {
            recordsBySession[record.sessionId] = new Map();
          }

          // Only keep the last attempt for each round in this session
          recordsBySession[record.sessionId].set(record.round, record);
        });

        // Flatten and process all session records
        let allRecords: DisplayHistoryRecord[] = [];

        Object.keys(recordsBySession).forEach((sessionId) => {
          const sessionRecords = Array.from(
            recordsBySession[sessionId].values(),
          );

          // Find the corresponding session
          const session = state.sessions.find((s) => s.id === sessionId);

          if (session) {
            // Process all records in this session
            const processedRecords = sessionRecords.map(
              (record): DisplayHistoryRecord => {
                // Normalize record structure for compatibility
                if (!record.id) record.id = nanoid();
                if (!record.timestamp) record.timestamp = Date.now();
                if (!record.gameType)
                  record.gameType = session.gameType || "standard";

                return {
                  ...record,
                  session: Object.assign({}, session),
                  isCurrentSession: sessionId === state.currentSession?.id,
                };
              },
            );

            allRecords = [...allRecords, ...processedRecords];
          }
        });

        // Sort records by timestamp (most recent first)
        allRecords.sort((a, b) => {
          // Put current session at the top
          if (a.isCurrentSession !== b.isCurrentSession) {
            return a.isCurrentSession ? -1 : 1;
          }
          // Then sort by timestamp (most recent first)
          return (b.timestamp || 0) - (a.timestamp || 0);
        });

        const MAX_RECORDS = 50;
        return allRecords.slice(0, MAX_RECORDS);
      } catch (error) {
        console.error("Error getting round history:", error);
        return [];
      }
    },

    lastPlayedGameType(state): GameType {
      return (
        state.preferences.lastPlayedGameType ||
        state.preferences.gameType ||
        "standard"
      );
    },
  },

  actions: {
    resetGameData(): void {
      localStorage.removeItem("sessions");
      localStorage.removeItem("preferences");
      localStorage.removeItem("history");
      localStorage.removeItem("storySeen");
      window.location.reload();
    },

    initGameMode(): ModeState {
      // Create game mode with current preferences
      const newMode = createGameMode(this.gameType, {
        colorMode: this.mode,
        colorSpace: this.colorSpace,
        precision: this.precision,
        realtimePreview: this.realtimePreview,
      });

      // Initialize mode-specific state
      const modeState = newMode.initState();
      newMode.state = modeState;

      // Update current game mode
      this.currentGameMode = newMode;

      return modeState;
    },

    startOver(): void {
      // Create a new session
      const session = createSession({
        maxLife: this.maxLife,
        precision: this.precision,
        mode: this.mode,
        gameType: this.gameType,
      });

      this.currentSession = session;
      this.sessions.push(session);

      // Reset challenge state when starting a new non-challenge game
      this.currentChallengeId = null;
      this.currentParticipantId = null;

      // Reset the round and score
      this.currentRound = 0;
      this.score = 0;
      this.lives = this.maxLife;

      // Initialize the game mode
      this.initGameMode();

      // Start a new round
      this.startNewRound();
    },

    startNewRound(): void {
      // Increment the round and reset lives
      this.currentRound++;
      this.lives = this.maxLife;
      this.attemptCount = 0;

      // Let the current game mode handle round initialization
      if (this.currentGameMode) {
        this.currentGameMode.startRound();

        // For contextual mode, ensure colorOptions are generated
        // Contextual mode always has state and generateColorOptions here.
        if (
          this.gameType === "contextual" &&
          (!this.currentGameMode.state!.colorOptions ||
            this.currentGameMode.state!.colorOptions.length === 0)
        ) {
          this.currentGameMode.state!.colorOptions =
            this.currentGameMode.generateColorOptions!();
        }
      }
    },

    recordRound(wasSuccess: boolean): void {
      if (!this.currentGameMode) return;

      try {
        // Increment attempt counter
        this.attemptCount++;

        // Get mode-specific record data
        const record = this.currentGameMode.createHistoryRecord(
          wasSuccess,
          this.currentRound,
          // Throws (and is caught below) if there is no session, as before.
          this.currentSession!.id,
        );

        // Matched swatches & progression snapshot before this result.
        const swatchesBefore = wasSuccess ? countSwatches(this.history) : 0;
        const statsBefore = wasSuccess
          ? computeStudioStats(this.history)
          : null;

        // Add common fields to ensure consistency
        const completeRecord: HistoryRecord = {
          id: nanoid(),
          timestamp: Date.now(),
          sessionId: this.currentSession!.id,
          round: this.currentRound,
          gameType: this.gameType,
          wasSuccess,
          attempt: this.attemptCount,
          ...record,
        };

        // Add to history
        this.history.push(completeRecord);

        const progressionDiff =
          wasSuccess && statsBefore
            ? diffStudioProgression(
                statsBefore,
                computeStudioStats(this.history),
              )
            : null;

        // Update score and lives
        const firstTry = wasSuccess && this.attemptCount === 1;
        const clutch = wasSuccess && this.lives === 1 && this.maxLife > 1;
        const delta = computeRoundDelta(completeRecord);
        const bullseye = wasSuccess && delta !== undefined && delta <= 2;
        if (wasSuccess) {
          this.score++;
        } else {
          this.lives--;
        }

        const roundEnded = !wasSuccess && this.lives === 0;
        const hint =
          !wasSuccess && !roundEnded
            ? computeMissHint(completeRecord, this.precision)
            : undefined;

        // Check if we need a new round
        if (wasSuccess || this.lives === 0) {
          this.startNewRound();
        }

        // Publish the result for the UI (sound, Aya, celebration). The
        // streak getter counts finished rounds, so read it after the new
        // round has started.
        const streak = this.winningStreak;
        const storyUnlock = wasSuccess ? storyUnlockFor(swatchesBefore) : null;
        this.lastRoundEvent = {
          id: (this.lastRoundEvent?.id ?? 0) + 1,
          kind: firstTry ? "firstTry" : wasSuccess ? "match" : "miss",
          streak,
          ...(delta !== undefined ? { delta } : {}),
          ...(hint ? { hint } : {}),
          ...(roundEnded ? { roundEnded: true } : {}),
          ...(clutch ? { clutch: true } : {}),
          ...(bullseye ? { bullseye: true } : {}),
          ...(wasSuccess && isStreakMilestone(streak)
            ? { milestone: streak }
            : {}),
          ...(storyUnlock ? { storyUnlock } : {}),
          ...(progressionDiff?.unlockedAchievements.length
            ? { unlockedAchievements: progressionDiff.unlockedAchievements }
            : {}),
          ...(progressionDiff?.rankUp
            ? { rankUp: progressionDiff.rankUp }
            : {}),
        };

        // If in a challenge, submit the attempt to the server
        // Ensure completeRecord is defined before submitting
        if (
          this.currentChallengeId &&
          this.currentParticipantId &&
          completeRecord
        ) {
          this.submitChallengeAttempt(completeRecord);
        }
      } catch (error) {
        console.error("Error recording game round:", error);
      }
    },

    async submitChallengeAttempt(record: HistoryRecord): Promise<void> {
      // Now called explicitly after try block
      const { submitAttempt } = useChallengeApi(); // Get API function
      // recordRound only calls this when both challenge IDs are set.
      const payload: SubmitAttemptPayload = {
        participantId: this.currentParticipantId!,
        winningStreak: this.winningStreak, // Submit the current winning streak
        sessionId: record.sessionId, // Include session ID
        deviceId: this.deviceId, // Include device ID for verification
        metadata: {
          // Construct metadata based on game state/record
          rounds: record.round, // Current round number
          mode: this.mode,
          gameType: this.gameType,
          precision: this.precision,
          // Add other relevant metadata from the record or game mode if needed
          // e.g., record.guessedColor, record.actualColor for standard mode
        },
      };

      try {
        console.log(
          `Submitting attempt for challenge ${this.currentChallengeId}`,
          payload,
        );
        const result = await submitAttempt(this.currentChallengeId!, payload);
        console.log("Attempt submission result:", result);
        // Optionally update local state based on result, though leaderboard handles display
      } catch (error) {
        console.error("Failed to submit challenge attempt:", error);
        // Handle error - maybe notify user?
      }
    },

    checkGuess(): void {
      if (!this.currentGameMode) return;

      const isCorrect = this.currentGameMode.checkGuess();
      this.recordRound(isCorrect);
    },

    updateUserColor(h: number, s: number, v: number): void {
      if (this.currentGameMode?.updateUserColor) {
        this.currentGameMode.updateUserColor(h, s, v);
      }
    },

    updateUserValueDifference(value: number): void {
      if (this.currentGameMode?.updateUserValueDifference) {
        this.currentGameMode.updateUserValueDifference(value);
      }
    },

    // Settings updates
    updateMode(newMode: ColorMode): void {
      this.preferences.mode = newMode;
    },

    updateColorSpace(newColorSpace: ColorSpace): void {
      this.preferences.colorSpace = newColorSpace;

      // If we have an active game mode, update its color space
      this.currentGameMode?.setColorSpace?.(newColorSpace);
    },

    updatePrecision(newPrecision: number): void {
      this.preferences.precision = newPrecision;
    },

    updateMaxLife(newMaxLife: number): void {
      this.preferences.maxLife = newMaxLife;
    },

    updateRealtimePreview(preview: boolean): void {
      this.preferences.realtimePreview = preview;
    },

    updateGameType(newGameType: GameType): void {
      this.preferences.gameType = newGameType;
      // Also update lastPlayedGameType
      this.preferences.lastPlayedGameType = newGameType;
      // Immediately update lives when game type changes
      this.lives =
        newGameType === "contextual" ||
        newGameType === "image" ||
        newGameType === "recall"
          ? 2
          : this.preferences.maxLife || 5;
    },

    updateLastPlayedGameType(gameType: GameType | null): void {
      // Specifically update only the last played game type
      this.preferences.lastPlayedGameType = gameType;
    },

    updateConfetti(enabled: boolean): void {
      this.preferences.enableConfetti = enabled;
    },

    // Add new action for updating recall timeout
    updateRecallTimeout(newTimeout: number): void {
      this.preferences.recallTimeout = newTimeout;
    },

    updateMatTone(tone: MatTone): void {
      this.preferences.matTone = tone;
    },

    updateSoundMuted(muted: boolean): void {
      this.preferences.soundMuted = muted;
    },

    updateVisionLens(lens: VisionLens): void {
      this.preferences.visionLens = lens;
    },

    /** Record story scenes as seen (they stay replayable). */
    markScenesSeen(scenes: readonly SceneId[]): void {
      const seen = this.storySeen;
      for (const scene of scenes) {
        if (scene === "prologue") seen.prologue = true;
        else if (scene === "finale") seen.finale = true;
        else if (!seen.chapters.includes(scene)) seen.chapters.push(scene);
      }
    },

    updateDisplayName(newName: string): void {
      if (newName && newName.trim().length > 0) {
        this.preferences.displayName = newName.trim().slice(0, 50); // Limit length
      }
    },

    // Server management
    async updateChallengeServerUrl(newUrl: string): Promise<void> {
      this.challengeServerUrl = newUrl;
      await this.checkServerAvailability();
    },

    async checkServerAvailability(): Promise<boolean> {
      try {
        const response = await fetch(`${this.challengeServerUrl}/health`);
        this.isServerAvailable = response.ok;
        return response.ok;
      } catch (error) {
        console.error("Server availability check failed:", error);
        this.isServerAvailable = false;
        return false;
      }
    },

    // Toggle UI states
    toggleRecordPopup(): void {
      this.recordPopupOpen = !this.recordPopupOpen;
    },

    toggleSettingsPopup(): void {
      this.settingsPopupOpen = !this.settingsPopupOpen;
    },

    toggleAboutPopup(): void {
      this.aboutPopupOpen = !this.aboutPopupOpen;
    },

    toggleResetPopup(): void {
      this.resetPopupOpen = !this.resetPopupOpen;
    },

    toggleCreateChallengePopup(): void {
      this.createChallengePopupOpen = !this.createChallengePopupOpen;
    },

    toggleChallengePopup(): void {
      // Action to toggle the new challenge popup
      this.challengePopupOpen = !this.challengePopupOpen;
    },

    toggleLeaderboardPopup(): void {
      this.leaderboardPopupOpen = !this.leaderboardPopupOpen;
    },

    refreshGameRecords(): DisplayHistoryRecord[] {
      console.log("Force refreshing game records");
      // This is a hack to force the store to recognize history has changed
      this.history = [...this.history];
      return this.lastTriesOfEachRound;
    },

    migrateHistoryRecords(): void {
      try {
        if (Array.isArray(this.history)) {
          // Persisted data may predate the current record shape.
          const stored: unknown[] = this.history;
          this.history = stored.map((record): HistoryRecord => {
            // Check if it's an old format record that needs migration
            if (isLegacyHistoryRecord(record)) {
              return {
                id: nanoid(),
                timestamp: Date.now(),
                sessionId: record.sessionId,
                round: record.round,
                gameType: "standard", // Old records were from standard mode
                wasSuccess: record.wasSuccess,
                type: "color",
                guessedColor: record.guessedColor,
                actualColor: record.actualColor,
              };
            }
            return record as HistoryRecord; // Already in new format or unrecognized
          });
        }
      } catch (error) {
        console.error("Error migrating history records:", error);
      }
    },

    // Action to update participant details on the server (e.g., displayName)
    async updateChallengeParticipantDetails(): Promise<void> {
      if (!this.currentChallengeId || !this.currentParticipantId) {
        console.log(
          "Not currently in a challenge, skipping participant update.",
        );
        return;
      }

      // Find the access code for the current challenge
      const currentChallengeInfo = this.joinedChallenges.find(
        (c) => c.id === this.currentChallengeId,
      );

      if (!currentChallengeInfo?.accessCode) {
        console.error(
          "Could not find access code for the current challenge. Cannot update participant details.",
        );
        return;
      }

      const { joinChallenge } = useChallengeApi(); // Get API function

      try {
        console.log(
          `Attempting to update participant details for challenge ${this.currentChallengeId} with new name: ${this.preferences.displayName}`,
        );
        // Call joinChallenge again - the server will handle updating the name
        await joinChallenge({
          accessCode: currentChallengeInfo.accessCode,
          displayName: this.preferences.displayName,
          deviceId: this.deviceId,
          // userId might be needed if your backend uses it for matching
        });
        console.log("Participant details update request sent successfully.");
        // Optionally trigger a leaderboard refresh if the popup is open
        // if (this.leaderboardPopupOpen) { ... }
      } catch (error) {
        console.error("Failed to update participant details on server:", error);
        // Handle error appropriately, maybe notify the user
      }
    },

    // Initialize the store
    async initStore(): Promise<void> {
      await this.checkServerAvailability();
      if (!this.currentSession) {
        const session = createSession({
          maxLife: this.maxLife,
          precision: this.precision,
          mode: this.mode,
          gameType: this.gameType,
        });
        this.currentSession = session;
        this.sessions.push(session);
        this.initGameMode();
      }

      // Run migration when initializing
      this.migrateHistoryRecords();

      // Set up watches for state changes
      watch(
        () => this.preferences.gameType,
        (newGameType) => {
          this.lives =
            newGameType === "contextual" ||
            newGameType === "image" ||
            newGameType === "recall"
              ? 2
              : this.preferences.maxLife || 5;
        },
      );

      // Watch for display name changes to update server
      watch(
        () => this.preferences.displayName,
        (newName, oldName) => {
          if (newName !== oldName && this.currentChallengeId) {
            console.log(
              `Display name changed from "${oldName}" to "${newName}", updating server...`,
            );
            this.updateChallengeParticipantDetails();
          }
        },
        { immediate: false }, // Don't run immediately on store init
      );
    },
  },
});
