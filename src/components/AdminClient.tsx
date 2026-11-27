'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Cpu,
  Download,
  Edit3,
  Euro,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Inbox,
  LogOut,
  Mail,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { formatEur } from '@/lib/course-content';

export interface AdminResourceDTO {
  id: string;
  title: string;
  description: string;
  filename: string;
  sizeLabel: string;
}

export interface AdminModuleDTO {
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
  published: boolean;
  videoFilename: string | null;
  resources: AdminResourceDTO[];
}

export interface AdminStudentDTO {
  id: string;
  name: string;
  email: string;
  enrolledAt: string;
  completedCount: number;
  totalPublished: number;
  progressPercent: number;
  certificateCode: string | null;
}

export interface AdminOrderDTO {
  id: string;
  createdAt: string;
  studentName: string;
  studentEmail: string;
  amountCents: number;
  baseAmountCents: number;
  vatAmountCents: number;
  status: string;
  stripeSessionId: string | null;
}

export interface AdminAutomationDTO {
  key: string;
  name: string;
  trigger: string;
  subject: string;
  enabled: boolean;
}

export interface AdminEmailLogDTO {
  id: string;
  createdAt: string;
  recipientName: string;
  recipientEmail: string;
  type: string;
  subject: string;
  status: string;
}

export interface AdminContactDTO {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
}

interface AdminClientProps {
  adminUser: { name: string; email: string };
  mailpitUrl: string;
  initialModules: AdminModuleDTO[];
  students: AdminStudentDTO[];
  orders: AdminOrderDTO[];
  initialAutomations: AdminAutomationDTO[];
  emailLogs: AdminEmailLogDTO[];
  initialContacts: AdminContactDTO[];
}

type AdminTab = 'modules' | 'students' | 'orders' | 'emails';

