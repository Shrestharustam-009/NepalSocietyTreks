"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  FileText,
  FileUp,
  Filter,
  Globe,
  KeyRound,
  Languages,
  Loader2,
  Lock,
  Mountain,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import { authFetch } from "@/lib/auth/client";
import type { BotConfigPublicDTO } from "@/lib/trip-import/botConfig";
import {
  BOT_TONE_PRESETS,
  type BotToneId,
} from "@/lib/trip-import/botTonePresets";
import {
  CURATED_GEMINI_MODELS,
  normalizeGeminiModelId,
  type GeminiModelOption,
} from "@/lib/trip-import/geminiModels";
import type {
  BotExtractedItem,
  BotImportJobDTO,
  BotImportMode,
  BotLanguageMode,
  DuplicatePolicy,
} from "@/lib/trip-import/botTypes";
import AdminShell, { type AdminIdentityDTO } from "./AdminShell";
import BotPreviewItemCard, { targetMeta } from "./BotPreviewItemCard";

type InputTab = "files" | "paste" | "urls";

interface PendingUploadItem {
  id: string;
  label: string;
  sizeBytes: number;
  file?: File;
  url?: string;
}

const ACTIVE_JOB_STATUSES = new Set([
  "QUEUED",
  "EXTRACTING",
  "OUTLINING",
  "PROCESSING",
  "COMMITTING",
]);

