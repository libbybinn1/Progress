"use client";
// Demo step 2 — new client: details → upload contract → AI parse → review missing fields → create.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, FileText, Loader2, Rocket, Sparkles, TriangleAlert, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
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

type Phase = "upload" | "parsing" | "review";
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

type FieldKey = "price" | QuotaKey | "availability";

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
  const [phase, setPhase] = useState<Phase>("upload");
  const [fileName, setFileName] = useState("");
  const [source, setSource] = useState<Source | null>(null);
  const [missing, setMissing] = useState<Set<FieldKey>>(new Set());
  const [form, setForm] = useState<Form | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);

  const detailsReady = name.trim() !== "" && contactName.trim() !== "";

  const applyParsed = (data: ParsedContract, src: Source) => {
    const miss = new Set<FieldKey>();
    if (data.price === null) miss.add("price");
    for (const k of QUOTA_KEYS) if (data.quotas[k] === null) miss.add(k);
    if (!data.availability) miss.add("availability");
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

  const reset = () => {
    setPhase("upload");
    setForm(null);
    setSource(null);
    setMissing(new Set());
    setTriedSubmit(false);
  };

  const fieldValue = (k: FieldKey) =>
    !form ? "" : k === "price" ? form.price : k === "availability" ? form.availability : form.quotas[k];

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
      return { ...f, quotas: { ...f.quotas, [k]: v } };
    });

  return (
    <div className="space-y-6">
      {/* 1. Client details */}
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle>פרטי הלקוח</CardTitle>
          <CardDescription>שם העסק ואיש הקשר</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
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
        </CardContent>
      </Card>

      {/* 2. Upload */}
      {phase === "upload" && (
        <Card className="rounded-xl">
          <CardHeader>
            <CardTitle>העלאת חוזה</CardTitle>
            <CardDescription>המערכת מחלצת מחיר, מכסות, זמינות ותכולה — ומסמנת את מה שחסר</CardDescription>
          </CardHeader>
          <CardContent>
            <ContractDropzone onFile={upload} />
          </CardContent>
        </Card>
      )}

      {/* 3. Parsing */}
      {phase === "parsing" && (
        <Card className="rounded-xl" aria-live="polite">
          <CardContent className="flex flex-col items-center py-12 text-center text-indigo-600">
            <Sparkles className="mb-3 size-10 animate-pulse" aria-hidden />
            <p className="text-base font-bold">מנתח את החוזה…</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              <bdi>{fileName}</bdi>
            </p>
          </CardContent>
        </Card>
      )}

      {/* 4. Review */}
      {phase === "review" && form && (
        <Card className="rounded-xl border-indigo-200">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>בדיקת הנתונים שחולצו</CardTitle>
              {source && (
                <Badge
                  variant="outline"
                  className={cn(
                    source === "live" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-100 text-slate-600",
                  )}
                >
                  {source === "live" ? (
                    <>
                      ניתוח <bdi>AI</bdi> חי
                    </>
                  ) : (
                    "תוצאה שמורה"
                  )}
                </Badge>
              )}
            </div>
            <CardDescription className="flex flex-wrap items-center gap-1.5">
              <FileText className="size-3.5" aria-hidden />
              <bdi>{fileName}</bdi>
              <span>· כל השדות ניתנים לעריכה</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {missing.size === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-bold text-emerald-700">
                <CircleCheck className="size-5 shrink-0" aria-hidden />
                כל השדות חולצו מהחוזה
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-warning-border bg-warning px-3.5 py-2.5 text-sm font-bold text-warning-foreground">
                <TriangleAlert className="size-5 shrink-0" aria-hidden />
                {missing.size === 1 ? "שדה אחד לא מופיע בחוזה — יש להשלים אותו ידנית" : `${missing.size} שדות לא מופיעים בחוזה — יש להשלים אותם ידנית`}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="price"
                label="מחיר החבילה (₪)"
                value={form.price}
                onChange={(v) => setField("price", v)}
                numeric
                wasMissing={missing.has("price")}
                invalid={triedSubmit && isEmpty("price")}
              />
              {QUOTA_KEYS.map((k) => {
                const qt = quotaTypes.find((q) => q.key === k);
                return (
                  <Field
                    key={k}
                    id={`quota-${k}`}
                    label={`${qt?.labelHe ?? k} (${UNIT_HE[qt?.unit ?? "meeting"]})`}
                    value={form.quotas[k]}
                    onChange={(v) => setField(k, v)}
                    numeric
                    wasMissing={missing.has(k)}
                    invalid={triedSubmit && isEmpty(k)}
                  />
                );
              })}
              <div className="sm:col-span-2">
                <Field
                  id="availability"
                  label="זמינות"
                  value={form.availability}
                  onChange={(v) => setField("availability", v)}
                  wasMissing={missing.has("availability")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <Label htmlFor="scope-in" className="text-slate-800">
                  כלול בשירות
                </Label>
                <Textarea
                  id="scope-in"
                  rows={5}
                  value={form.scopeIncluded}
                  onChange={(e) => setForm({ ...form, scopeIncluded: e.target.value })}
                  className="bg-white"
                />
                <p className="text-xs text-muted-foreground">פריט אחד בכל שורה</p>
              </div>
              <div className="space-y-1.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                <Label htmlFor="scope-out" className="text-rose-900">
                  לא כלול בשירות (גבולות גזרה)
                </Label>
                <Textarea
                  id="scope-out"
                  rows={5}
                  value={form.scopeExcluded}
                  onChange={(e) => setForm({ ...form, scopeExcluded: e.target.value })}
                  className="bg-white"
                />
                <p className="text-xs text-muted-foreground">פריט אחד בכל שורה</p>
              </div>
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
            {triedSubmit && !detailsReady && (
              <p className="text-end text-sm text-rose-600" role="alert">
                יש למלא שם לקוח ואיש קשר
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  numeric,
  wasMissing,
  invalid,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  numeric?: boolean;
  wasMissing?: boolean;
  invalid?: boolean;
}) {
  const stillMissing = wasMissing && value.trim() === "";
  return (
    <div
      className={cn(
        "space-y-1.5 rounded-xl border p-3 transition-colors",
        stillMissing ? "border-warning-border bg-warning" : "border-slate-200 bg-white",
      )}
    >
      <Label htmlFor={id} className={stillMissing ? "text-warning-foreground" : "text-slate-800"}>
        {label}
      </Label>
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
  );
}
