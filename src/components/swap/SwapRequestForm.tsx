"use client";

// Swap request (e.g. in-person → video), needs both sides to approve (C2).
// The store auto-approves for the requesting side; the other side approves in <SwapApprovals>.

import { useState } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { ArrowLeftIcon, ClockIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/store/useAppStore";
import { selectPendingSwaps, selectRemaining, selectTotal } from "@/store/selectors";
import type { QuotaKey } from "@/types";

type Side = "provider" | "client";

export interface SwapRequestFormProps {
  contractId: string;
  requestedBy: Side;
}

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function SwapRequestForm({ contractId, requestedBy }: SwapRequestFormProps) {
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const requestSwap = useAppStore((s) => s.requestSwap);
  const pending = useAppStore(
    useShallow((s) => selectPendingSwaps(s, contractId).filter((sw) => sw.requestedBy === requestedBy)),
  );

  const [from, setFrom] = useState<QuotaKey>("in_person");
  const [to, setTo] = useState<QuotaKey>("video");
  const [amountText, setAmountText] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const remainingFrom = useAppStore((s) => selectRemaining(s, contractId, from));
  const totalTo = useAppStore((s) => selectTotal(s, contractId, to));

  const items = quotaTypes.map((q) => ({ value: q.key, label: q.labelHe }));
  const labelOf = (k: QuotaKey) => quotaTypes.find((q) => q.key === k)?.labelHe ?? k;
  const amount = Number(amountText);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (from === to) return setError("יש לבחור שתי מכסות שונות");
    if (!Number.isFinite(amount) || amount <= 0) return setError("יש להזין כמות גדולה מאפס");
    if (remainingFrom === null) return setError(`מכסת ${labelOf(from)} לא הוגדרה בחוזה`);
    if (totalTo === null) return setError(`מכסת ${labelOf(to)} לא הוגדרה בחוזה`);
    if (remainingFrom < amount) return setError(`נותרו רק ${fmtNum(Math.max(remainingFrom, 0))} ב${labelOf(from)}`);
    setError(null);
    requestSwap({ contractId, from, to, amount, requestedBy });
    toast.success(requestedBy === "client" ? "בקשת ההחלפה נשלחה ליועצת" : "בקשת ההחלפה נשלחה ללקוח");
  };

  return (
    <Card className="rounded-xl">
      <CardHeader>
        <CardTitle>בקשת החלפה בין מכסות</CardTitle>
        <CardDescription>ההחלפה נכנסת לתוקף רק אחרי אישור של שני הצדדים</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr_6rem] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor={`swap-from-${requestedBy}`}>מ־</Label>
              <Select
                items={items}
                value={from}
                onValueChange={(v) => {
                  if (v) setFrom(v as QuotaKey);
                  setError(null);
                }}
              >
                <SelectTrigger id={`swap-from-${requestedBy}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map((it) => (
                    <SelectItem key={it.value} value={it.value}>
                      {it.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ArrowLeftIcon className="hidden size-4 text-muted-foreground sm:mb-2 sm:block" aria-hidden />
            <div className="space-y-1.5">
              <Label htmlFor={`swap-to-${requestedBy}`}>ל־</Label>
              <Select
                items={items}
                value={to}
                onValueChange={(v) => {
                  if (v) setTo(v as QuotaKey);
                  setError(null);
                }}
              >
                <SelectTrigger id={`swap-to-${requestedBy}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map((it) => (
                    <SelectItem key={it.value} value={it.value}>
                      {it.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`swap-amount-${requestedBy}`}>כמות</Label>
              <Input
                id={`swap-amount-${requestedBy}`}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value);
                  setError(null);
                }}
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            יתרה ב{labelOf(from)}: {remainingFrom === null ? "לא הוגדרה" : fmtNum(remainingFrom)} · ההחלפה היא יחידה
            מול יחידה
          </p>
          {error ? (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full sm:w-auto">
            שליחת בקשה
          </Button>
        </form>

        {pending.length > 0 ? (
          <ul className="space-y-2">
            {pending.map((sw) => (
              <li
                key={sw.id}
                className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  {fmtNum(sw.amount)} × {labelOf(sw.from)} ← {labelOf(sw.to)}
                </span>
                <Badge className="gap-1 self-start border-warning-border bg-warning text-warning-foreground sm:self-center">
                  <ClockIcon className="size-3" aria-hidden />
                  {requestedBy === "client" ? "ממתין לאישור היועצת" : "ממתין לאישור הלקוח"}
                </Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
