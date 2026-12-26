"use client";

/**
 * One clinic protocol, edited.
 *
 * Uncontrolled, like the settings form: the browser's FormData is what the
 * action reads. The content gate is the API's, not this form's, so wording that
 * would give medical advice comes back as a toast rather than being judged here.
 */

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/actions";
import type { ClinicProtocol } from "@/lib/api";

const MAX_CONTENT = 200;

export interface ProtocolLabels {
  topicLabel: string;
  topicHint: string;
  titleField: string;
  content: string;
  contentHint: string;
  active: string;
  activeHint: string;
  none: string;
  save: string;
  saving: string;
}

export function ProtocolForm({
  topic,
  existing,
  action,
  labels,
}: {
  topic: string;
  existing: ClinicProtocol | null;
  action: (form: FormData) => Promise<ActionResult>;
  labels: ProtocolLabels;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <form
      action={(form) =>
        start(async () => {
          const result = await action(form);
          if (result.ok) {
            toast.success(result.message);
            router.refresh();
          } else {
            toast.error(result.message);
          }
        })
      }
      className="max-w-2xl"
    >
      <input type="hidden" name="topic" value={topic} />
      <Card>
        <CardContent className="grid gap-5">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">{labels.topicLabel}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{labels.topicHint}</p>
            {existing === null ? (
              <p className="text-muted-foreground mt-2 text-sm italic">{labels.none}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`title-${topic}`}>{labels.titleField}</Label>
            <Input
              id={`title-${topic}`}
              name="title"
              defaultValue={existing?.title ?? labels.topicLabel}
              maxLength={120}
              required
              disabled={pending}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`content-${topic}`}>{labels.content}</Label>
            <textarea
              id={`content-${topic}`}
              name="content"
              defaultValue={existing?.content ?? ""}
              maxLength={MAX_CONTENT}
              required
              disabled={pending}
              rows={3}
              className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="text-muted-foreground text-xs">{labels.contentHint}</p>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="active"
              defaultChecked={existing?.active ?? true}
              disabled={pending}
              className="accent-primary mt-0.5 size-4 shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <span className="min-w-0 text-sm">
              <span className="font-medium">{labels.active}</span>
              <span className="text-muted-foreground block">{labels.activeHint}</span>
            </span>
          </label>

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {labels.saving}
                </>
              ) : (
                labels.save
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
