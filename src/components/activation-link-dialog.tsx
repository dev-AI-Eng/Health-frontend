"use client";

/**
 * Shows a one-time activation link for the administrator to hand over.
 *
 * The link is `<origin>/activate#<token>`: the token sits in the URL fragment,
 * which a browser never sends to a server, so the person opens it and only
 * their own browser ever holds the token. It is shown once — the API keeps only
 * its hash — so there is no "show again".
 */

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface LinkLabels {
  title: string;
  hint: string;
  copy: string;
  copied: string;
  expires: string;
  close: string;
}

export function ActivationLinkDialog({
  link,
  labels,
  onOpenChange,
}: {
  link: { token: string; expiresAt: string } | null;
  labels: LinkLabels;
  onOpenChange: (open: boolean) => void;
}) {
  const [copied, setCopied] = useState(false);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const url = link ? `${origin}/activate#${link.token}` : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard blocked (no permission, insecure context): the field is
      // selectable, so the administrator can still copy it by hand.
    }
  }

  return (
    <Dialog
      open={link !== null}
      onOpenChange={(open) => {
        if (!open) setCopied(false);
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>{labels.hint}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
          <Button type="button" variant="outline" onClick={copy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? labels.copied : labels.copy}
          </Button>
        </div>
        {link ? (
          <p className="text-muted-foreground text-xs">
            {labels.expires}: {new Date(link.expiresAt).toLocaleString()}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {labels.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
