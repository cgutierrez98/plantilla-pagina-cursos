/**
 * Utilidades de dominio para módulos, progreso y archivos del curso.
 */

export function parseDurationSeconds(duration: string): number {
  const parts = duration.split(':').map((n) => Number.parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return Math.max(0, parts[0] * 60 + parts[1]);
  }
  return 1500;
}

export function calculateProgressSummary(completedCount: number, totalPublished: number) {
  const safeTotal = Math.max(0, totalPublished);
  const safeCompleted = Math.min(Math.max(0, completedCount), safeTotal);
  const percent = safeTotal > 0 ? Math.round((safeCompleted / safeTotal) * 100) : 0;
  return {
    completedCount: safeCompleted,
    totalPublished: safeTotal,
    percent,
    allCompleted: safeTotal > 0 && safeCompleted === safeTotal,
  };
}

export function formatBytesLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
