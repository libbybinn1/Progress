"use client";

// Email preview modal + staged add-on card (C2). Nothing is really sent (CLAUDE.md §2 STAGED).
// Client-safe: shows quotas only, never the real hourly rate.

import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { MailIcon, PackagePlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { provider } from "@/data/mockData";
import { formatDateHe, formatILS } from "@/lib/format";
import { ADD_ON, approveAddOn } from "@/lib/reminders/actions";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectQuotaSummary, type QuotaSummary } from "@/store/selectors";
import type { QuotaKey } from "@/types";

export type EmailVariant = "reminder" | "max_reached";

export interface EmailPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: string;
  variant: EmailVariant;
  /** Reminder rule message (variant "reminder"). */
  messageHe?: string;
  /** The quota the email is about (highlighted in the summary). */
  quota?: QuotaKey;
  /** Buttons rendered inside the email (max reached: חידוש / סיום). */
  actions?: ReactNode;
}

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function EmailPreviewModal({
  open,
  onOpenChange,
  contractId,
  variant,
  messageHe,
  quota,
  actions,
}: EmailPreviewModalProps) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const client = useAppStore((s) => (contract ? selectClient(s, contract.clientId) : undefined));
  // Rows are fresh objects → useShallow would loop; compare by value via JSON instead.
  const summaryJson = useAppStore((s) => JSON.stringify(selectQuotaSummary(s, contractId)));
  const summary = useMemo(() => JSON.parse(summaryJson) as QuotaSummary[], [summaryJson]);
  // DECISION: the email date is "today" at open time; rendered client-side only (modal), no SSR mismatch.
  const [today] = useState(() => formatDateHe(new Date().toISOString()));

  const contactName = client?.contactName ?? "לקוח/ה יקר/ה";
  const clientName = client?.name ?? "";
  const quotaLabel = summary.find((q) => q.key === quota)?.labelHe;

  const subject =
    variant === "max_reached"
      ? "הגעת למכסה המלאה בחבילת הליווי"
      : `תזכורת: ${messageHe ?? "ניצול החבילה מתקרב למכסה"}`;

  return (
    <Dialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {/* Mail client chrome */}
        <div className="flex items-center gap-2 rounded-t-xl border-b bg-muted/60 px-4 py-3 pe-12">
          <MailIcon className="size-4 text-primary" aria-hidden />
          <DialogTitle className="text-sm font-semibold">תצוגה מקדימה של מייל</DialogTitle>
        </div>

        <div className="space-y-1.5 px-4 py-3 text-xs text-muted-foreground">
          <p>
            <span className="inline-block w-12 font-medium text-foreground">מאת:</span>
            <bdi>ScopeGuard</bdi> <bdi dir="ltr">&lt;noreply@scopeguard.app&gt;</bdi>
          </p>
          <p>
            <span className="inline-block w-12 font-medium text-foreground">אל:</span>
            {contactName}
            {clientName ? ` · ${clientName}` : ""}
          </p>
          <p>
            <span className="inline-block w-12 font-medium text-foreground">תאריך:</span>
            {today}
          </p>
          <p className="pt-1 text-sm font-semibold text-foreground">
            <span className="inline-block w-12 text-xs font-medium">נושא:</span>
            {subject}
          </p>
        </div>

        <Separator />

        <DialogDescription render={<div />} className="space-y-3 px-4 py-4 text-sm leading-relaxed text-foreground">
          <p>שלום {contactName},</p>
          {variant === "max_reached" ? (
            <>
              <p>
                רצינו לעדכן שהגעת למכסה המלאה{quotaLabel ? ` של ${quotaLabel}` : ""} בחבילת הליווי
                {clientName ? ` של ${clientName}` : ""}.
              </p>
              <p>כדי להמשיך את התהליך בלי הפסקה אפשר לחדש את החבילה, או לסיים את ההתקשרות כאן ועכשיו:</p>
            </>
          ) : (
            <>
              <p>
                {messageHe ?? "ניצול החבילה מתקרב למכסה"}
                {clientName ? ` במסגרת הליווי של ${clientName}` : ""}.
              </p>
              <p>זה הזמן לתכנן יחד את המפגשים שנותרו, או לבחון חידוש או תוספת לחבילה.</p>
            </>
          )}

          <ul className="space-y-1 rounded-xl border bg-muted/40 p-3 text-xs">
            {summary.map((q) => (
              <li
                key={q.key}
                className={
                  q.key === quota ? "flex justify-between font-semibold text-foreground" : "flex justify-between"
                }
              >
                <span>{q.labelHe}</span>
                <span className={q.percent !== null && q.percent >= 100 ? "text-rose-600" : undefined}>
                  {q.total === null ? "לא הוגדר" : `${fmtNum(q.used)} מתוך ${fmtNum(q.total)}`}
                </span>
              </li>
            ))}
          </ul>

          {actions ? <div className="flex flex-col gap-2 pt-1 sm:flex-row">{actions}</div> : null}

          <div className="pt-2 text-xs text-muted-foreground">
            <p>בברכה,</p>
            <p className="font-semibold text-foreground">{provider.name}</p>
            <p>{provider.businessName}</p>
            <p>
              <bdi dir="ltr">{provider.email}</bdi>
            </p>
          </div>
        </DialogDescription>

        <p className="rounded-b-xl border-t bg-muted/50 px-4 py-2 text-center text-xs text-muted-foreground">
          תצוגה מקדימה — המייל לא נשלח בפועל
        </p>
      </DialogContent>
    </Dialog>
  );
}

/** Staged add-on proposal (CLAUDE.md §2): pre-written, approved in one click. */
export function AddOnProposalCard({ contractId }: { contractId: string }) {
  const exists = useAppStore((s) => Boolean(selectContract(s, contractId)));
  // DECISION: "approved" is local UI state only (no store field for add-ons); a reload shows the offer again.
  const [approved, setApproved] = useState(false);
  if (!exists) return null;

  const onApprove = () => {
    if (approveAddOn(contractId)) {
      setApproved(true);
      toast.success(`התוספת אושרה — נוספו ${ADD_ON.hours} שעות ייעוץ למכסה`);
    }
  };

  return (
    <Card className="rounded-xl border-indigo-200 bg-indigo-50/60">
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-xl bg-primary/10 p-2 text-primary">
            <PackagePlusIcon className="size-5" aria-hidden />
          </div>
          <div className="space-y-1">
            <Badge variant="secondary">הצעת תוספת לחוזה</Badge>
            <p className="font-semibold">
              חבילת תוספת: {ADD_ON.hours} שעות ייעוץ — {formatILS(ADD_ON.price)}
            </p>
            <p className="text-xs text-muted-foreground">
              תשלום חד־פעמי · <bdi dir="ltr">+{ADD_ON.hours}</bdi> שעות למכסת שעות הייעוץ
            </p>
          </div>
        </div>
        {approved ? (
          <Badge className="self-start bg-emerald-100 text-emerald-700 sm:self-center">התוספת אושרה ✓</Badge>
        ) : (
          <Button className="shrink-0" onClick={onApprove}>
            אישור התוספת
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
