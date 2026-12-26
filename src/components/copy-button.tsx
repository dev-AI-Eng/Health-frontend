"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

/** Puts a text on the clipboard. A browser refuses it on a page that is not https or localhost. */
export function CopyButton({ text, label, done, failed }: { text: string; label: string; done: string; failed: string }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success(done);
        } catch {
          toast.error(failed);
        }
      }}
    >
      <Copy className="size-3.5" aria-hidden />
      {label}
    </Button>
  );
}
