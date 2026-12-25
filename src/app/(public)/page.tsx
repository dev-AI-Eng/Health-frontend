import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarSync,
  CheckCircle2,
  LayoutDashboard,
  MessageCircleQuestion,
  PhoneCall,
  ChartNoAxesColumn,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: the content policy's nonce and the language change with each. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SOTA | Agendamiento de citas médicas con inteligencia artificial",
  description:
    "Un asistente que ayuda a clínicas y consultorios a confirmar y reprogramar citas por WhatsApp, con atención de una persona cuando el caso lo necesita.",
  robots: { index: true, follow: true },
};

/**
 * SOTA's landing page. The headline, the four "Qué hace" pillars, the contact block and the footer
 * mirror SOTA's own public page (sotaagents.tech, read 25 December 2026): no price, customer,
 * certificate or figure that is not there. The added sections (how it works, the follow-up and
 * reports pillars, who it is for, the FAQ) describe behaviour the product genuinely has — the
 * WhatsApp flow, human review of cases that need it, no medical advice, working from the clinic's
 * existing patient list — and claim no number, customer or certification the site does not.
 */
export default async function LandingPage() {
  const t = translator(await currentLocale());

  const badges = ["landing.badge.whatsapp", "landing.badge.human", "landing.badge.data"] as const;
  const steps = ["1", "2", "3"] as const;
  const features = [
    { key: "confirm", icon: MessageCircleQuestion },
    { key: "move", icon: CalendarSync },
    { key: "followup", icon: PhoneCall },
    { key: "panel", icon: LayoutDashboard },
    { key: "reports", icon: ChartNoAxesColumn },
    { key: "data", icon: ShieldCheck },
  ] as const;
  const market = ["1", "2", "3"] as const;
  const faqs = ["1", "2", "3", "4"] as const;

  return (
    <>
      {/* Hero */}
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:pt-20 sm:pb-24 lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">{t("landing.title")}</h1>
            <p className="mt-6 max-w-2xl text-lg text-white/80 text-pretty">{t("landing.lead")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" className="text-brand bg-white hover:bg-white/90">
                <Link href="/sign-in">
                  {t("auth.signIn")}
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white dark:bg-transparent"
              >
                <Link href="/contacto">{t("landing.contactUs")}</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
              {badges.map((key) => (
                <li key={key} className="flex items-center gap-2">
                  <span className="bg-brand-mint size-1.5 rounded-full" aria-hidden />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>
          <figure className="bg-card text-card-foreground rounded-2xl p-5 shadow-2xl">
            <figcaption className="text-muted-foreground mb-4 text-xs font-medium">{t("landing.example")}</figcaption>
            <div className="grid gap-2.5 text-sm">
              <p className="bg-muted max-w-[88%] rounded-2xl rounded-tl-sm px-4 py-2.5">{t("landing.example.clinic")}</p>
              <p className="bg-primary text-primary-foreground max-w-[88%] justify-self-end rounded-2xl rounded-tr-sm px-4 py-2.5">
                {t("landing.example.patient")}
              </p>
              <p className="bg-muted max-w-[88%] rounded-2xl rounded-tl-sm px-4 py-2.5">{t("landing.example.done")}</p>
            </div>
            <p className="text-muted-foreground mt-4 flex items-center gap-2 border-t pt-4 text-xs">
              <CheckCircle2 className="text-primary size-4 shrink-0" aria-hidden />
              {t("landing.example.panel")}
            </p>
          </figure>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-card border-b">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">{t("landing.how")}</h2>
          <p className="text-muted-foreground mt-2 max-w-2xl text-pretty">{t("landing.how.lead")}</p>
          <ol className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-3">
            {steps.map((n) => (
              <li key={n}>
                <span className="bg-brand text-brand-mint grid size-9 place-items-center rounded-full text-sm font-semibold">
                  {n}
                </span>
                <h3 className="mt-4 font-semibold">{t(`landing.how.${n}.title`)}</h3>
                <p className="text-muted-foreground mt-1.5 text-pretty">{t(`landing.how.${n}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What it does */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">{t("landing.what")}</h2>
        <ul className="mt-8 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4">
              <span className="bg-accent text-accent-foreground grid size-11 shrink-0 place-items-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-semibold">{t(`landing.${key}.title`)}</h3>
                <p className="text-muted-foreground mt-1.5 text-pretty">{t(`landing.${key}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Who it is for */}
      <section className="bg-card border-y">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">{t("landing.who")}</h2>
          <p className="text-muted-foreground mt-3 max-w-3xl text-lg text-pretty">{t("landing.who.body")}</p>
        </div>
      </section>

      {/* Why it matters in Colombia */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">{t("landing.market")}</h2>
        <p className="text-muted-foreground mt-2 max-w-2xl text-pretty">{t("landing.market.lead")}</p>
        <ul className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-3">
          {market.map((n) => (
            <li key={n} className="border-primary/60 border-t-2 pt-4">
              <h3 className="font-semibold">{t(`landing.market.${n}.title`)}</h3>
              <p className="text-muted-foreground mt-1.5 text-pretty">{t(`landing.market.${n}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="bg-card border-y">
        <div className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">{t("landing.faq")}</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {faqs.map((n) => (
            <div key={n}>
              <dt className="font-semibold">{t(`landing.faq.${n}.q`)}</dt>
              <dd className="text-muted-foreground mt-1.5 text-pretty">{t(`landing.faq.${n}.a`)}</dd>
            </div>
          ))}
        </dl>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="bg-brand text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("landing.cta.title")}</h2>
            <p className="mt-2 text-white/80 text-pretty">{t("landing.cta.body")}</p>
          </div>
          <Button asChild size="lg" className="text-brand shrink-0 bg-white hover:bg-white/90">
            <Link href="/contacto">
              {t("landing.contactUs")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
