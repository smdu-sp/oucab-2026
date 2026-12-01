"use client";

import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { signOutAdmin } from "../actions";
import { useTransition } from "react";

export default function BtnSignOutAdmin() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => startTransition(async () => {
        try {
          await signOutAdmin();
        } catch (e) {
          if (e instanceof Error && "digest" in e && String((e as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) return;
        }
      })}
      className="text-destructive hover:text-destructive"
    >
      <LogOut className="w-4 h-4 mr-1.5" /> Sair
    </Button>
  );
}
