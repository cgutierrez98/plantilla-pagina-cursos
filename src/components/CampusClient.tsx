'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  LogOut,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { clampVideoSeek } from '@/services/video-progress.service';

export interface CampusResourceDTO {
  id: string;
  title: string;
  description: string;
  filename: string;
  sizeLabel: string;
}

export interface CampusModuleDTO {
  id: string;
  number: number;
  title: string;
  duration: string;
  summary: string;
  description: string;
  keyTakeaways: string[];
  exerciseTitle: string;
  exerciseInstructions: string;
  toolBadge: string;
  accentTheme: string;
  hasVideo: boolean;
  resources: CampusResourceDTO[];
}

export interface CampusCertificateDTO {
  code: string;
  issuedAt: string;
  studentName: string;
}

export interface CampusModuleProgressDTO {
  watchedSeconds: number;
  videoCompleted: boolean;
  completed: boolean;
}

interface CampusClientProps {
  user: {
    name: string;
    email: string;
    role: string;
  };
  courseId: string;
  courseTitle: string;
  enrolledCourses?: Array<{ slug: string; title: string }>;
  modules: CampusModuleDTO[];
  initialCompletedModuleIds: string[];
  initialProgressMap: Record<string, CampusModuleProgressDTO>;
  initialCertificate: CampusCertificateDTO | null;
}

