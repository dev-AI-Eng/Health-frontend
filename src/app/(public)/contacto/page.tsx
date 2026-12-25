import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { translator } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale";

/** Rendered per request: the content policy's nonce and the language change with each. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contacto | SOTA",
  description: "Escríbanos por WhatsApp, llámenos o envíenos un correo. SOTA – Soluciones Tecnológicas Avanzadas, Medellín, Colombia.",
  robots: { index: true, follow: true },
};

const PHONE_DISPLAY = "300 493 7848";
const ADDRESS = "Carrera 82 A 21 - 159, Belén La Palma, Medellín, Antioquia, Colombia";

/**
 * Contact page. The channels are real and work: WhatsApp (wa.me), a tel: call and a mailto:, plus
 * the address — the same details SOTA's public site shows. No contact form: there is no endpoint to
 * receive it, and a form that goes nowhere is a dead end. The WhatsApp link assumes the contact
 * number is reachable on WhatsApp, which the product's own channel makes the natural first choice.
 */
export default async function ContactPage() {
  const t = translator(await currentLocale());

  const methods = [
    {
      key: "whatsapp",
      icon: MessageCircle,
      label: t("contact.whatsapp"),
      value: PHONE_DISPLAY,
      href: "https://wa.me/573004937848",
      external: true,
    },
    { key: "phone", icon: Phone, label: t("landing.phone"), value: PHONE_DISPLAY, href: "tel:+573004937848", external: false },
    { key: "email", icon: Mail, label: t("auth.email"), value: "jimymora@gmail.com", href: "mailto:jimymora@gmail.com", external: false },
    { key: "address", icon: MapPin, label: t("landing.address"), value: ADDRESS, href: undefined, external: false },
  ] as const;

  return (
    <section className="mx-auto max-w-3xl px-5 py-16 sm:py-20">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("landing.contact")}</h1>
      <p className="text-muted-foreground mt-3 text-lg text-pretty">{t("contact.lead")}</p>
      <p className="mt-6 font-medium">SOTA – Soluciones Tecnológicas Avanzadas</p>

      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {methods.map(({ key, icon: Icon, label, value, href, external }) => {
          const inner = (
            <>
              <span className="bg-accent text-accent-foreground grid size-10 shrink-0 place-items-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="text-muted-foreground block text-sm">{label}</span>
                <span className="mt-0.5 block font-medium text-pretty">{value}</span>
              </span>
            </>
          );
          return (
            <li key={key}>
              {href ? (
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="bg-card hover:border-primary/50 flex items-start gap-4 rounded-xl border p-5 transition-colors"
                >
                  {inner}
                </a>
              ) : (
                <div className="bg-card flex items-start gap-4 rounded-xl border p-5">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
