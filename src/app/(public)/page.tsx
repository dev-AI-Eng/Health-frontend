import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarSync, LayoutDashboard, MessageCircleQuestion, ShieldCheck } from "lucide-react";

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
 * SOTA's landing page. What it says is what SOTA's own public page says (sotaagents.tech, read
 * on 24 December 2026): no price, customer, certificate or figure that is not there.
 */
export default async function LandingPage() {
  const t = translator(await currentLocale());
  const blocks = [
    { key: "confirm", icon: MessageCircleQuestion },
    { key: "move", icon: CalendarSync },
    { key: "panel", icon: LayoutDashboard },
    { key: "data", icon: ShieldCheck },
  ] as const;

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 sm:pt-24">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">{t("landing.title")}</h1>
        <p className="text-muted-foreground mt-6 max-w-2xl text-lg text-pretty">{t("landing.lead")}</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/sign-in">
              {t("auth.signIn")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#contacto">{t("landing.contactUs")}</a>
          </Button>
        </div>
      </section>

      <section className="bg-accent/60 border-y">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">{t("landing.what")}</h2>
          <ul className="mt-8 grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {blocks.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-4">
                <Icon className="text-primary mt-0.5 size-6 shrink-0" aria-hidden />
                <div>
                  <h3 className="font-semibold">{t(`landing.${key}.title`)}</h3>
                  <p className="text-muted-foreground mt-1.5 text-pretty">{t(`landing.${key}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contacto" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">{t("landing.contact")}</h2>
        <p className="mt-2 font-medium">SOTA – Soluciones Tecnológicas Avanzadas</p>
        <dl className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground text-sm">{t("landing.phone")}</dt>
            <dd className="mt-1">
              <a href="tel:+573004937848" className="hover:text-primary underline underline-offset-4">
                300 493 7848
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-sm">{t("auth.email")}</dt>
            <dd className="mt-1">
              <a href="mailto:jimymora@gmail.com" className="hover:text-primary underline underline-offset-4">
                jimymora@gmail.com
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-sm">{t("landing.address")}</dt>
            <dd className="mt-1">Carrera 82 A 21 - 159, Belén La Palma, Medellín, Antioquia, Colombia</dd>
          </div>
        </dl>
      </section>

      <footer className="border-t">
        <p className="text-muted-foreground mx-auto max-w-6xl px-5 py-6 text-xs">
          SOTA.COM · Establecimiento de comercio de Jimy Luis Antonio Mora Russy · NIT 15244605-8 · Medellín, Colombia
        </p>
      </footer>
    </>
  );
}
