export const VIDEO_COMPLETION_THRESHOLD = 0.95;

export function clampVideoSeek(params: {
  targetTime: number;
  maxWatchedSeconds: number;
  isVideoCompleted: boolean;
  toleranceSeconds?: number;
}): { allowed: boolean; clampedTime: number } {
  if (params.isVideoCompleted) {
    return { allowed: true, clampedTime: Math.max(0, params.targetTime) };
  }

  const tolerance = params.toleranceSeconds ?? 1.5;
  const maxAllowed = Math.max(0, params.maxWatchedSeconds) + tolerance;

  if (params.targetTime > maxAllowed) {
    return {
      allowed: false,
      clampedTime: Math.max(0, params.maxWatchedSeconds),
    };
  }

  return { allowed: true, clampedTime: Math.max(0, params.targetTime) };
}

export function computeNextWatchedSeconds(params: {
  previousWatched: number;
  currentTime: number;
  elapsedWallSeconds: number;
  durationSeconds: number;
}): number {
  const safePrev = Math.max(0, Math.floor(params.previousWatched));
  const safeDuration = Math.max(0, Math.floor(params.durationSeconds));
  const safeCurrent = Math.max(0, Math.floor(params.currentTime));

  // Limita el avance por petición al tiempo real transcurrido (+ margen de jitter/buffering)
  // para evitar falsificación directa de currentTime en el endpoint.
  const maxAllowedJump = Math.max(6, Math.ceil(params.elapsedWallSeconds) + 6);
  const cappedCurrent = Math.min(safeCurrent, safePrev + maxAllowedJump);
  const next = Math.max(safePrev, cappedCurrent);

  return safeDuration > 0 ? Math.min(next, safeDuration) : next;
}

export function isVideoFullyWatched(params: {
  watchedSeconds: number;
  durationSeconds: number;
  ended?: boolean;
}): boolean {
  if (params.durationSeconds <= 0) return false;

  const requiredSeconds = Math.floor(params.durationSeconds * VIDEO_COMPLETION_THRESHOLD);
  if (params.watchedSeconds >= requiredSeconds) {
    return true;
  }

  if (params.ended && params.watchedSeconds >= Math.floor(params.durationSeconds * 0.9)) {
    return true;
  }

  return false;
}
