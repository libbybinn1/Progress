"use client";
// Demo step 2 — new client, 3-step wizard: details → upload contract → AI parse + review/complete → create.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CircleCheck, FileText, Loader2, Rocket, Sparkles, TriangleAlert, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/demo/fallbackClient";
import type { ParsedContract } from "@/lib/ai/prompts/parseContract";
import { newId, useAppStore } from "@/store/useAppStore";
import type { MeetingMode, QuotaKey } from "@/types";
import { ContractDropzone } from "./ContractDropzone";
import fixtureJson from "../../../fixtures/contract.parsed.json";

type Phase = "details" | "upload" | "parsing" | "review";
type Source = "live" | "fallback";

const QUOTA_KEYS: QuotaKey[] = ["in_person", "video", "consult_hours"];
const UNIT_HE = { meeting: "פגישות", hour: "שעות" } as const;

interface Form {
  price: string;
  quotas: Record<QuotaKey, string>;
  availability: string;
  scopeIncluded: string;
  scopeExcluded: string;
}

type FieldKey = "price" | QuotaKey | "availability" | "scopeIncluded";

// Template fields shown in step 3: price, 3 quotas, availability, scope included.
const TOTAL_FIELDS = 6;

const STEPS = [
  { n: 1, title: "פרטי הלקוח", hint: "מי הלקוח ומי איש הקשר." },
  { n: 2, title: "העלאת חוזה", hint: "מעלים את החוזה וה-AI קורא אותו." },
  { n: 3, title: "בדיקה והשלמה", hint: "בודקים מה נמצא ומשלימים מה שחסר." },
];

const numStr = (n: number | null) => (n === null ? "" : String(n));
const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

// DECISION: portal tokens are random base36 (Hebrew names don't slug well).
const randomToken = () =>
  `${Math.random().toString(36).slice(2, 7)}-${Math.random().toString(36).slice(2, 7)}`;

// DECISION: two default planned meetings per stage, alternating in_person / video across the contract.
const MEETING_TITLES = ["פגישת פתיחה", "פגישת סיכום"];