export function CampusClient({
  user,
  courseId,
  courseTitle,
  enrolledCourses = [],
  modules,
  initialCompletedModuleIds,
  initialProgressMap,
  initialCertificate,
}: CampusClientProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(modules[0]?.id || '');
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedModuleIds);
  const [progressMap, setProgressMap] =
    useState<Record<string, CampusModuleProgressDTO>>(initialProgressMap);
  const [certificate, setCertificate] = useState<CampusCertificateDTO | null>(initialCertificate);

  const [videoState, setVideoState] = useState<{
    moduleId: string;
    url: string | null;
    error: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const maxWatchedRef = useRef<Record<string, number>>(
    Object.fromEntries(
      Object.entries(initialProgressMap).map(([id, prog]) => [id, prog.watchedSeconds])
    )
  );
  const lastReportedRef = useRef<Record<string, number>>(
    Object.fromEntries(
      Object.entries(initialProgressMap).map(([id, prog]) => [id, prog.watchedSeconds])
    )
  );
  const [videoDurationSec, setVideoDurationSec] = useState<number>(0);
  const [playerNotice, setPlayerNotice] = useState<{
    type: 'warn' | 'success';
    text: string;
  } | null>(null);

  const [progressSaving, setProgressSaving] = useState(false);
  const [certGenerating, setCertGenerating] = useState(false);
  const [certError, setCertError] = useState('');
  const [downloadingResourceId, setDownloadingResourceId] = useState<string | null>(null);

  const currentModule = modules.find((m) => m.id === selectedModuleId) || modules[0];
  const isAdmin = user.role === 'ADMIN';
  const currentProgress = currentModule ? progressMap[currentModule.id] : undefined;
  const isCurrentVideoCompleted = Boolean(currentProgress?.videoCompleted);
  const isSeekUnlocked = isAdmin || isCurrentVideoCompleted;
  const currentWatchedPercent = isCurrentVideoCompleted
    ? 100
    : videoDurationSec > 0
      ? Math.min(100, Math.round(((currentProgress?.watchedSeconds || 0) / videoDurationSec) * 100))
      : 0;

  const totalModules = modules.length;
  const completedCount = completedIds.filter((id) => modules.some((m) => m.id === id)).length;
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;
  const allCompleted = totalModules > 0 && completedCount === totalModules;

  const isCurrentVideoSettled =
    !currentModule?.hasVideo || videoState?.moduleId === currentModule?.id;
  const videoLoading = Boolean(currentModule?.hasVideo) && !isCurrentVideoSettled;
  const videoUrl =
    currentModule?.hasVideo && videoState?.moduleId === currentModule?.id ? videoState.url : null;
  const videoError =
    currentModule?.hasVideo && videoState?.moduleId === currentModule?.id ? videoState.error : '';

  useEffect(() => {
    const moduleId = currentModule?.id;
    const hasVideo = currentModule?.hasVideo;
    if (!moduleId || !hasVideo) {
      return;
    }

    let cancelled = false;

    fetch(`/api/materials/video/${moduleId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo cargar el vídeo');
        return data.url as string;
      })
      .then((url) => {
        if (!cancelled) setVideoState({ moduleId, url, error: '' });
      })
      .catch((err) => {
        if (!cancelled) {
          setVideoState({
            moduleId,
            url: null,
            error: err instanceof Error ? err.message : 'Error cargando el vídeo',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentModule?.id, currentModule?.hasVideo]);

  const sendWatchHeartbeat = async (
    moduleId: string,
    currentTime: number,
    duration: number,
    ended: boolean
  ) => {
    if (!Number.isFinite(duration) || duration <= 0) return;
    lastReportedRef.current[moduleId] = currentTime;

    try {
      const res = await fetch('/api/progress/watch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, currentTime, duration, ended }),
      });
      if (!res.ok) return;
      const data = await res.json();

      setProgressMap((prev) => ({
        ...prev,
        [moduleId]: {
          watchedSeconds: data.watchedSeconds ?? prev[moduleId]?.watchedSeconds ?? 0,
          videoCompleted: Boolean(data.videoCompleted),
          completed: Boolean(data.completed),
        },
      }));

      if (Array.isArray(data.completedModuleIds)) {
        setCompletedIds(data.completedModuleIds);
      }

      if (data.videoCompleted && ended) {
        setPlayerNotice({
          type: 'success',
          text: '¡Vídeo completado! El módulo se ha marcado como completado automáticamente.',
        });
      }
    } catch {
      // reintentar en el siguiente latido
    }
  };

  const handleToggleComplete = async (moduleId: string, nextState: boolean) => {
    setProgressSaving(true);
    setCertError('');
    setPlayerNotice(null);
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, completed: nextState }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlayerNotice({
          type: 'warn',
          text: data.error || 'Debes ver el vídeo completo antes de marcar el módulo.',
        });
        return;
      }
      if (Array.isArray(data.completedModuleIds)) {
        setCompletedIds(data.completedModuleIds);
      }
      setProgressMap((prev) => ({
        ...prev,
        [moduleId]: {
          watchedSeconds: prev[moduleId]?.watchedSeconds ?? 0,
          videoCompleted: prev[moduleId]?.videoCompleted ?? false,
          completed: nextState,
        },
      }));
    } finally {
      setProgressSaving(false);
    }
  };

  const handleDownloadResource = async (resourceId: string) => {
    setDownloadingResourceId(resourceId);
    try {
      const res = await fetch(`/api/materials/resource/${resourceId}`);
      const data = await res.json();
      if (res.ok && data.url) {
        window.open(data.url, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setDownloadingResourceId(null);
    }
  };

  const handleGenerateOrDownloadDiploma = async () => {
    setCertError('');
    setCertGenerating(true);
    try {
      const res = await fetch('/api/certificates/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCertError(data.error || 'No se pudo generar el diploma');
        return;
      }
      if (data.certificate) {
        setCertificate({
          code: data.certificate.code,
          issuedAt: data.certificate.issuedAt,
          studentName: data.certificate.studentName,
        });
      }
      if (data.downloadUrl) {
        window.open(data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      setCertError('Error de conexión al generar el diploma PDF.');
    } finally {
      setCertGenerating(false);
    }
  };

  if (!currentModule) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-slate-600">No hay módulos publicados todavía.</p>
      </div>
    );
  }

  const isCurrentCompleted = completedIds.includes(currentModule.id);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior del Aula Virtual */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0"
            >
              <Cpu className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                Aula Virtual
              </p>
              <p className="font-bold text-slate-900 truncate text-sm sm:text-base">
                {courseTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-3 bg-slate-100 rounded-xl px-3.5 py-1.5">
              <div className="text-right">
                <p className="text-[11px] font-semibold text-slate-500">Tu progreso</p>
                <p className="text-xs font-bold text-slate-900">
                  {completedCount}/{totalModules} módulos ({progressPercent} %)
                </p>
              </div>
              <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {enrolledCourses.length > 1 && (
              <div className="hidden lg:flex items-center gap-1.5">
                {enrolledCourses.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/campus/${c.slug}`}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                      c.title === courseTitle
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {c.title.slice(0, 20)}
                  </Link>
                ))}
              </div>
            )}

            <Link
              href="/campus/perfil"
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              Mi Perfil
            </Link>

            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-100 text-amber-900 hover:bg-amber-200"
              >
                Panel Admin
              </Link>
            )}

            <div className="hidden sm:block text-right">
              <p className="text-xs font-bold text-slate-900">{user.name}</p>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar de Módulos + Diploma */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                <h2 className="font-bold text-sm text-slate-900">Temario del Curso</h2>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {progressPercent} %
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {modules.map((mod) => {
                const isSelected = mod.id === currentModule.id;
                const isDone = completedIds.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      setSelectedModuleId(mod.id);
                      setPlayerNotice(null);
                      setVideoDurationSec(0);
                    }}
                    className={`w-full px-4 py-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle
                        className={`h-5 w-5 shrink-0 mt-0.5 ${
                          isSelected ? 'text-indigo-600' : 'text-slate-300'
                        }`}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-indigo-700' : 'text-slate-500'
                        }`}
                      >
                        Módulo {String(mod.number).padStart(2, '0')} · {mod.duration}
                      </p>
                      <p
                        className={`text-sm font-semibold leading-snug mt-0.5 ${
                          isSelected ? 'text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {mod.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tarjeta de Diploma Oficial */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                  allCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {allCompleted ? <Award className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Diploma Oficial PDF</h3>
                <p className="text-xs text-slate-500">
                  {allCompleted
                    ? '¡100 % completado! Listo para generar o descargar.'
                    : `Completa ${totalModules - completedCount} módulo(s) más para desbloquearlo.`}
                </p>
              </div>
            </div>

            {certError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {certError}
              </p>
            )}

            <button
              type="button"
              disabled={!allCompleted || certGenerating}
              onClick={handleGenerateOrDownloadDiploma}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                allCompleted
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>
                {certGenerating
                  ? 'Generando PDF...'
                  : certificate
                    ? 'Descargar Diploma PDF'
                    : 'Generar y Descargar Diploma PDF'}
              </span>
            </button>

            {certificate && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1.5">
                <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Código verificable emitido
                </p>
                <p className="font-mono text-[11px] text-emerald-800 break-all">
                  {certificate.code}
                </p>
                <Link
                  href={`/verify/${certificate.code}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline pt-1"
                >
                  <span>Abrir página pública de verificación</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* Área Principal de Lección */}
        <main className="lg:col-span-8 space-y-6">
          {/* Reproductor de Vídeo Privado (URL firmada MinIO) */}
          <div className="bg-slate-950 rounded-2xl overflow-hidden shadow-lg border border-slate-800">
            <div className="aspect-video w-full bg-slate-900 flex items-center justify-center relative">
              {videoLoading ? (
                <div className="text-center space-y-2 text-slate-300">
                  <PlayCircle className="h-10 w-10 text-indigo-400 mx-auto animate-pulse" />
                  <p className="text-sm">Solicitando enlace seguro a MinIO...</p>
                </div>
              ) : videoUrl ? (
                <video
                  ref={videoRef}
                  key={videoUrl}
                  src={videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  controlsList="nodownload noplaybackrate"
                  disablePictureInPicture
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    if (Number.isFinite(el.duration) && el.duration > 0) {
                      setVideoDurationSec(el.duration);
                    }
                    const saved = maxWatchedRef.current[currentModule.id] ?? 0;
                    if (!isSeekUnlocked && saved > 1 && saved < el.duration - 2) {
                      el.currentTime = saved;
                    }
                  }}
                  onRateChange={(e) => {
                    const el = e.currentTarget;
                    if (!isSeekUnlocked && el.playbackRate !== 1) {
                      el.playbackRate = 1;
                      setPlayerNotice({
                        type: 'warn',
                        text: 'La velocidad está bloqueada en 1x hasta completar el vídeo.',
                      });
                    }
                  }}
                  onSeeking={(e) => {
                    const el = e.currentTarget;
                    if (isSeekUnlocked) return;
                    const maxWatched = maxWatchedRef.current[currentModule.id] ?? 0;
                    const check = clampVideoSeek({
                      targetTime: el.currentTime,
                      maxWatchedSeconds: maxWatched,
                      isVideoCompleted: false,
                    });
                    if (!check.allowed) {
                      el.currentTime = check.clampedTime;
                      setPlayerNotice({
                        type: 'warn',
                        text: 'No puedes adelantar el vídeo hasta verlo completo.',
                      });
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (!Number.isFinite(el.duration) || el.duration <= 0) return;

                    const maxWatched = maxWatchedRef.current[currentModule.id] ?? 0;
                    if (!isSeekUnlocked) {
                      const check = clampVideoSeek({
                        targetTime: el.currentTime,
                        maxWatchedSeconds: maxWatched,
                        isVideoCompleted: false,
                      });
                      if (!check.allowed) {
                        el.currentTime = check.clampedTime;
                        return;
                      }
                    }

                    if (el.currentTime > maxWatched) {
                      maxWatchedRef.current[currentModule.id] = el.currentTime;
                      const prevReported = lastReportedRef.current[currentModule.id] ?? 0;
                      if (el.currentTime - prevReported >= 5) {
                        void sendWatchHeartbeat(
                          currentModule.id,
                          el.currentTime,
                          el.duration,
                          false
                        );
                      }
                    }
                  }}
                  onPause={(e) => {
                    const el = e.currentTarget;
                    const maxWatched = maxWatchedRef.current[currentModule.id] ?? 0;
                    void sendWatchHeartbeat(
                      currentModule.id,
                      Math.max(el.currentTime, maxWatched),
                      el.duration,
                      false
                    );
                  }}
                  onEnded={(e) => {
                    const el = e.currentTarget;
                    const duration = Number.isFinite(el.duration) ? el.duration : 0;
                    maxWatchedRef.current[currentModule.id] = duration;
                    void sendWatchHeartbeat(currentModule.id, duration, duration, true);
                  }}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className="text-center p-6 space-y-2 text-slate-300">
                  <PlayCircle className="h-10 w-10 text-slate-500 mx-auto" />
                  <p className="text-sm">
                    {videoError || 'Este módulo aún no tiene vídeo cargado.'}
                  </p>
                </div>
              )}
            </div>

            {playerNotice && (
              <div
                className={`px-6 py-2.5 text-xs font-medium flex items-center gap-2 border-t ${
                  playerNotice.type === 'success'
                    ? 'bg-emerald-950/90 text-emerald-200 border-emerald-800'
                    : 'bg-amber-950/90 text-amber-200 border-amber-800'
                }`}
              >
                {playerNotice.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                )}
                <span>{playerNotice.text}</span>
              </div>
            )}

            <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4 border-t border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-300 font-semibold">
                  <span>Módulo {String(currentModule.number).padStart(2, '0')}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {currentModule.duration}
                  </span>
                  <span>•</span>
                  <span>{currentModule.toolBadge}</span>
                  {currentModule.hasVideo && !isAdmin && (
                    <>
                      <span>•</span>
                      <span
                        className={isCurrentVideoCompleted ? 'text-emerald-400' : 'text-amber-300'}
                      >
                        {isCurrentVideoCompleted
                          ? 'Vídeo completado (adelanto desbloqueado)'
                          : `Visionado bloqueado (${currentWatchedPercent} % visto)`}
                      </span>
                    </>
                  )}
                </div>
                <h1 className="text-lg sm:text-xl font-bold mt-1">{currentModule.title}</h1>
              </div>

              <button
                type="button"
                disabled={
                  progressSaving ||
                  (!isAdmin &&
                    currentModule.hasVideo &&
                    !isCurrentCompleted &&
                    !isCurrentVideoCompleted)
                }
                onClick={() => handleToggleComplete(currentModule.id, !isCurrentCompleted)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isCurrentCompleted
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 cursor-pointer'
                    : !isAdmin && currentModule.hasVideo && !isCurrentVideoCompleted
                      ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer'
                }`}
              >
                {!isAdmin &&
                currentModule.hasVideo &&
                !isCurrentCompleted &&
                !isCurrentVideoCompleted ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>
                  {progressSaving
                    ? 'Guardando...'
                    : isCurrentCompleted
                      ? 'Módulo completado'
                      : !isAdmin && currentModule.hasVideo && !isCurrentVideoCompleted
                        ? 'Completa el vídeo para finalizar'
                        : 'Marcar como completado'}
                </span>
              </button>
            </div>
          </div>

          {/* Descripción y Puntos Clave */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Resumen de la clase
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
                {currentModule.description}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Qué dominarás aquí:</h3>
              <ul className="space-y-2">
                {currentModule.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Ejercicio Práctico */}
          <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-6 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
              <Wrench className="h-4 w-4" />
              Reto Práctico del Módulo
            </p>
            <h3 className="text-base font-bold text-slate-900">{currentModule.exerciseTitle}</h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {currentModule.exerciseInstructions}
            </p>
          </div>

          {/* Manuales y Recursos Descargables (MinIO Presigned URLs) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                Manuales PDF y Recursos Descargables
              </h2>
              <span className="text-xs text-slate-500">Descarga segura firmada (15 min)</span>
            </div>

            {currentModule.resources.length === 0 ? (
              <p className="text-sm text-slate-500">
                No hay manuales adjuntos en este módulo todavía.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {currentModule.resources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-indigo-200 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900">{res.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{res.description}</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {res.filename} · {res.sizeLabel}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={downloadingResourceId === res.id}
                      onClick={() => handleDownloadResource(res.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-indigo-600 text-white transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {downloadingResourceId === res.id ? 'Generando enlace...' : 'Descargar PDF'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
