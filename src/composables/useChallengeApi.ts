import { ref, type Ref } from "vue";
import { useGameStore } from "../stores/game"; // Assuming Pinia store path
import type {
  ApiErrorBody,
  CreateChallengePayload,
  CreateChallengeResponse,
  JoinChallengePayload,
  JoinChallengeResponse,
  LeaderboardResponse,
  PublicChallenge,
  SubmitAttemptPayload,
  SubmitAttemptResponse,
} from "../types/challenge";

type HttpMethod = "GET" | "POST";

export interface ChallengeApi {
  isLoading: Ref<boolean>;
  error: Ref<string | null>;
  createChallenge: (
    payload: CreateChallengePayload,
  ) => Promise<CreateChallengeResponse>;
  joinChallenge: (
    payload: JoinChallengePayload,
  ) => Promise<JoinChallengeResponse>;
  submitAttempt: (
    challengeId: string,
    payload: SubmitAttemptPayload,
  ) => Promise<SubmitAttemptResponse>;
  getLeaderboard: (
    challengeId: string,
    participantId?: string | null,
  ) => Promise<LeaderboardResponse>;
  getChallengeById: (challengeId: string) => Promise<PublicChallenge>;
}

export function useChallengeApi(): ChallengeApi {
  const store = useGameStore(); // Use store instead of gameStore for consistency
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // Generic API call helper. `T` is the expected JSON body; the response is
  // not validated at runtime.
  const callApi = async <T>(
    endpoint: string,
    method: HttpMethod = "GET",
    body: unknown = null,
  ): Promise<T> => {
    isLoading.value = true;
    error.value = null;
    const url = `${store.challengeServerUrl}${endpoint}`; // Use URL from store

    try {
      const options: RequestInit = {
        method,
        headers: {
          "Content-Type": "application/json",
          // Add other headers like Authorization if needed later
        },
      };
      if (body) {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);

      if (!response.ok) {
        // Attempt to parse error response, otherwise use status text
        let errorData: ApiErrorBody;
        try {
          errorData = await response.json();
        } catch (parseError) {
          errorData = { message: response.statusText };
        }
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      // Handle cases where response might be empty (e.g., 204 No Content)
      if (response.status === 204) {
        // None of the endpoints below respond 204, so callers can treat the
        // result as non-null.
        return null as T;
      }

      return (await response.json()) as T;
    } catch (err) {
      console.error(`API call failed: ${method} ${endpoint}`, err);
      error.value = (err as Error).message || "An unknown error occurred";
      throw err; // Re-throw to allow caller to handle
    } finally {
      isLoading.value = false;
    }
  };

  // --- Specific API Functions ---

  const createChallenge = async (
    payload: CreateChallengePayload,
  ): Promise<CreateChallengeResponse> => {
    return callApi("/api/challenges", "POST", payload);
  };

  const joinChallenge = async (
    payload: JoinChallengePayload,
  ): Promise<JoinChallengeResponse> => {
    return callApi("/api/challenges/join", "POST", payload);
  };

  const submitAttempt = async (
    challengeId: string,
    payload: SubmitAttemptPayload,
  ): Promise<SubmitAttemptResponse> => {
    return callApi(`/api/challenges/${challengeId}/attempts`, "POST", payload);
  };

  // Passing our participantId lets the server flag our row (isCurrentUser)
  // without exposing anyone's id in the response.
  const getLeaderboard = async (
    challengeId: string,
    participantId?: string | null,
  ): Promise<LeaderboardResponse> => {
    const query = participantId
      ? `?participantId=${encodeURIComponent(participantId)}`
      : "";
    return callApi(`/api/challenges/${challengeId}/leaderboard${query}`, "GET");
  };

  // Function to get challenge details by ID (Correctly placed)
  const getChallengeById = async (
    challengeId: string,
  ): Promise<PublicChallenge> => {
    // Use callApi helper for consistency
    return callApi(`/api/challenges/${challengeId}`, "GET");
  };

  return {
    isLoading,
    error,
    createChallenge,
    joinChallenge,
    submitAttempt,
    getLeaderboard,
    getChallengeById, // Add the new function here
  };
}
