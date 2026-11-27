import { describe, expect, it } from 'vitest';
import {
  clampVideoSeek,
  computeNextWatchedSeconds,
  isVideoFullyWatched,
} from '@/services/video-progress.service';

describe('Video Progress & Anti-Skip Service', () => {
  it('bloquea adelantar el vídeo más allá del máximo visto + tolerancia', () => {
    expect(
      clampVideoSeek({ targetTime: 120, maxWatchedSeconds: 30, isVideoCompleted: false })
    ).toEqual({
      allowed: false,
      clampedTime: 30,
    });

    // Permite retroceder para repasar partes ya vistas
    expect(
      clampVideoSeek({ targetTime: 15, maxWatchedSeconds: 30, isVideoCompleted: false })
    ).toEqual({
      allowed: true,
      clampedTime: 15,
    });
  });

  it('permite adelantar libremente una vez el vídeo ha sido completado', () => {
    expect(
      clampVideoSeek({ targetTime: 240, maxWatchedSeconds: 250, isVideoCompleted: true })
    ).toEqual({
      allowed: true,
      clampedTime: 240,
    });
  });

  it('limita el avance de watchedSeconds respecto al tiempo real transcurrido (anti-spoofing)', () => {
    // Si solo han pasado 5s reales, no acepta saltar de 10s a 600s
    expect(
      computeNextWatchedSeconds({
        previousWatched: 10,
        currentTime: 600,
        elapsedWallSeconds: 5,
        durationSeconds: 700,
      })
    ).toBe(21);

    // Avance normal dentro del tiempo real
    expect(
      computeNextWatchedSeconds({
        previousWatched: 10,
        currentTime: 16,
        elapsedWallSeconds: 6,
        durationSeconds: 700,
      })
    ).toBe(16);
  });

  it('detecta finalización automática al alcanzar el 95 % o evento ended >= 90 %', () => {
    expect(isVideoFullyWatched({ watchedSeconds: 94, durationSeconds: 100, ended: false })).toBe(
      false
    );
    expect(isVideoFullyWatched({ watchedSeconds: 95, durationSeconds: 100, ended: false })).toBe(
      true
    );
    expect(isVideoFullyWatched({ watchedSeconds: 90, durationSeconds: 100, ended: true })).toBe(
      true
    );
  });
});
