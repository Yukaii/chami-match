// Challenge API shapes, mirrored from server/types.ts and the handlers in
// server/index.ts. The server is a separate package, so these are copied
// rather than imported; keep them in sync when the API changes.

export interface ChallengeSettings {
  precision: number;
  maxLife: number;
  gameType: string;
}

export interface AttemptMetadata {
  rounds: number;
  mode: string;
  gameType: string;
  precision: number;
}

export interface Participant {
  id: string;
  challengeId: string;
  displayName: string;
  deviceId: string;
  userId?: string;
  /** Unix ms */
  joinedAt: number;
}

/** Participants as the server returns them: internal `id` stripped. */
export type PublicParticipant = Omit<Participant, "id">;

export interface Attempt {
  id: string;
  challengeId: string;
  participantId: string;
  winningStreak: number;
  /** Unix ms */
  submittedAt: number;
  sessionId?: string;
  metadata: AttemptMetadata;
}

/** A challenge as returned by GET /api/challenges/:id. */
export interface PublicChallenge {
  id: string;
  accessCode: string;
  name: string;
  /** Unix ms */
  createdAt: number;
  /** Unix ms */
  expiresAt?: number;
  gameMode: string;
  settings: ChallengeSettings;
  participants: PublicParticipant[];
  attempts: Attempt[];
}

// --- Request payloads ---

export interface CreateChallengePayload {
  name: string;
  expiresIn?: "1h" | "24h" | "3d" | "7d";
  gameMode: string;
  settings: ChallengeSettings;
  deviceId: string;
  displayName: string;
  userId?: string;
}

export interface JoinChallengePayload {
  accessCode: string;
  deviceId: string;
  displayName: string;
  userId?: string;
}

export interface SubmitAttemptPayload {
  participantId: string;
  winningStreak: number;
  sessionId?: string;
  metadata: AttemptMetadata;
  deviceId: string;
}

// --- Responses ---

/** POST /api/challenges (201) */
export interface CreateChallengeResponse {
  id: string;
  accessCode: string;
  name: string;
  expiresAt?: number;
  /** The creator's participant ID. */
  participantId: string;
}

/** POST /api/challenges/join */
export interface JoinChallengeResponse extends PublicChallenge {
  /** The joining device's participant ID. */
  participantId: string;
}

/** POST /api/challenges/:id/attempts (201) */
export type SubmitAttemptResponse = Attempt;

export interface LeaderboardEntry {
  displayName: string;
  winningStreak: number;
  /** Unix ms of the best streak submission, or 0 if none. */
  submittedAt: number;
  /**
   * True for the row of the `participantId` sent with the request. Optional
   * because older API deployments don't send it.
   */
  isCurrentUser?: boolean;
}

/** GET /api/challenges/:id/leaderboard */
export interface LeaderboardResponse {
  challengeName: string;
  gameMode: string;
  expiresAt?: number;
  leaderboard: LeaderboardEntry[];
}

/** Body of non-2xx responses (HTTPException or validation failure). */
export interface ApiErrorBody {
  message?: string;
  errors?: Record<string, string[] | undefined>;
}
