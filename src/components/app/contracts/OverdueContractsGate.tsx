"use client";

import { OverdueContractDialog } from "@/components/app/contracts/OverdueContractDialog";
import { useAppRouter } from "@/hooks/use.app.router";
import { useMe } from "@/hooks/useMe";
import { useOverdueReminder } from "@/hooks/useOverdueReminder";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * S4-19: while the signed-in party has overdue contracts, remind them with a
 * pop-up for the oldest one. 1amdj41mqxk: it is a reminder, not a block —
 * closing it or opening the contract details keeps it closed for that
 * contract for this session. Once the contract opened from it is done the
 * user returns home (BRD).
 */
export const OverdueContractsGate = () => {
  const { me } = useMe();
  const { contract, dismiss, overdue } = useOverdueReminder();
  const router = useAppRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const handling = useRef<string | null>(null);

  useEffect(() => {
    if (!handling.current || !overdue.data) return;
    if (overdue.data.some((item) => item.id === handling.current)) {
      return;
    }
    handling.current = null;
    router.push("/");
  }, [overdue.data, router]);

  if (!contract) return null;
  const onDetails =
    (pathname.endsWith("/contracts") &&
      searchParams.get("contractId") === contract.id) ||
    pathname.endsWith(`/contracts/${contract.id}`);
  if (onDetails) return null;

  return (
    <OverdueContractDialog
      contractNumber={String(contract.publicId ?? contract.id)}
      isProvider={Boolean(me?.provider)}
      onClose={() => dismiss(contract.id)}
      onOpenDetails={() => {
        handling.current = contract.id;
        dismiss(contract.id);
        router.push(`/contracts?contractId=${contract.id}`);
      }}
    />
  );
};
