"use client";

// Swaps waiting for this side's approval (C2). Renders nothing when there are none.

import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { ArrowLeftRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/store/useAppStore";
import { selectPendingSwaps } from "@/store/selectors";
import type { QuotaKey } from "@/types";

type Side = "provider" | "client";

export interface SwapApprovalsProps {
  contractId: string;
  side: Side;
  /** Render the rows only (no card) — for a parent that already provides one. */
  bare?: boolean;
}

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function SwapApprovals({ contractId, side, bare = false }: SwapApprovalsProps) {
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const approveSwap = useAppStore((s) => s.approveSwap);
  const rejectSwap = useAppStore((s) => s.rejectSwap);
  const waiting = useAppStore(
    useShallow((s) =>
      selectPendingSwaps(s, contractId).filter((sw) =>
        side === "provider" ? !sw.providerApprovedAt : !sw.clientApprovedAt,
      ),
    ),
  );

  if (waiting.length === 0) return null;
  const labelOf = (k: QuotaKey) => quotaTypes.find((q) => q.key === k)?.labelHe ?? k;

  const rows = (
    <ul className="divide-y divide-slate-100">
      {waiting.map((sw) => (
        <li key={sw.id} className="flex flex-col gap-3 py-3 text-sm first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-medium text-slate-900">
              {fmtNum(sw.amount)} × {labelOf(sw.from)} ← {labelOf(sw.to)}
            </p>
            <p className="text-xs text-slate-500">{sw.requestedBy === "client" ? "בקשה מהלקוח" : "בקשה מהיועצת"}</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => {
                approveSwap(sw.id, side);
                toast.success("ההחלפה אושרה — המכסות עודכנו");
              }}
            >
              אישור
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="flex-1 text-slate-600 sm:flex-none"
              onClick={() => {
                rejectSwap(sw.id);
                toast("בקשת ההחלפה נדחתה");
              }}
            >
              דחייה
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );

  if (bare) return rows;

  return (
    <Card className="rounded-xl border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowLeftRightIcon className="size-4 text-amber-600" aria-hidden />
          בקשות החלפה ממתינות לאישורך
        </CardTitle>
      </CardHeader>
      <CardContent>{rows}</CardContent>
    </Card>
  );
}
