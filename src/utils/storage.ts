import { DiagnosisResult, HistoryEntry } from "../types";

export const API_KEY_STORAGE_KEY = "kissan_gemini_api_key";
export const HISTORY_STORAGE_KEY = "kissan_diagnosis_history";
const MAX_HISTORY_ITEMS = 10;

export function getEnvApiKey(): string {
  const processKey =
    typeof process !== "undefined" && process.env?.GEMINI_API_KEY
      ? process.env.GEMINI_API_KEY.trim()
      : "";
  if (processKey) return processKey;

  const viteKey =
    typeof import.meta !== "undefined" &&
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_GEMINI_API_KEY
      ? (import.meta as unknown as { env: Record<string, string> }).env
          .VITE_GEMINI_API_KEY.trim()
      : "";
  return viteKey;
}

export function getStoredApiKey(): string {
  try {
    return (localStorage.getItem(API_KEY_STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function saveStoredApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveActiveApiKey(): {
  apiKey: string;
  source: "env" | "localStorage" | "none";
} {
  const envKey = getEnvApiKey();
  if (envKey) {
    return { apiKey: envKey, source: "env" };
  }
  const localKey = getStoredApiKey();
  if (localKey) {
    return { apiKey: localKey, source: "localStorage" };
  }
  return { apiKey: "", source: "none" };
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDiagnosisToHistory(
  thumbnailDataUrl: string,
  diagnosis: DiagnosisResult
): HistoryEntry[] {
  const existing = loadHistory();
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    thumbnailDataUrl,
    diagnosis,
  };
  const updated = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // If localStorage is near capacity, retain fewer items
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(updated.slice(0, 5))
      );
    } catch {
      // Ignore if completely full
    }
  }
  return updated;
}

export function deleteHistoryItem(id: string): HistoryEntry[] {
  const updated = loadHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearHistory(): HistoryEntry[] {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return [];
}