export function NewClientWizard() {
  const router = useRouter();
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const addClient = useAppStore((s) => s.addClient);
  const upsertContract = useAppStore((s) => s.upsertContract);
  const createStagesFromTemplate = useAppStore((s) => s.createStagesFromTemplate);
  const addPlannedMeeting = useAppStore((s) => s.addPlannedMeeting);

  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phase, setPhase] = useState<Phase>("details");
  const [fileName, setFileName] = useState("");
  const [source, setSource] = useState<Source | null>(null);
  const [missing, setMissing] = useState<Set<FieldKey>>(new Set());
  const [form, setForm] = useState<Form | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const detailsReady = name.trim() !== "" && contactName.trim() !== "";

  const applyParsed = (data: ParsedContract, src: Source) => {
    const miss = new Set<FieldKey>();
    if (data.price === null) miss.add("price");
    for (const k of QUOTA_KEYS) if (data.quotas[k] === null) miss.add(k);
    if (!data.availability) miss.add("availability");
    if (data.scopeIncluded.length === 0) miss.add("scopeIncluded");
    setMissing(miss);
    setSource(src);
    setForm({
      price: numStr(data.price),
      quotas: {
        in_person: numStr(data.quotas.in_person),
        video: numStr(data.quotas.video),
        consult_hours: numStr(data.quotas.consult_hours),
      },
      availability: data.availability ?? "",
      scopeIncluded: data.scopeIncluded.join("\n"),
      scopeExcluded: data.scopeExcluded.join("\n"),
    });
    setPhase("review");
    toast.success(miss.size ? `החוזה נותח — ${miss.size === 1 ? "שדה אחד חסר" : `${miss.size} שדות חסרים`}` : "החוזה נותח בהצלחה");
  };

  const upload = async (file: File) => {
    setFileName(file.name);
    setPhase("parsing");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await apiFetch("/api/parse-contract", { method: "POST", body });
      const json = (await res.json()) as { data: ParsedContract; source: Source };
      applyParsed(json.data, json.source);
    } catch {
      // DECISION: even a network failure must not show an error on stage — use the bundled fixture.
      applyParsed(fixtureJson, "fallback");
    }
  };

  // Demo helper: load the bundled sample contract as if the presenter had picked the file.
  const loadDemoContract = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch("/demo/contract-he.pdf");
      const blob = await res.blob();
      await upload(new File([blob], "contract-he.pdf", { type: "application/pdf" }));
    } catch {
      setFileName("contract-he.pdf");
      applyParsed(fixtureJson, "fallback");
    } finally {
      setDemoLoading(false);
    }
  };

  const reset = () => {
    setPhase("upload");
    setForm(null);
    setSource(null);
    setMissing(new Set());
    setTriedSubmit(false);
  };

  const fieldValue = (k: FieldKey) =>
    !form
      ? ""
      : k === "price"
        ? form.price
        : k === "availability"
          ? form.availability
          : k === "scopeIncluded"
            ? form.scopeIncluded
            : form.quotas[k];

  const isEmpty = (k: FieldKey) => fieldValue(k).trim() === "";
  // DECISION: required to create = name, contact, price and all quotas. Availability may stay empty.
  const required: FieldKey[] = ["price", ...QUOTA_KEYS];
  const numbersValid = required.every((k) => !isEmpty(k) && Number.isFinite(Number(fieldValue(k))) && Number(fieldValue(k)) >= 0);
  const canCreate = detailsReady && numbersValid;

  const create = () => {
    setTriedSubmit(true);
    if (!form || !canCreate) {
      toast.error("יש להשלים את השדות המסומנים");
      return;
    }
    const clientId = newId("c");
    const contractId = newId("ct");
    addClient({ id: clientId, name: name.trim(), contactName: contactName.trim(), portalToken: randomToken() });
    upsertContract({
      id: contractId,
      clientId,
      price: Number(form.price),
      quotas: {
        in_person: Number(form.quotas.in_person),
        video: Number(form.quotas.video),
        consult_hours: Number(form.quotas.consult_hours),
      },
      availability: form.availability.trim(),
      scopeIncluded: lines(form.scopeIncluded),
      scopeExcluded: lines(form.scopeExcluded),
    });
    const stages = createStagesFromTemplate(contractId);
    let n = 0;
    for (const st of stages) {
      for (const title of MEETING_TITLES) {
        const mode: MeetingMode = n % 2 === 0 ? "in_person" : "video";
        addPlannedMeeting({ stageId: st.id, title: `${title} — ${st.title}`, mode, done: false });
        n++;
      }
    }
    toast.success(`תיק הלקוח "${name.trim()}" נוצר`);
    router.push(`/provider/clients/${clientId}`);
  };

  const setField = (k: FieldKey, v: string) =>
    setForm((f) => {
      if (!f) return f;
      if (k === "price") return { ...f, price: v };
      if (k === "availability") return { ...f, availability: v };
      if (k === "scopeIncluded") return { ...f, scopeIncluded: v };
      return { ...f, quotas: { ...f.quotas, [k]: v } };
    });

  const stepIndex = phase === "details" ? 1 : phase === "review" ? 3 : 2;
  const missingCount = missing.size;
  const filledByAi = TOTAL_FIELDS - missingCount;
  const quotaLabel = (k: QuotaKey) => {
    const qt = quotaTypes.find((q) => q.key === k);
    return `${qt?.labelHe ?? k} (${UNIT_HE[qt?.unit ?? "meeting"]})`;
  };

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-3 gap-2" aria-label="שלבי יצירת לקוח">
        {STEPS.map((st) => {
          const done = st.n < stepIndex;
          const current = st.n === stepIndex;
          return (
            <li
              key={st.n}
              aria-current={current ? "step" : undefined}
              className={cn(
                "rounded-xl border px-2.5 py-2 sm:px-3",
                current ? "border-indigo-400 bg-indigo-50" : done ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    current ? "bg-indigo-600 text-white" : done ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600",
                  )}
                >
                  {done ? <Check className="size-3.5" aria-hidden /> : st.n}
                </span>
                <span className={cn("text-xs font-bold sm:text-sm", current ? "text-indigo-900" : "text-slate-700")}>{st.title}</span>
              </div>
              <p className="mt-1 hidden text-xs text-slate-600 sm:block">{st.hint}</p>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-slate-600 sm:hidden">{STEPS[stepIndex - 1].hint}</p>

      {/* Step 1 */}
      {phase === "details" && (
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle>שלב 1 · פרטי הלקוח</CardTitle>
            <CardDescription>שם העסק ואיש הקשר. הם יופיעו בתיק הלקוח ובפורטל שלו.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="client-name">שם העסק / הלקוח</Label>
                <Input
                  id="client-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder='לדוגמה: מאפיית השדה בע"מ'
                  aria-invalid={(triedSubmit && !name.trim()) || undefined}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client-contact">איש קשר</Label>
                <Input
                  id="client-contact"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="לדוגמה: רון אלון"
                  aria-invalid={(triedSubmit && !contactName.trim()) || undefined}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                size="lg"
                onClick={() => {
                  if (detailsReady) {
                    setTriedSubmit(false);
                    setPhase("upload");
                  } else {
                    setTriedSubmit(true);
                  }
                }}
              >
                המשך להעלאת חוזה
                <ArrowLeft />
              </Button>
            </div>
            {triedSubmit && !detailsReady && (
              <p className="text-end text-sm text-rose-600" role="alert">
                יש למלא שם לקוח ואיש קשר
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 2 */}
      {phase === "upload" && (
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle>שלב 2 · העלאת חוזה</CardTitle>
            <CardDescription>
              הלקוח: <bdi className="font-bold">{name}</bdi>. ה-<bdi>AI</bdi> קורא את החוזה ומחפש בו מחיר, מכסות, זמינות ותכולה.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ContractDropzone onFile={upload} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" onClick={() => setPhase("details")}>
                חזרה לפרטי הלקוח
              </Button>
              <Button variant="outline" onClick={loadDemoContract} disabled={demoLoading}>
                <FileText />
                השתמש בחוזה לדוגמה
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {phase === "parsing" && (
        <Card className="rounded-xl" aria-live="polite">
          <CardContent className="flex flex-col items-center py-12 text-center text-indigo-600">
            <Sparkles className="mb-3 size-10 animate-pulse" aria-hidden />
            <p className="text-base font-bold">
              ה-<bdi>AI</bdi> קורא את החוזה…
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              <bdi>{fileName}</bdi>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step 3 */}
      {phase === "review" && form && (
        <Card className="rounded-xl border-indigo-200">
          <CardHeader>
            <CardTitle>שלב 3 · בדיקה והשלמה</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-1.5">
              <FileText className="size-3.5" aria-hidden />
              <bdi>{fileName}</bdi>
              <span>· כל שדה ניתן לעריכה</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {source === "fallback" ? (
              <div className="flex items-center gap-2 rounded-xl border border-warning-border bg-warning px-3.5 py-2.5 text-sm font-bold text-warning-foreground">
                <TriangleAlert className="size-5 shrink-0" aria-hidden />
                תוצאה לדוגמה — לא מהקובץ שהועלה
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-700">
                <Sparkles className="size-5 shrink-0" aria-hidden />
                <span>
                  ניתוח <bdi>AI</bdi> חי — מתוך הקובץ שהועלה
                </span>
              </div>
            )}

            <div
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold",
                missingCount === 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-warning-border bg-warning text-warning-foreground",
              )}
            >
              {missingCount === 0 ? (
                <CircleCheck className="size-5 shrink-0" aria-hidden />
              ) : (
                <TriangleAlert className="size-5 shrink-0" aria-hidden />
              )}
              <span>
                ה-<bdi>AI</bdi> מילא {filledByAi} מתוך {TOTAL_FIELDS} שדות.{" "}
                {missingCount === 0
                  ? "לא חסר דבר."
                  : missingCount === 1
                    ? "שדה אחד חסר — יש להשלים אותו."
                    : `${missingCount} שדות חסרים — יש להשלים אותם.`}
              </span>
            </div>

            <div className="hidden items-center gap-3 px-3 text-xs font-semibold text-slate-500 md:flex">
              <span className="md:w-2/5">התבנית שלך</span>
              <span className="w-4 shrink-0" />
              <span className="flex-1">
                מה שה-<bdi>AI</bdi> מצא בחוזה
              </span>
            </div>

            <div className="space-y-3">
              <Field
                id="price"
                templateLabel="מחיר החבילה (₪)"
                value={form.price}
                onChange={(v) => setField("price", v)}
                numeric
                wasMissing={missing.has("price")}
                invalid={triedSubmit && isEmpty("price")}
              />
              {QUOTA_KEYS.map((k) => (
                <Field
                  key={k}
                  id={`quota-${k}`}
                  templateLabel={quotaLabel(k)}
                  value={form.quotas[k]}
                  onChange={(v) => setField(k, v)}
                  numeric
                  wasMissing={missing.has(k)}
                  invalid={triedSubmit && isEmpty(k)}
                />
              ))}
              <Field
                id="availability"
                templateLabel="זמינות"
                value={form.availability}
                onChange={(v) => setField("availability", v)}
                wasMissing={missing.has("availability")}
              />
              <Field
                id="scope-in"
                templateLabel="כלול בשירות"
                hint="פריט אחד בכל שורה"
                multiline
                value={form.scopeIncluded}
                onChange={(v) => setField("scopeIncluded", v)}
                wasMissing={missing.has("scopeIncluded")}
              />
              <Field
                id="scope-out"
                templateLabel="לא כלול בשירות (גבולות גזרה)"
                hint="פריט אחד בכל שורה. שדה רשות."
                multiline
                tone="rose"
                value={form.scopeExcluded}
                onChange={(v) => setForm({ ...form, scopeExcluded: v })}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={reset}>
                <Upload />
                העלאת חוזה אחר
              </Button>
              <Button size="lg" onClick={create} disabled={triedSubmit && !canCreate}>
                <Rocket />
                צור לקוח
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({
  id,
  templateLabel,
  value,
  onChange,
  numeric,
  multiline,
  hint,
  tone,
  wasMissing,
  invalid,
}: {
  id: string;
  templateLabel: string;
  value: string;
  onChange: (v: string) => void;
  numeric?: boolean;
  multiline?: boolean;
  hint?: string;
  tone?: "rose";
  wasMissing?: boolean;
  invalid?: boolean;
}) {
  const stillMissing = wasMissing && value.trim() === "";
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-3 transition-colors md:flex-row md:items-start md:gap-3",
        stillMissing ? "border-warning-border bg-warning" : tone === "rose" ? "border-rose-200 bg-rose-50/70" : "border-slate-200 bg-white",
      )}
    >
      <div className="md:w-2/5">
        <Label htmlFor={id} className={stillMissing ? "text-warning-foreground" : "text-slate-800"}>
          {templateLabel}
        </Label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <ArrowLeft className="hidden size-4 shrink-0 text-slate-400 md:mt-2 md:block" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1.5">
        {multiline ? (
          <Textarea
            id={id}
            rows={4}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={wasMissing ? `${id}-note` : undefined}
            className="bg-white"
          />
        ) : (
          <Input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            type={numeric ? "number" : "text"}
            inputMode={numeric ? "decimal" : undefined}
            min={numeric ? 0 : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={wasMissing ? `${id}-note` : undefined}
            className="bg-white"
          />
        )}
        {wasMissing && (
          <p
            id={`${id}-note`}
            className={cn("flex items-center gap-1 text-xs font-semibold", stillMissing ? "text-warning-foreground" : "text-emerald-700")}
          >
            {stillMissing ? (
              <>
                <TriangleAlert className="size-3.5" aria-hidden />
                חסר בחוזה — יש להשלים
              </>
            ) : (
              <>
                <CircleCheck className="size-3.5" aria-hidden />
                הושלם ידנית
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
