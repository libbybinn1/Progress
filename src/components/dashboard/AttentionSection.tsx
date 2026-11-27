"use client";
// src/components/dashboard/AttentionSection.tsx — "דורש תשומת לב" on /provider: simple rows for open blocking
// client tasks and swap requests waiting for the provider's approval (demo step 9). Hidden when there are none.

import Link from "next/link";
import { ArrowLeftRight, Pause } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectOpenBlockingTasks } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import type { QuotaKey, SwapRequest, Task } from "@/types";

const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function useClientOf(contractId: string) {
  return useAppStore((s) => {
    const c = selectContract(s, contractId);
    return c ? selectClient(s, c.clientId) : undefined;
  });
}

function BlockingRow({ task }: { task: Task }) {
  const client = useClientOf(task.contractId);
  const stageTitle = useAppStore((s) => s.stages.find((st) => st.id === task.stageId)?.title);

  return (
    <li className="relative flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700" aria-hidden>
        <Pause className="size-3 fill-current" strokeWidth={0} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-sm font-medium text-slate-900 sm:truncate">{task.title}</div>
        <div className="truncate text-xs text-slate-500">
          {client?.name ?? "לקוח"}
          {stageTitle && ` · ${stageTitle}`} · ממתין ללקוח
        </div>
      </div>
      {client && (
        <Link
          href={`/provider/clients/${client.id}`}
          className="shrink-0 rounded-lg px-2 py-1 text-sm font-semibold text-primary after:absolute after:inset-0 after:content-[''] hover:bg-indigo-50"
        >
          פתח
        </Link>
      )}
    </li>
  );
}

function SwapRow({ sw }: { sw: SwapRequest }) {
  const client = useClientOf(sw.contractId);
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const approveSwap = useAppStore((s) => s.approveSwap);
  const rejectSwap = useAppStore((s) => s.rejectSwap);
  const labelOf = (k: QuotaKey) => quotaTypes.find((q) => q.key === k)?.labelHe ?? k;

  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700" aria-hidden>
          <ArrowLeftRight className="size-3.5" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-900">
            בקשת החלפה: {fmtNum(sw.amount)} × {labelOf(sw.from)} ← {labelOf(sw.to)}
          </div>
          <div className="truncate text-xs text-slate-500">
            {client?.name ?? "לקוח"} · {sw.requestedBy === "client" ? "בקשה מהלקוח" : "בקשה מהיועצת"} · ממתין לאישורך
          </div>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 ps-10 sm:ps-0">
        <Button
          size="sm"
          variant="outline"
          className="border-indigo-200 text-primary hover:bg-indigo-50"
          onClick={() => {
            approveSwap(sw.id, "provider");
            toast.success("ההחלפה אושרה — המכסות עודכנו");
          }}
        >
          אישור
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            rejectSwap(sw.id);
            toast("בקשת ההחלפה נדחתה");
          }}
        >
          דחייה
        </Button>
      </div>
    </li>
  );
}

export function AttentionSection() {
  const tasks = useAppStore(useShallow((s) => selectOpenBlockingTasks(s)));
  const swaps = useAppStore(
    useShallow((s) => s.swapRequests.filter((sw) => sw.status === "pending" && !sw.providerApprovedAt)),
  );
  const count = tasks.length + swaps.length;
  if (count === 0) return null;

  return (
    <section aria-labelledby="attention-heading" className="mb-8">
      <h2 id="attention-heading" className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
        <span className="size-2 rounded-full bg-amber-500" aria-hidden />
        דורש תשומת לב
        <span className="text-sm font-normal text-slate-400 tabular-nums">{count}</span>
      </h2>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-amber-200 bg-white">
        {swaps.map((sw) => (
          <SwapRow key={sw.id} sw={sw} />
        ))}
        {tasks.map((t) => (
          <BlockingRow key={t.id} task={t} />
        ))}
      </ul>
    </section>
  );
}