export function AdminClient({
  adminUser,
  mailpitUrl,
  initialModules,
  students,
  orders,
  initialAutomations,
  emailLogs,
  initialContacts,
}: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('modules');
  const [modules, setModules] = useState<AdminModuleDTO[]>(initialModules);
  const [automations, setAutomations] = useState<AdminAutomationDTO[]>(initialAutomations);
  const [contacts, setContacts] = useState<AdminContactDTO[]>(initialContacts);
  const [studentQuery, setStudentQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState<{ text: string; type: 'ok' | 'err' } | null>(
    null
  );

  // Modal de creación / edición de módulo
  const [editingModule, setEditingModule] = useState<AdminModuleDTO | null>(null);
  const [isCreatingModule, setIsCreatingModule] = useState(false);
  const [modForm, setModForm] = useState({
    title: '',
    duration: '25:00',
    summary: '',
    description: '',
    keyTakeawaysText: '',
    exerciseTitle: '',
    exerciseInstructions: '',
    toolBadge: 'IA Aplicada',
  });
  const [savingModule, setSavingModule] = useState(false);

  // Subida de archivos a MinIO
  const [uploadingModuleId, setUploadingModuleId] = useState<string | null>(null);
  const [resourceModalModuleId, setResourceModalModuleId] = useState<string | null>(null);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceDescription, setResourceDescription] = useState('');
  const [resourceFile, setResourceFile] = useState<File | null>(null);

  const paidOrders = orders.filter((o) => o.status === 'PAID');
  const totalRevenueCents = paidOrders.reduce((acc, o) => acc + o.amountCents, 0);
  const averageProgress =
    students.length > 0
      ? Math.round(students.reduce((acc, s) => acc + s.progressPercent, 0) / students.length)
      : 0;
  const issuedCertificatesCount = students.filter((s) => Boolean(s.certificateCode)).length;
  const unreadContactsCount = contacts.filter((c) => !c.read).length;

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setStatusBanner({ text, type });
    setTimeout(() => setStatusBanner(null), 5000);
  };

  const openCreateModal = () => {
    setEditingModule(null);
    setIsCreatingModule(true);
    setModForm({
      title: '',
      duration: '25:00',
      summary: '',
      description: '',
      keyTakeawaysText: '',
      exerciseTitle: '',
      exerciseInstructions: '',
      toolBadge: 'IA Aplicada',
    });
  };

  const openEditModal = (mod: AdminModuleDTO) => {
    setIsCreatingModule(false);
    setEditingModule(mod);
    setModForm({
      title: mod.title,
      duration: mod.duration,
      summary: mod.summary,
      description: mod.description,
      keyTakeawaysText: mod.keyTakeaways.join('\n'),
      exerciseTitle: mod.exerciseTitle,
      exerciseInstructions: mod.exerciseInstructions,
      toolBadge: mod.toolBadge,
    });
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingModule(true);
    try {
      const payload = {
        title: modForm.title,
        duration: modForm.duration,
        summary: modForm.summary,
        description: modForm.description,
        keyTakeaways: modForm.keyTakeawaysText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        exerciseTitle: modForm.exerciseTitle,
        exerciseInstructions: modForm.exerciseInstructions,
        toolBadge: modForm.toolBadge,
      };

      const url = editingModule
        ? `/api/admin/modules/${editingModule.id}`
        : '/api/admin/modules';
      const method = editingModule ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Error al guardar módulo', 'err');
        return;
      }

      if (editingModule) {
        setModules((prev) => prev.map((m) => (m.id === data.module.id ? data.module : m)));
        notify(`Módulo ${data.module.number} actualizado correctamente.`);
      } else {
        setModules((prev) => [...prev, data.module]);
        notify(`Nuevo módulo ${data.module.number} creado correctamente.`);
      }

      setEditingModule(null);
      setIsCreatingModule(false);
    } finally {
      setSavingModule(false);
    }
  };

  const handleTogglePublished = async (mod: AdminModuleDTO) => {
    const res = await fetch(`/api/admin/modules/${mod.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !mod.published }),
    });
    const data = await res.json();
    if (res.ok && data.module) {
      setModules((prev) => prev.map((m) => (m.id === mod.id ? data.module : m)));
      notify(
        `Módulo ${mod.number} ${data.module.published ? 'publicado' : 'ocultado del temario'}.`
      );
    }
  };

  const handleDeleteModule = async (mod: AdminModuleDTO) => {
    if (!window.confirm(`¿Eliminar el Módulo ${mod.number}: "${mod.title}"?`)) return;
    const res = await fetch(`/api/admin/modules/${mod.id}`, { method: 'DELETE' });
    if (res.ok) {
      setModules((prev) => prev.filter((m) => m.id !== mod.id));
      notify(`Módulo ${mod.number} eliminado.`);
    } else {
      notify('No se pudo eliminar el módulo', 'err');
    }
  };

  const handleUploadVideo = async (moduleId: string, file: File) => {
    setUploadingModuleId(moduleId);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/admin/modules/${moduleId}/video`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Error subiendo el vídeo a MinIO', 'err');
        return;
      }
      setModules((prev) => prev.map((m) => (m.id === moduleId ? data.module : m)));
      notify(`Vídeo "${file.name}" subido a MinIO correctamente.`);
    } finally {
      setUploadingModuleId(null);
    }
  };

  const handleUploadResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resourceModalModuleId || !resourceFile) return;

    setUploadingModuleId(resourceModalModuleId);
    try {
      const formData = new FormData();
      formData.append('file', resourceFile);
      formData.append('title', resourceTitle);
      formData.append('description', resourceDescription);

      const res = await fetch(`/api/admin/modules/${resourceModalModuleId}/resources`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Error al subir el PDF', 'err');
        return;
      }

      setModules((prev) =>
        prev.map((m) =>
          m.id === resourceModalModuleId
            ? { ...m, resources: [...m.resources, data.resource] }
            : m
        )
      );
      notify(`Recurso "${data.resource.filename}" subido a MinIO.`);
      setResourceModalModuleId(null);
      setResourceTitle('');
      setResourceDescription('');
      setResourceFile(null);
    } finally {
      setUploadingModuleId(null);
    }
  };

  const handleDeleteResource = async (moduleId: string, resourceId: string) => {
    const res = await fetch(`/api/admin/resources/${resourceId}`, { method: 'DELETE' });
    if (res.ok) {
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? { ...m, resources: m.resources.filter((r) => r.id !== resourceId) }
            : m
        )
      );
      notify('Archivo eliminado de MinIO y base de datos.');
    }
  };

  const handleToggleAutomation = async (key: string, current: boolean) => {
    const res = await fetch(`/api/admin/automations/${key}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !current }),
    });
    const data = await res.json();
    if (res.ok && data.automation) {
      setAutomations((prev) => prev.map((a) => (a.key === key ? data.automation : a)));
      notify('Automatización actualizada.');
    }
  };

  const handleMarkContactRead = async (id: string, read: boolean) => {
    const res = await fetch(`/api/admin/contact/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read }),
    });
    if (res.ok) {
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, read } : c)));
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(studentQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(studentQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Admin */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center"
            >
              <Cpu className="h-5 w-5 text-white" />
            </Link>
            <div>
              <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Panel de Administración
              </p>
              <p className="font-bold text-sm sm:text-base">Academia Nexa IA</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/campus"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100"
            >
              <GraduationCap className="h-4 w-4 text-indigo-400" />
              <span className="hidden sm:inline">Ver Aula Virtual</span>
            </Link>
            <a
              href={mailpitUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              <Mail className="h-4 w-4" />
              <span className="hidden sm:inline">Abrir Mailpit</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <div className="hidden md:block text-right text-xs">
              <p className="font-semibold">{adminUser.name}</p>
              <p className="text-slate-400">{adminUser.email}</p>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-red-600/80 text-slate-200 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {statusBanner && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${
              statusBanner.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Euro className="h-4 w-4 text-emerald-600" />
              Facturación total
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {formatEur(totalRevenueCents)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">{paidOrders.length} pagos confirmados</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-indigo-600" />
              Alumnos matriculados
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{students.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Acceso activo</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Progreso medio
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{averageProgress} %</p>
            <p className="text-xs text-slate-400 mt-0.5">{modules.length} módulos totales</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Award className="h-4 w-4 text-emerald-600" />
              Diplomas emitidos
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {issuedCertificatesCount}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Verificables por UUID</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm col-span-2 lg:col-span-1">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Inbox className="h-4 w-4 text-amber-600" />
              Consultas sin leer
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{unreadContactsCount}</p>
            <p className="text-xs text-slate-400 mt-0.5">{contacts.length} recibidas</p>
          </div>
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'modules' as const, label: `Módulos y MinIO (${modules.length})` },
            { id: 'students' as const, label: `Alumnos (${students.length})` },
            { id: 'orders' as const, label: `Ventas y Facturación (${orders.length})` },
            {
              id: 'emails' as const,
              label: `Emails, Automatizaciones y Contacto (${unreadContactsCount})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Módulos CRUD + MinIO */}
        {activeTab === 'modules' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Gestión de Módulos, Vídeos y PDFs (MinIO S3)
                </h2>
                <p className="text-xs text-slate-500">
                  Los cambios se reflejan inmediatamente en la web pública y el Aula Virtual.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nuevo módulo
              </button>
            </div>

            <div className="space-y-4">
              {modules.map((mod) => (
                <div
                  key={mod.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                          Módulo {String(mod.number).padStart(2, '0')}
                        </span>
                        <span className="text-xs text-slate-500">{mod.duration}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            mod.published
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {mod.published ? 'Publicado' : 'Oculto'}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{mod.title}</h3>
                      <p className="text-xs text-slate-600">{mod.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePublished(mod)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        {mod.published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Ocultar
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Publicar
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(mod)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>

                  {/* Vídeo y PDFs en MinIO */}
                  <div className="grid md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Video className="h-5 w-5 text-indigo-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">Vídeo en MinIO</p>
                          <p className="text-xs text-slate-500 truncate">
                            {mod.videoFilename || 'Sin vídeo subido'}
                          </p>
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer shrink-0">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {uploadingModuleId === mod.id ? 'Subiendo...' : 'Subir MP4'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadVideo(mod.id, f);
                          }}
                        />
                      </label>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-emerald-600" />
                          Manuales PDF ({mod.resources.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => setResourceModalModuleId(mod.id)}
                          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          + Añadir PDF
                        </button>
                      </div>
                      <div className="space-y-1">
                        {mod.resources.map((res) => (
                          <div
                            key={res.id}
                            className="flex items-center justify-between gap-2 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
                          >
                            <span className="truncate text-slate-700">
                              {res.filename} ({res.sizeLabel})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteResource(mod.id, res.id)}
                              className="text-red-500 hover:text-red-700 cursor-pointer"
                              title="Eliminar archivo"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: Alumnos */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Buscar alumno por nombre o email..."
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <a
                href="/api/admin/export?type=students"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-indigo-600 text-white"
              >
                <Download className="h-4 w-4" />
                Exportar Alumnos CSV
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Alumno</th>
                    <th className="px-5 py-3">Matriculado</th>
                    <th className="px-5 py-3">Progreso</th>
                    <th className="px-5 py-3">Diploma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{stu.name}</p>
                        <p className="text-xs text-slate-500">{stu.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{stu.enrolledAt}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600"
                              style={{ width: `${stu.progressPercent}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-slate-700">
                            {stu.completedCount}/{stu.totalPublished} ({stu.progressPercent} %)
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        {stu.certificateCode ? (
                          <Link
                            href={`/verify/${stu.certificateCode}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Verificado</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">En curso</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Ventas */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Registro de Pedidos y Facturación</h2>
              <a
                href="/api/admin/export?type=orders"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-indigo-600 text-white"
              >
                <Download className="h-4 w-4" />
                Exportar Ventas CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-5 py-3">Cliente</th>
                    <th className="px-5 py-3">Base / IVA</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Estado</th>
                    <th className="px-5 py-3">Stripe Session</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-xs text-slate-600">{ord.createdAt}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{ord.studentName}</p>
                        <p className="text-xs text-slate-500">{ord.studentEmail}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatEur(ord.baseAmountCents)} + {formatEur(ord.vatAmountCents)} IVA
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatEur(ord.amountCents)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            ord.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-slate-500">
                        {ord.stripeSessionId || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Emails, Automatizaciones y Contacto */}
        {activeTab === 'emails' && (
          <div className="space-y-6">
            {/* Automatizaciones */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Automatizaciones Transaccionales</h2>
                <a
                  href={mailpitUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>Inspeccionar bandeja SMTP en Mailpit</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {automations.map((auto) => (
                  <div
                    key={auto.key}
                    className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-700">{auto.key}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleAutomation(auto.key, auto.enabled)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          auto.enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {auto.enabled ? 'Activa' : 'Pausada'}
                      </button>
                    </div>
                    <p className="font-bold text-sm text-slate-900">{auto.name}</p>
                    <p className="text-xs text-slate-500">{auto.trigger}</p>
                    <p className="text-xs text-slate-700 italic pt-1">“{auto.subject}”</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Consultas de Contacto */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Buzón de Consultas Web</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className={`p-5 flex flex-wrap items-start justify-between gap-4 ${
                      c.read ? 'bg-white' : 'bg-indigo-50/40'
                    }`}
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{c.name}</span>
                        <span className="text-xs text-slate-500">({c.email})</span>
                        {!c.read && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                            Nuevo
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-700">{c.message}</p>
                      <p className="text-xs text-slate-400">{c.createdAt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleMarkContactRead(c.id, !c.read)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                    >
                      {c.read ? 'Marcar no leído' : 'Marcar como leído'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Historial de Emails */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">Registro de Emails Enviados</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3">Fecha</th>
                      <th className="px-5 py-3">Destinatario</th>
                      <th className="px-5 py-3">Tipo</th>
                      <th className="px-5 py-3">Asunto</th>
                      <th className="px-5 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {emailLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-5 py-3 text-xs text-slate-500">{log.createdAt}</td>
                        <td className="px-5 py-3 text-xs">
                          <p className="font-semibold text-slate-900">{log.recipientName}</p>
                          <p className="text-slate-500">{log.recipientEmail}</p>
                        </td>
                        <td className="px-5 py-3 text-xs font-mono text-indigo-700">{log.type}</td>
                        <td className="px-5 py-3 text-xs text-slate-700">{log.subject}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              log.status === 'SENT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Módulo */}
      {(isCreatingModule || editingModule) && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-lg text-slate-900">
                {editingModule ? `Editar Módulo ${editingModule.number}` : 'Crear Nuevo Módulo'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingModule(null);
                  setIsCreatingModule(false);
                }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Título del módulo
                  </label>
                  <input
                    type="text"
                    value={modForm.title}
                    onChange={(e) => setModForm({ ...modForm, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duración (MM:SS)
                  </label>
                  <input
                    type="text"
                    value={modForm.duration}
                    onChange={(e) => setModForm({ ...modForm, duration: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Etiqueta de herramientas
                </label>
                <input
                  type="text"
                  value={modForm.toolBadge}
                  onChange={(e) => setModForm({ ...modForm, toolBadge: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resumen corto
                </label>
                <input
                  type="text"
                  value={modForm.summary}
                  onChange={(e) => setModForm({ ...modForm, summary: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descripción completa
                </label>
                <textarea
                  rows={3}
                  value={modForm.description}
                  onChange={(e) => setModForm({ ...modForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Puntos clave (uno por línea)
                </label>
                <textarea
                  rows={3}
                  value={modForm.keyTakeawaysText}
                  onChange={(e) => setModForm({ ...modForm, keyTakeawaysText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Título del ejercicio práctico
                  </label>
                  <input
                    type="text"
                    value={modForm.exerciseTitle}
                    onChange={(e) => setModForm({ ...modForm, exerciseTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Instrucciones del ejercicio
                  </label>
                  <input
                    type="text"
                    value={modForm.exerciseInstructions}
                    onChange={(e) =>
                      setModForm({ ...modForm, exerciseInstructions: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingModule(null);
                    setIsCreatingModule(false);
                  }}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingModule}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                >
                  {savingModule ? 'Guardando...' : 'Guardar módulo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Subir PDF a MinIO */}
      {resourceModalModuleId && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Subir Manual PDF a MinIO</h3>
              <button
                type="button"
                onClick={() => setResourceModalModuleId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUploadResource} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título visible para el alumno
                </label>
                <input
                  type="text"
                  value={resourceTitle}
                  onChange={(e) => setResourceTitle(e.target.value)}
                  placeholder="Ej. Guía de Prompts Avanzados"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descripción breve
                </label>
                <input
                  type="text"
                  value={resourceDescription}
                  onChange={(e) => setResourceDescription(e.target.value)}
                  placeholder="Plantilla práctica lista para copiar..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Archivo PDF
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setResourceFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={Boolean(uploadingModuleId)}
                className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                {uploadingModuleId ? 'Subiendo a MinIO...' : 'Subir archivo'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

