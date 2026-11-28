"use client";

import type { SVGProps } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonClassName } from "@/components/ui/Button";

export default function WelcomePage() {
  const t = useTranslations("welcome");
  // A fresh Google sign-in (no scan on file) pads real "/login" history
  // entries before navigating here — see sealWelcomeHistory in
  // lib/auth/signin-handoff.ts — so Back from this screen just lands on
  // /login via Next's normal navigation; nothing custom needed here.

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-surface px-[18px] pt-5 pb-[18px]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 8%, rgba(161,137,101,0.16), transparent 55%), radial-gradient(circle at 88% 28%, rgba(92,100,77,0.14), transparent 50%)",
        }}
      />

      {/* Eyebrow + headline, same typographic language as the Login screen */}
      <div className="relative z-10">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-secondary">
          {t("eyebrow")}
          <span className="h-px w-7 bg-secondary/50" />
        </div>
        <h1 className="mt-2.5 font-display text-[26px] font-semibold leading-[1.15] text-canvas-ink">
          {t("title")}
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-canvas-ink-muted">
          {t("subtitle")}
        </p>
      </div>

      {/* Skin close-up visual, framed like Login's scan panel — image fills the frame completely */}
      <div className="relative z-10 mt-5 min-h-0 flex-1 overflow-hidden rounded-[20px] border border-border bg-surface-2">
        <Image
          src="/assets/welcome/skin-hero-v3.png"
          alt=""
          fill
          sizes="(max-width: 480px) 100vw, 480px"
          className="object-cover object-center"
          priority
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(23,63,53,0) 55%, rgba(23,63,53,0.65) 100%)",
          }}
        />
        <ScanCorner className="absolute left-3 top-3 h-6 w-6 text-surface/80" />
        <ScanCorner className="absolute right-3 top-3 h-6 w-6 -scale-x-100 text-surface/80" />
        <ScanCorner className="absolute bottom-3 left-3 h-6 w-6 -scale-y-100 text-surface/80" />
        <ScanCorner className="absolute bottom-3 right-3 h-6 w-6 -scale-x-100 -scale-y-100 text-surface/80" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-4">
          <p className="text-center text-[12.5px] font-bold leading-relaxed text-surface">
            {t("subtitleBold")}
          </p>
          <Link href="/scan" className={buttonClassName({ className: "block w-full" })}>
            {t("startScan")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ScanCorner(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" {...props}>
      <path d="M2 10V4a2 2 0 0 1 2-2h6" />
    </svg>
  );
}