function formatBytes(bytes: number): string {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export default function AdminBotStudioClient({
  admin,
  permissions,
  canWriteTrips,
  canWriteJournal,
  initialConfig,
  initialJobs,
}: {
  admin: AdminIdentityDTO;
  permissions: readonly string[];
  canWriteTrips: boolean;
  canWriteJournal: boolean;
  initialConfig: BotConfigPublicDTO;
  initialJobs: BotImportJobDTO[];
}) {
  const router = useRouter();
  const [locking, setLocking] = useState(false);

  async function handleLockStudio() {
    setLocking(true);
    try {
      await authFetch("/api/admin/bot/unlock", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  }
  // ── API Keys & Engine Settings State ───────────────────────────────────────
  const [config, setConfig] = useState<BotConfigPublicDTO>(initialConfig);
  const [showKeyPanel, setShowKeyPanel] = useState<boolean>(
    !initialConfig.gemini.configured && !initialConfig.openai.configured
  );
  const [geminiKeyInput, setGeminiKeyInput] = useState("");
  const [showGeminiPlain, setShowGeminiPlain] = useState(false);
  const initialModelId = normalizeGeminiModelId(
    initialConfig.geminiModel || "gemini-2.5-flash"
  );
  const initialIsPreset = CURATED_GEMINI_MODELS.some(
    (m) => m.id === initialModelId
  );
  const [geminiModelInput, setGeminiModelInput] = useState(initialModelId);
  const [useCustomGeminiModel, setUseCustomGeminiModel] = useState(
    !initialIsPreset
  );
  const [liveGeminiModels, setLiveGeminiModels] = useState<GeminiModelOption[]>(
    []
  );
  const [loadingModels, setLoadingModels] = useState(false);
  const [openaiKeyInput, setOpenaiKeyInput] = useState("");
  const [unsplashKeyInput, setUnsplashKeyInput] = useState("");
  const [pexelsKeyInput, setPexelsKeyInput] = useState("");
  const [eurRateInput, setEurRateInput] = useState(
    String(initialConfig.eurExchangeRate || 145)
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [configNotice, setConfigNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // ── Clean 3-Tab Input + Collapsible Advanced Options ───────────────────────
  const [inputTab, setInputTab] = useState<InputTab>("files");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mode, setMode] = useState<BotImportMode>(
    canWriteTrips ? "auto" : "journal"
  );
  const [tone, setTone] = useState<BotToneId>("editorial");
  const [customTone, setCustomTone] = useState("");
  const [languageMode, setLanguageMode] = useState<BotLanguageMode>(
    initialConfig.defaultLanguageMode || "translate_to_en"
  );
  const [duplicatePolicy, setDuplicatePolicy] =
    useState<DuplicatePolicy>("update_draft");
  const [autoLinkMedia, setAutoLinkMedia] = useState(true);
  const [autoLinkGuides, setAutoLinkGuides] = useState(true);
  const [previewBeforeSave, setPreviewBeforeSave] = useState(true);

  // Input buffers
  const [dragOver, setDragOver] = useState(false);
  const [stagedItems, setStagedItems] = useState<PendingUploadItem[]>([]);
  const [stageNotice, setStageNotice] = useState<string | null>(null);
  const [pasteLabel, setPasteLabel] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [urlLines, setUrlLines] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Background Jobs, Selective Import, Publish & Rollback State ────────────
  const [jobs, setJobs] = useState<BotImportJobDTO[]>(initialJobs);
  const [selectedByJob, setSelectedByJob] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const j of initialJobs) {
      if (j.status === "READY_FOR_REVIEW") {
        init[j.id] = j.extractedItems
          .filter((i) => i.selectedByDefault)
          .map((i) => i.itemId);
      }
    }
    return init;
  });
  const [expandedSkipped, setExpandedSkipped] = useState<Record<string, boolean>>({});
  const [committingJobId, setCommittingJobId] = useState<string | null>(null);
  const [confirmPublishJobId, setConfirmPublishJobId] = useState<string | null>(null);
  const [confirmRollbackJobId, setConfirmRollbackJobId] = useState<string | null>(null);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [jobNotice, setJobNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  // ── Active Step Highlight for Guided 3-Step Strip ──────────────────────────
  const hasReadyJobs = jobs.some((j) => j.status === "READY_FOR_REVIEW");
  const hasCompletedJobs = jobs.some((j) => j.status === "COMPLETED");
  const activeStep = hasReadyJobs ? 2 : hasCompletedJobs && stagedItems.length === 0 ? 3 : 1;

  // ── Live Polling for Active Background Jobs ────────────────────────────────
  const hasActiveJobs = jobs.some((j) => ACTIVE_JOB_STATUSES.has(j.status));

  const refreshJobs = useCallback(async () => {
    try {
      const res = await authFetch("/api/admin/bot/jobs", { method: "GET" });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; jobs?: BotImportJobDTO[] };
      if (!data.ok || !Array.isArray(data.jobs)) return;
      const incoming = data.jobs;
      setJobs(incoming);
      setSelectedByJob((prev) => {
        const next = { ...prev };
        for (const j of incoming) {
          if (j.status === "READY_FOR_REVIEW" && !(j.id in next)) {
            next[j.id] = j.extractedItems
              .filter((i) => i.selectedByDefault)
              .map((i) => i.itemId);
          }
        }
        return next;
      });
    } catch {}
  }, []);

  useEffect(() => {
    if (!hasActiveJobs) return;
    const timer = setInterval(() => {
      void refreshJobs();
    }, 2200);
    return () => clearInterval(timer);
  }, [hasActiveJobs, refreshJobs]);

  // ── API Key Handlers ───────────────────────────────────────────────────────
  async function handleSaveConfig(extra?: { clearGeminiKey?: boolean }) {
    setSavingConfig(true);
    setConfigNotice(null);
    try {
      const eurNum = Number.parseFloat(eurRateInput);
      const res = await authFetch("/api/admin/bot/config", {
        method: "PUT",
        body: JSON.stringify({
          ...(geminiKeyInput.trim() ? { geminiApiKey: geminiKeyInput.trim() } : {}),
          ...(openaiKeyInput.trim() ? { openaiApiKey: openaiKeyInput.trim() } : {}),
          ...(unsplashKeyInput.trim() ? { unsplashKey: unsplashKeyInput.trim() } : {}),
          ...(pexelsKeyInput.trim() ? { pexelsKey: pexelsKeyInput.trim() } : {}),
          geminiModel: geminiModelInput,
          eurExchangeRate: Number.isFinite(eurNum) ? eurNum : 145,
          defaultLanguageMode: languageMode,
          ...extra,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: BotConfigPublicDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.config) {
        setConfigNotice({
          ok: false,
          text: data.error || "Could not save API settings.",
        });
      } else {
        setConfig(data.config);
        setGeminiKeyInput("");
        setOpenaiKeyInput("");
        setUnsplashKeyInput("");
        setPexelsKeyInput("");
        setConfigNotice({
          ok: true,
          text: "Encrypted API keys & engine defaults saved cleanly.",
        });
      }
    } catch {
      setConfigNotice({ ok: false, text: "Network error while saving settings." });
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleLoadLiveModels() {
    setLoadingModels(true);
    setConfigNotice(null);
    try {
      const res = await authFetch("/api/admin/bot/config", {
        method: "POST",
        body: JSON.stringify({
          action: "list_models",
          ...(geminiKeyInput.trim() ? { geminiApiKey: geminiKeyInput.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        models?: GeminiModelOption[];
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setConfigNotice({
          ok: false,
          text: data.message || "Could not fetch live Gemini models.",
        });
      } else {
        const fetched = Array.isArray(data.models) ? data.models : [];
        setLiveGeminiModels(fetched);
        setConfigNotice({
          ok: true,
          text:
            data.message || `Loaded ${fetched.length} live Gemini model(s).`,
        });
      }
    } catch {
      setConfigNotice({
        ok: false,
        text: "Network error loading live Gemini models.",
      });
    } finally {
      setLoadingModels(false);
    }
  }

  async function handleTestGeminiKey() {
    setTestingKey(true);
    setConfigNotice(null);
    try {
      const res = await authFetch("/api/admin/bot/config", {
        method: "POST",
        body: JSON.stringify({
          ...(geminiKeyInput.trim() ? { geminiApiKey: geminiKeyInput.trim() } : {}),
          geminiModel: geminiModelInput,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      setConfigNotice({
        ok: Boolean(data.ok),
        text: data.message || (data.ok ? "Gemini key verified!" : "Key test failed."),
      });
    } catch {
      setConfigNotice({ ok: false, text: "Network error testing Gemini API." });
    } finally {
      setTestingKey(false);
    }
  }

  // ── Guard Before Launching ─────────────────────────────────────────────────
  function ensureEngineReady(): boolean {
    if (!config.gemini.configured && !config.openai.configured) {
      setShowKeyPanel(true);
      setConfigNotice({
        ok: false,
        text: "Please save your Gemini API key below before running extractions.",
      });
      return false;
    }
    return true;
  }

  // ── Files / URLs Staging & Direct Paste Launch ─────────────────────────────
  const addFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const valid = Array.from(files).filter((f) =>
        /\.(pdf|docx|txt|md|markdown|zip)$/i.test(f.name)
      );
      if (valid.length === 0) {
        setStageNotice(
          "Supported formats: .pdf, .docx, .txt, .md, and .zip content bundles."
        );
        return;
      }

      const existingKeys = new Set(
        stagedItems
          .filter((q) => q.file)
          .map((q) => `${q.file!.name.toLowerCase()}::${q.file!.size}`)
      );

      const next: PendingUploadItem[] = [];
      let skippedDup = 0;
      for (let idx = 0; idx < valid.length; idx++) {
        const f = valid[idx]!;
        const key = `${f.name.toLowerCase()}::${f.size}`;
        if (existingKeys.has(key)) {
          skippedDup += 1;
          continue;
        }
        existingKeys.add(key);
        next.push({
          id: `file-${Date.now()}-${idx}-${f.name}`,
          label: f.name,
          sizeBytes: f.size,
          file: f,
        });
      }

      if (next.length > 0) setStagedItems((prev) => [...prev, ...next]);
      setStageNotice(
        skippedDup > 0
          ? `Pre-flight guardrail: skipped ${skippedDup} duplicate file(s) already staged.`
          : null
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [stagedItems]
  );

  async function handleLaunchPastedText() {
    if (submitting || pasteText.trim().length < 40) return;
    if (!ensureEngineReady()) return;

    setSubmitting(true);
    setJobNotice(null);
    try {
      const res = await authFetch("/api/admin/bot/jobs", {
        method: "POST",
        body: JSON.stringify({
          rawText: pasteText.trim(),
          sourceLabel: pasteLabel.trim() || "Pasted Itinerary / Notes",
          mode,
          tone,
          customTone: customTone.trim(),
          languageMode,
          duplicatePolicy,
          autoLinkMedia,
          autoLinkGuides,
          autoCommit: !previewBeforeSave,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.job) {
        setJobNotice({
          ok: false,
          text: json.error || "Could not start pasted-text extraction.",
        });
      } else {
        setJobs((prev) => [json.job!, ...prev]);
        setPasteText("");
        setPasteLabel("");
      }
    } catch {
      setJobNotice({ ok: false, text: "Network error starting extraction." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLaunchUrlsNow() {
    const urls = urlLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^https?:\/\//i.test(l));
    if (urls.length === 0 || submitting) return;
    if (!ensureEngineReady()) return;

    setSubmitting(true);
    setJobNotice(null);
    const createdJobs: BotImportJobDTO[] = [];
    for (const u of urls) {
      try {
        const res = await authFetch("/api/admin/bot/jobs", {
          method: "POST",
          body: JSON.stringify({
            url: u,
            mode,
            tone,
            customTone: customTone.trim(),
            languageMode,
            duplicatePolicy,
            autoLinkMedia,
            autoLinkGuides,
            autoCommit: !previewBeforeSave,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          job?: BotImportJobDTO;
          error?: string;
        };
        if (res.ok && json.ok && json.job) createdJobs.push(json.job);
        else setJobNotice({ ok: false, text: `${u}: ${json.error || "Failed"}` });
      } catch {
        setJobNotice({ ok: false, text: `${u}: Network error` });
      }
    }
    if (createdJobs.length > 0) {
      setJobs((prev) => [...createdJobs, ...prev]);
      setUrlLines("");
    }
    setSubmitting(false);
  }

  async function handleLaunchStagedFiles() {
    if (submitting || stagedItems.length === 0) return;
    if (!ensureEngineReady()) return;

    setSubmitting(true);
    setJobNotice(null);

    const createdJobs: BotImportJobDTO[] = [];
    const remaining: PendingUploadItem[] = [];

    for (const item of stagedItems) {
      if (!item.file) continue;
      try {
        const fd = new FormData();
        fd.append("file", item.file);
        fd.append("mode", mode);
        fd.append("tone", tone);
        if (customTone.trim()) fd.append("customTone", customTone.trim());
        fd.append("languageMode", languageMode);
        fd.append("duplicatePolicy", duplicatePolicy);
        fd.append("autoLinkMedia", String(autoLinkMedia));
        fd.append("autoLinkGuides", String(autoLinkGuides));
        fd.append("autoCommit", String(!previewBeforeSave));
        const res = await authFetch("/api/admin/bot/jobs", {
          method: "POST",
          body: fd,
        });
        const json = (await res.json()) as {
          ok?: boolean;
          job?: BotImportJobDTO;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.job) {
          setJobNotice({
            ok: false,
            text: `${item.label}: ${json.error || "Could not start extraction."}`,
          });
          remaining.push(item);
        } else {
          createdJobs.push(json.job);
        }
      } catch {
        setJobNotice({ ok: false, text: `${item.label}: Upload/network error.` });
        remaining.push(item);
      }
    }

    if (createdJobs.length > 0) setJobs((prev) => [...createdJobs, ...prev]);
    setStagedItems(remaining);
    setSubmitting(false);
  }

  // ── Job Controls: Cancel / Retry / Commit / Publish / Rollback / Delete ────
  async function handleCancelJob(jobId: string) {
    setBusyJobId(jobId);
    try {
      const res = await authFetch(`/api/admin/bot/jobs/${jobId}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = (await res.json()) as { ok?: boolean; job?: BotImportJobDTO };
      if (res.ok && data.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job! : j)));
      }
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleRetryJob(jobId: string) {
    if (!ensureEngineReady()) return;
    setBusyJobId(jobId);
    setJobNotice(null);
    try {
      const res = await authFetch(`/api/admin/bot/jobs/${jobId}/retry`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        job?: BotImportJobDTO;
        error?: string;
      };
      if (res.ok && data.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job! : j)));
      } else {
        setJobNotice({ ok: false, text: data.error || "Could not retry job." });
      }
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleCommitJob(job: BotImportJobDTO, publishNow: boolean) {
    const selectedIds = selectedByJob[job.id] ?? [];
    if (selectedIds.length === 0) return;

    setCommittingJobId(job.id);
    setConfirmPublishJobId(null);
    setJobNotice(null);
    try {
      const res = await authFetch(`/api/admin/bot/jobs/${job.id}/commit`, {
        method: "POST",
        body: JSON.stringify({
          selectedItemIds: selectedIds,
          duplicatePolicy,
          publishNow,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.job) {
        setJobNotice({
          ok: false,
          text: data.error || "Failed to import selected items.",
        });
      } else {
        setJobs((prev) => prev.map((j) => (j.id === job.id ? data.job! : j)));
        setJobNotice({
          ok: true,
          text: publishNow
            ? "Selected items imported and published live!"
            : "Selected items saved cleanly as Drafts.",
        });
      }
    } catch {
      setJobNotice({ ok: false, text: "Network error committing selected items." });
    } finally {
      setCommittingJobId(null);
    }
  }

  async function handleRollbackJob(jobId: string) {
    setBusyJobId(jobId);
    setConfirmRollbackJobId(null);
    setJobNotice(null);
    try {
      const res = await authFetch(`/api/admin/bot/jobs/${jobId}/rollback`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        deletedCount?: number;
        job?: BotImportJobDTO;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.job) {
        setJobNotice({
          ok: false,
          text: data.error || "Could not undo imported drafts.",
        });
      } else {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job! : j)));
        setSelectedByJob((prev) => ({
          ...prev,
          [jobId]: data.job!.extractedItems.map((i) => i.itemId),
        }));
        setJobNotice({
          ok: true,
          text: `Undid import: removed ${data.deletedCount ?? 0} newly created record(s).`,
        });
      }
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleDeleteJob(jobId: string) {
    await authFetch(`/api/admin/bot/jobs/${jobId}`, { method: "DELETE" }).catch(
      () => {}
    );
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  }

  function toggleItemSelection(jobId: string, itemId: string) {
    setSelectedByJob((prev) => {
      const current = new Set(prev[jobId] ?? []);
      if (current.has(itemId)) current.delete(itemId);
      else current.add(itemId);
      return { ...prev, [jobId]: Array.from(current) };
    });
  }

  function setAllSelection(job: BotImportJobDTO, selectAll: boolean) {
    setSelectedByJob((prev) => ({
      ...prev,
      [job.id]: selectAll ? job.extractedItems.map((i) => i.itemId) : [],
    }));
  }

  function exportJobReport(job: BotImportJobDTO) {
    const lines: string[] = [
      `# Kushal bot V5 — Import Sign-Off Report`,
      `Source: ${job.sourceName}`,
      `Status: ${job.status}`,
      `Generated: ${new Date().toLocaleString()}`,
      "",
    ];
    if (job.outlineSummary) {
      lines.push("## Document Outline Summary", job.outlineSummary, "");
    }
    if (job.skippedSections.length > 0) {
      lines.push("## Filtered / Ignored Irrelevant Sections");
      for (const s of job.skippedSections) {
        lines.push(`- **${s.title}**: ${s.reason}`);
      }
      lines.push("");
    }
    lines.push("## Extracted & Routed Items");
    for (const item of job.extractedItems) {
      lines.push(`### ${item.title} (${item.targetType.toUpperCase()})`);
      lines.push(`- Slug: \`${item.slug}\` · Readiness: **${item.readinessScore}%**`);
      if (item.missingRequired.length > 0) {
        lines.push(`- Missing Fields: ${item.missingRequired.join(", ")}`);
      }
      if (item.reviewFlags.length > 0) {
        lines.push("- Fact-Check Flags:");
        for (const f of item.reviewFlags) lines.push(`  - ${f}`);
      }
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kushals-bot-v5-${job.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const pasteWordCount = pasteText.trim()
    ? pasteText.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const activeToneLabel =
    BOT_TONE_PRESETS.find((t) => t.id === tone)?.label ?? "Balanced Editorial";

  return (
    <AdminShell
      admin={admin}
      permissions={permissions}
      title="Kushal bot V5"
      subtitle="Drop huge brochures, paste WhatsApp/email itineraries, or queue URLs — edit inline, pick photos, AI-fill missing fields, and publish in 1 click."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              config.gemini.configured
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {config.gemini.configured
                ? `Gemini Ready (${config.geminiModel})`
                : "Gemini Key Required"}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setShowKeyPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:border-[#f05e25] cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#f05e25]" />
            <span>{showKeyPanel ? "Hide API Keys" : "API Keys & Settings"}</span>
          </button>

          <button
            type="button"
            disabled={locking}
            onClick={() => void handleLockStudio()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-700 cursor-pointer"
            title="Lock Kushal bot V5 Studio"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{locking ? "Locking…" : "Lock Studio"}</span>
          </button>
        </div>
      }
    >
      {/* ── Guided 3-Step Workflow Strip ─────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            step: 1,
            title: "1. Add Content",
            desc: "Upload PDF/DOCX/ZIP, paste WhatsApp/email text, or add URLs",
          },
          {
            step: 2,
            title: "2. Review & Quick-Edit",
            desc: "Pick photos, tweak prices/targets, or click AI Fill Missing",
          },
          {
            step: 3,
            title: "3. Import or Publish",
            desc: "Save safely as Drafts, Publish Live, or Undo in 1 click",
          },
        ].map((s) => {
          const isCurrent = activeStep === s.step;
          return (
            <div
              key={s.step}
              className={`rounded-2xl border px-4 py-3 transition-colors ${
                isCurrent
                  ? "border-[#f05e25] bg-orange-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <p
                className={`text-xs font-bold ${
                  isCurrent ? "text-[#d94e18]" : "text-slate-900"
                }`}
              >
                {s.title}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">{s.desc}</p>
            </div>
          );
        })}
      </div>

      {/* ── Built-in Encrypted API Key Manager Panel ─────────────────────── */}
      {showKeyPanel && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div className="space-y-0.5">
              <h2 className="inline-flex items-center gap-2 font-heading text-base font-bold text-slate-900">
                <Settings2 className="h-4 w-4 text-[#f05e25]" />
                <span>API Keys &amp; Engine Settings (AES-256-GCM Encrypted)</span>
              </h2>
              <p className="text-xs text-slate-600">
                Paste your Google Gemini API key here — encrypted in PostgreSQL with automatic{" "}
                <code className="font-mono text-[11px]">.env</code> fallback.
              </p>
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#104b87] hover:bg-blue-100"
            >
              <span>Get Free Gemini Key</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {configNotice && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                configNotice.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {configNotice.text}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-900">
                  Gemini API Key (Primary Engine)
                </label>
                {config.gemini.configured ? (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {config.gemini.masked} ({config.gemini.source})
                  </span>
                ) : (
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                    Not Configured
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showGeminiPlain ? "text" : "password"}
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder="AIzaSy... (AI Studio) or AQ.Ab... (Vertex AI Express)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-9 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiPlain((v) => !v)}
                  aria-label="Toggle visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showGeminiPlain ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px] gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-semibold text-slate-600">
                      Gemini Model
                    </label>
                    <button
                      type="button"
                      disabled={loadingModels || savingConfig}
                      onClick={() => void handleLoadLiveModels()}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#104b87] hover:underline disabled:opacity-50 cursor-pointer"
                      title="Fetch all live Gemini models available on your API key"
                    >
                      {loadingModels ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      <span>{loadingModels ? "Loading…" : "Load Live Models"}</span>
                    </button>
                  </div>
                  <select
                    value={
                      useCustomGeminiModel
                        ? "__custom__"
                        : geminiModelInput
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__custom__") {
                        setUseCustomGeminiModel(true);
                      } else {
                        setUseCustomGeminiModel(false);
                        setGeminiModelInput(val);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                  >
                    {liveGeminiModels.length > 0 && (
                      <optgroup label="Live Models Available on Your Key">
                        {liveGeminiModels.map((m) => (
                          <option key={`live-${m.id}`} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Gemini 3.5 & 3.x Series">
                      {CURATED_GEMINI_MODELS.filter((m) => m.group === "gemini-3").map(
                        (m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        )
                      )}
                    </optgroup>
                    <optgroup label="Gemini 2.5 Series">
                      {CURATED_GEMINI_MODELS.filter((m) => m.group === "gemini-2.5").map(
                        (m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        )
                      )}
                    </optgroup>
                    <optgroup label="Gemini 2.0 & Auto-Latest">
                      {CURATED_GEMINI_MODELS.filter((m) => m.group === "gemini-2.0").map(
                        (m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        )
                      )}
                    </optgroup>
                    <optgroup label="Other / Future Releases">
                      <option value="__custom__">Custom Model ID…</option>
                    </optgroup>
                  </select>
                  {useCustomGeminiModel && (
                    <input
                      type="text"
                      value={geminiModelInput}
                      onChange={(e) => setGeminiModelInput(e.target.value)}
                      placeholder="e.g. gemini-3.5-pro or gemini-3.5-flash"
                      className="mt-1.5 w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    EUR → NPR Rate
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={500}
                    step="0.5"
                    value={eurRateInput}
                    onChange={(e) => setEurRateInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                  />
                </div>
              </div>
              {config.gemini.source === "database" && (
                <button
                  type="button"
                  onClick={() => void handleSaveConfig({ clearGeminiKey: true })}
                  disabled={savingConfig}
                  className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                >
                  Remove stored Gemini key
                </button>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-900">
                Optional Failover &amp; Stock Photo APIs
              </p>
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <span className="font-medium text-slate-600">
                      OpenAI API Key (Text Failover)
                    </span>
                    {config.openai.configured && (
                      <span className="text-emerald-700 font-semibold">
                        {config.openai.masked}
                      </span>
                    )}
                  </div>
                  <input
                    type="password"
                    value={openaiKeyInput}
                    onChange={(e) => setOpenaiKeyInput(e.target.value)}
                    placeholder="sk-... (optional)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-0.5">
                      <span className="font-medium text-slate-600">Unsplash Key</span>
                      {config.unsplash.configured && (
                        <span className="text-emerald-700 font-semibold">Saved</span>
                      )}
                    </div>
                    <input
                      type="password"
                      value={unsplashKeyInput}
                      onChange={(e) => setUnsplashKeyInput(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-0.5">
                      <span className="font-medium text-slate-600">Pexels Key</span>
                      {config.pexels.configured && (
                        <span className="text-emerald-700 font-semibold">Saved</span>
                      )}
                    </div>
                    <input
                      type="password"
                      value={pexelsKeyInput}
                      onChange={(e) => setPexelsKeyInput(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 outline-none focus:border-[#104b87]"
                    />
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Embedded DOCX/ZIP photos &amp; Wikimedia Commons work automatically with zero keys.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleTestGeminiKey()}
              disabled={testingKey || savingConfig}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#104b87] disabled:opacity-50 cursor-pointer"
            >
              {testingKey ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#104b87]" />
              )}
              <span>Test Gemini Connection</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveConfig()}
              disabled={savingConfig || !canWriteTrips}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#071526] hover:bg-[#104b87] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {savingConfig ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5 text-[#ff8a50]" />
              )}
              <span>Save Encrypted Keys</span>
            </button>
          </div>
        </section>
      )}

      {/* ── Step 1: Clean 3-Tab Input Card + Collapsible Advanced Options ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        {/* Input Method Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInputTab("files")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                inputTab === "files"
                  ? "bg-[#071526] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#f05e25]"
              }`}
            >
              <FileUp className="h-4 w-4" />
              <span>Upload Files / ZIP</span>
            </button>
            <button
              type="button"
              onClick={() => setInputTab("paste")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                inputTab === "paste"
                  ? "bg-[#071526] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#f05e25]"
              }`}
            >
              <ClipboardPaste className="h-4 w-4" />
              <span>Paste Text / WhatsApp / Email</span>
            </button>
            <button
              type="button"
              onClick={() => setInputTab("urls")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                inputTab === "urls"
                  ? "bg-[#071526] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#f05e25]"
              }`}
            >
              <Globe className="h-4 w-4" />
              <span>Import From URLs</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#104b87] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#104b87]" />
            <span>
              {mode === "auto" ? "Auto-Route" : mode.toUpperCase()} ·{" "}
              {languageMode === "translate_to_en" ? "Translate → EN" : "Keep Lang"} ·{" "}
              {activeToneLabel.split(" ")[0]}
            </span>
            {showAdvanced ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Collapsible Advanced Options Drawer */}
        {showAdvanced && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-800 mr-1">
                Destination Mode:
              </span>
              {canWriteTrips && (
                <>
                  <button
                    type="button"
                    onClick={() => setMode("auto")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      mode === "auto"
                        ? "bg-[#f05e25] text-white"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Smart Auto-Route (Whole Site)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("trip")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      mode === "trip"
                        ? "bg-[#071526] text-white"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <Mountain className="h-3.5 w-3.5" />
                    <span>Trips Only</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("guide")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      mode === "guide"
                        ? "bg-[#071526] text-white"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Travel Info</span>
                  </button>
                </>
              )}
              {canWriteJournal && (
                <button
                  type="button"
                  onClick={() => setMode("journal")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    mode === "journal"
                      ? "bg-[#071526] text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Blog / Journal</span>
                </button>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
                  Brand Writing Tone
                </label>
                <select
                  value={tone}
                  disabled={submitting}
                  onChange={(e) => setTone(e.target.value as BotToneId)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#104b87]"
                >
                  {BOT_TONE_PRESETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                {tone === "custom" && (
                  <input
                    type="text"
                    value={customTone}
                    onChange={(e) => setCustomTone(e.target.value)}
                    placeholder="Custom tone instructions..."
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                  />
                )}
              </div>

              <div>
                <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 mb-1">
                  <Languages className="h-3.5 w-3.5 text-[#104b87]" />
                  <span>Source Language Mode</span>
                </label>
                <select
                  value={languageMode}
                  disabled={submitting}
                  onChange={(e) =>
                    setLanguageMode(e.target.value as BotLanguageMode)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#104b87]"
                >
                  <option value="translate_to_en">
                    Translate to Clean English Base (Recommended)
                  </option>
                  <option value="keep_source">Keep Original Document Language</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
                  Duplicate Slug Policy
                </label>
                <select
                  value={duplicatePolicy}
                  disabled={submitting}
                  onChange={(e) =>
                    setDuplicatePolicy(e.target.value as DuplicatePolicy)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#104b87]"
                >
                  <option value="update_draft">
                    Update Existing Draft (Protect Published)
                  </option>
                  <option value="skip">Skip If Already Exists</option>
                  <option value="create_new">Create New Copy (-2, -3)</option>
                </select>
              </div>

              <div className="flex flex-col justify-center gap-1.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={previewBeforeSave}
                    onChange={(e) => setPreviewBeforeSave(e.target.checked)}
                    className="accent-[#f05e25]"
                  />
                  <span>Preview &amp; Quick-Edit first</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoLinkMedia}
                    onChange={(e) => setAutoLinkMedia(e.target.checked)}
                    className="accent-[#f05e25]"
                  />
                  <span>Extract DOCX/ZIP + WebP media</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoLinkGuides}
                    onChange={(e) => setAutoLinkGuides(e.target.checked)}
                    className="accent-[#f05e25]"
                  />
                  <span>Auto-link Travel Info guides</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {stageNotice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
            <span>{stageNotice}</span>
            <button
              type="button"
              onClick={() => setStageNotice(null)}
              className="font-semibold text-amber-800 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: UPLOAD FILES / ZIP */}
        {inputTab === "files" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-2 border-dashed p-6 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                dragOver
                  ? "border-[#f05e25] bg-orange-50/50"
                  : "border-slate-300 bg-slate-50"
              }`}
            >
              <div className="space-y-1">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileUp className="h-4 w-4 text-[#f05e25]" />
                  <span>Drag &amp; Drop Huge PDFs, Word Docs, TXT/MD, or ZIP Folders</span>
                </p>
                <p className="text-xs text-slate-600">
                  Single files up to <strong>50 MB</strong> (PDFs &gt; 8 MB stream via Gemini Files API) ·{" "}
                  <strong>200 MB .zip</strong> folders · Automatic embedded photo extraction.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.markdown,.zip,application/pdf,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={submitting}
                onChange={(e) => addFiles(e.target.files)}
                className="text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-[#f05e25] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#d94e18] cursor-pointer"
              />
            </div>

            {stagedItems.length > 0 && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    Ready to Extract ({stagedItems.length} file{stagedItems.length === 1 ? "" : "s"})
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleLaunchStagedFiles()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {submitting
                        ? "Uploading & Starting…"
                        : `Extract & Auto-Route (${stagedItems.length})`}
                    </span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {stagedItems.map((s) => (
                    <div
                      key={s.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    >
                      {s.label.toLowerCase().endsWith(".zip") ? (
                        <FileArchive className="h-3.5 w-3.5 text-[#104b87]" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-[#f05e25]" />
                      )}
                      <span className="font-medium text-slate-900 max-w-[260px] truncate">
                        {s.label}
                      </span>
                      {s.sizeBytes > 0 && (
                        <span className="text-[11px] text-slate-500">
                          {formatBytes(s.sizeBytes)}
                          {s.label.toLowerCase().endsWith(".pdf") &&
                          s.sizeBytes > 8 * 1024 * 1024
                            ? " · Files API"
                            : ""}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setStagedItems((prev) => prev.filter((x) => x.id !== s.id))
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PASTE RAW TEXT / WHATSAPP / EMAIL */}
        {inputTab === "paste" && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
                  Source Label (Optional)
                </label>
                <input
                  type="text"
                  value={pasteLabel}
                  disabled={submitting}
                  onChange={(e) => setPasteLabel(e.target.value)}
                  placeholder="e.g. Everest Brochure French Notes / WhatsApp Itinerary"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#104b87]"
                />
              </div>
              <div className="flex items-end justify-end text-xs text-slate-500">
                <span>
                  {pasteWordCount.toLocaleString()} words ·{" "}
                  {pasteText.length.toLocaleString()} chars
                </span>
              </div>
            </div>

            <textarea
              rows={7}
              value={pasteText}
              disabled={submitting}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste any raw itinerary, French brochure text, WhatsApp message, email notes, region guide, or FAQ list here — no file upload needed..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-[#104b87] leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                Accepts English or French copy of any length (huge pastes are auto-chunked).
              </p>
              <button
                type="button"
                disabled={submitting || pasteText.trim().length < 40}
                onClick={() => void handleLaunchPastedText()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {submitting ? "Starting…" : "Extract & Auto-Route Pasted Text"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: IMPORT FROM URLS */}
        {inputTab === "urls" && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-900">
              Paste Old Website / Competitor / Partner URLs (One Per Line)
            </p>
            <textarea
              rows={4}
              value={urlLines}
              disabled={submitting}
              onChange={(e) => setUrlLines(e.target.value)}
              placeholder={"https://old-site.com/everest-base-camp-trek\nhttps://old-site.com/annapurna-circuit-trek"}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-[#104b87]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting || !urlLines.trim()}
                onClick={() => void handleLaunchUrlsNow()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f05e25] hover:bg-[#d94e18] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{submitting ? "Queueing…" : "Extract URLs in Background"}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ── Step 2 & 3: Live Background Jobs, Quick-Edit Preview & Import ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Extraction Jobs &amp; Interactive Routing Plans ({jobs.length})
            </h2>
            <p className="text-xs text-slate-600">
              Review thumbnails, quick-edit fields, AI-fill missing FAQs/Packing/SEO, then Save as Drafts or Publish Live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshJobs()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#104b87] cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${hasActiveJobs ? "animate-spin text-[#f05e25]" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>

        {jobNotice && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
              jobNotice.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {jobNotice.text}
          </div>
        )}

        {jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#f05e25]/70" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              No extraction jobs yet
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Drop a brochure, paste a WhatsApp itinerary, or queue a URL above to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const isActive = ACTIVE_JOB_STATUSES.has(job.status);
              const selectedIds = new Set(selectedByJob[job.id] ?? []);
              const isCommitting = committingJobId === job.id;
              const isBusy = busyJobId === job.id;
              const createdRecordsCount = job.savedResults.filter(
                (r) => r.action === "created"
              ).length;

              return (
                <div
                  key={job.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3.5"
                >
                  {/* Job Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#071526] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {job.sourceKind === "paste"
                            ? "PASTED TEXT"
                            : job.mode === "auto"
                              ? "AUTO-ROUTE"
                              : job.mode}
                        </span>
                        <span className="font-semibold text-sm text-slate-900 truncate">
                          {job.sourceName}
                        </span>
                        {job.sourceSizeBytes > 0 && (
                          <span className="text-xs text-slate-500">
                            ({formatBytes(job.sourceSizeBytes)})
                          </span>
                        )}
                        {job.embeddedImagesCount > 0 && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            {job.embeddedImagesCount} embedded WebP photo(s)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">{job.currentStep}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isActive && (
                        <>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-1 text-xs font-semibold text-[#d94e18]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>{job.progressPercent}%</span>
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCancelJob(job.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Square className="h-3 w-3" />
                            <span>Cancel</span>
                          </button>
                        </>
                      )}

                      {(job.status === "FAILED" || job.status === "CANCELLED") && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRetryJob(job.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#104b87] hover:bg-blue-100 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          <span>Retry Job</span>
                        </button>
                      )}

                      {job.status === "READY_FOR_REVIEW" && (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#104b87]">
                          Ready ({job.extractedItems.length})
                        </span>
                      )}

                      {job.status === "COMPLETED" && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Imported</span>
                          </span>
                          {createdRecordsCount > 0 && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                setConfirmRollbackJobId((cur) =>
                                  cur === job.id ? null : job.id
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              <span>Undo Import</span>
                            </button>
                          )}
                        </>
                      )}

                      {job.status === "FAILED" && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Failed</span>
                        </span>
                      )}

                      {job.extractedItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => exportJobReport(job)}
                          title="Export Sign-Off Report"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteJob(job.id)}
                          title="Delete job"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Rollback Confirmation Bar */}
                  {confirmRollbackJobId === job.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
                      <span>
                        Delete all <strong>{createdRecordsCount}</strong> newly created record(s) from this job? (Pre-existing records remain safe.)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmRollbackJobId(null)}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-1 font-medium text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRollbackJob(job.id)}
                          className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1 font-semibold text-white cursor-pointer"
                        >
                          {isBusy ? "Rolling back…" : "Confirm Undo"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Progress Bar */}
                  {isActive && (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-[#f05e25] transition-all duration-500"
                        style={{ width: `${Math.max(4, job.progressPercent)}%` }}
                      />
                    </div>
                  )}

                  {/* Error Message */}
                  {job.errorMessage && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      {job.errorMessage}
                    </div>
                  )}

                  {/* Outline Summary + Filtered Irrelevant Sections */}
                  {job.outlineSummary && (
                    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 space-y-1.5">
                      <p className="font-semibold text-slate-900">
                        Pass 1 Outline &amp; Relevance Summary
                      </p>
                      <p className="leading-relaxed">{job.outlineSummary}</p>

                      {job.skippedSections.length > 0 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSkipped((prev) => ({
                                ...prev,
                                [job.id]: !prev[job.id],
                              }))
                            }
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                          >
                            <Filter className="h-3.5 w-3.5" />
                            <span>
                              {expandedSkipped[job.id] ? "Hide" : "Show"}{" "}
                              {job.skippedSections.length} irrelevant section(s) filtered out
                            </span>
                          </button>
                          {expandedSkipped[job.id] && (
                            <ul className="mt-2 list-disc pl-5 space-y-1 text-[11px] text-slate-600">
                              {job.skippedSections.map((s, idx) => (
                                <li key={idx}>
                                  <strong className="text-slate-800">{s.title}:</strong>{" "}
                                  {s.reason}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Interactive Preview & Quick-Edit Cards */}
                  {job.status === "READY_FOR_REVIEW" &&
                    job.extractedItems.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="font-bold text-slate-900">
                              Preview &amp; Quick-Edit ({selectedIds.size}/
                              {job.extractedItems.length} selected)
                            </span>
                            <button
                              type="button"
                              onClick={() => setAllSelection(job, true)}
                              className="text-[#104b87] font-semibold hover:underline cursor-pointer"
                            >
                              Select All
                            </button>
                            <button
                              type="button"
                              onClick={() => setAllSelection(job, false)}
                              className="text-slate-500 font-medium hover:underline cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={selectedIds.size === 0 || isCommitting}
                              onClick={() => void handleCommitJob(job, false)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#071526] hover:bg-[#104b87] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
                            >
                              {isCommitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isCommitting
                                  ? "Importing…"
                                  : `Save Selected as Drafts (${selectedIds.size})`}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={selectedIds.size === 0 || isCommitting}
                              onClick={() =>
                                setConfirmPublishJobId((cur) =>
                                  cur === job.id ? null : job.id
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer shadow-xs"
                            >
                              <Rocket className="h-3.5 w-3.5" />
                              <span>Publish Live ({selectedIds.size})</span>
                            </button>
                          </div>
                        </div>

                        {confirmPublishJobId === job.id && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-950">
                            <span>
                              Publish <strong>{selectedIds.size}</strong> selected item(s) directly to the live website? (You can still Undo newly created items in 1 click.)
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmPublishJobId(null)}
                                className="rounded-lg border border-emerald-200 bg-white px-3 py-1 font-medium text-slate-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isCommitting}
                                onClick={() => void handleCommitJob(job, true)}
                                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1 font-semibold text-white cursor-pointer"
                              >
                                Confirm Publish Live
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                          {job.extractedItems.map((item: BotExtractedItem) => (
                            <BotPreviewItemCard
                              key={item.itemId}
                              jobId={job.id}
                              item={item}
                              checked={selectedIds.has(item.itemId)}
                              onToggleSelect={() =>
                                toggleItemSelection(job.id, item.itemId)
                              }
                              onJobUpdated={(updatedJob) =>
                                setJobs((prev) =>
                                  prev.map((j) =>
                                    j.id === updatedJob.id ? updatedJob : j
                                  )
                                )
                              }
                            />
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Committed Results Summary */}
                  {job.savedResults.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {job.savedResults.map((r) => {
                        const meta = targetMeta(r.targetType);
                        return (
                          <Link
                            key={`${job.id}-${r.itemId}`}
                            href={r.editHref}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs hover:border-[#f05e25] transition-colors"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded border px-1.5 py-0.2 text-[9px] font-bold uppercase ${meta.badgeClass}`}
                                >
                                  {meta.label}
                                </span>
                                <span className="text-[10px] font-semibold uppercase text-slate-500">
                                  {r.published ? "LIVE" : r.action}
                                </span>
                              </div>
                              <p className="font-semibold text-slate-900 truncate">
                                {r.name}
                              </p>
                              {(r.reason || r.error) && (
                                <p className="text-[11px] text-amber-800 truncate">
                                  {r.error || r.reason}
                                </p>
                              )}
                            </div>
                            <ArrowUpRight className="h-4 w-4 text-[#f05e25] shrink-0" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
