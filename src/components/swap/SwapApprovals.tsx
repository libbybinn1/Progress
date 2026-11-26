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
}

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function SwapApprovals({ contractId, side }: SwapApprovalsProps) {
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

  return (
    <Card className="rounded-xl border-warning-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowLeftRightIcon className="size-4 text-primary" aria-hidden />
          בקשות החלפה ממתינות לאישורך
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {waiting.map((sw) => (
            <li
              key={sw.id}
              className="flex flex-col gap-3 rounded-xl border bg-warning/40 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">
                  {fmtNum(sw.amount)} × {labelOf(sw.from)} ← {labelOf(sw.to)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {sw.requestedBy === "client" ? "בקשה מהלקוח" : "בקשה מהיועצת"}
                </p>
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
                  variant="outline"
                  className="flex-1 sm:flex-none"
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
      </CardContent>
    </Card>
  );
}
