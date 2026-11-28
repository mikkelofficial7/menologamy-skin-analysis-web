"use client";

import type { ReactNode, SVGProps } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { SparkleIcon } from "@/components/layout/TabIcons";
import { postJSON } from "@/lib/api-client";
import { useAuthStore, clearSessionMarker } from "@/lib/store/auth-store";
import { useCartStore } from "@/lib/store/cart-store";
import { useSavedStore } from "@/lib/store/saved-store";
import { sealWelcomeHistory } from "@/lib/auth/signin-handoff";

export default function LoginPage() {
  const t = useTranslations("login");
  const router = useRouter();
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const fetchSaved = useSavedStore((s) => s.fetchSaved);

  async function handleContinueAsGuest() {
    // "Continue as Guest" must mean an actual guest — if the browser still
    // carries a real session cookie from an earlier sign-in, this clears it
    // so isGuest checks downstream (Welcome, Your Routine, TopBar, tab bar)
    // aren't fooled into treating this as an authenticated journey.
    await postJSON("/api/auth/logout").catch(() => {});
    clearSessionMarker();
    await Promise.all([fetchUser(), fetchCart(), fetchSaved()]);
    router.push("/welcome?from=guest");
  }

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-surface">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 8%, rgba(161,137,101,0.16), transparent 55%), radial-gradient(circle at 88% 28%, rgba(92,100,77,0.14), transparent 50%)",
        }}
      />

      {/* Brand lockup, standing in for design.png's "GANES" wordmark */}
      <div className="relative z-10 flex items-start px-[22px] pt-5">
        <div>
          <div className="font-display text-[19px] font-semibold tracking-[0.3em] text-canvas-ink">
            {t("brand")}
          </div>
          <p className="mt-0.5 text-[10.5px] tracking-[0.05em] text-canvas-ink-muted">
            {t("brandTagline")}
          </p>
        </div>
      </div>

      {/* Scan visual, standing in for design.png's framed portrait photo */}
      <div className="relative z-10 mx-[22px] mt-5 h-[340px] shrink-0 overflow-hidden rounded-[20px] border border-border bg-surface-2">
        <Image
          src="/assets/login/scan-hero.png"
          alt=""
          fill
          sizes="(max-width: 480px) 100vw, 480px"
          className="object-cover"
          priority
        />
      </div>

      {/* Feature strip, overlapping the scan visual like design.png's icon row */}
      <div className="relative z-10 mx-[22px] -mt-6 grid grid-cols-3 gap-1 rounded-[16px] border border-border bg-surface px-2 py-3.5 shadow-[0_8px_24px_-12px_rgba(36,43,40,0.25)]">
        <Feature icon={<ScanFaceIcon className="h-5 w-5" />} label={t("feature1")} />
        <Feature icon={<DropIcon className="h-5 w-5" />} label={t("feature2")} divider />
        <Feature icon={<SparkleIcon className="h-5 w-5" />} label={t("feature3")} divider />
      </div>

      {/* Powered-by line, mirroring design.png's divider + tagline block */}
      <div className="relative z-10 mt-5 flex flex-1 flex-col items-center justify-end gap-1 px-[22px] text-center">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-text-faint">
          <span className="h-px w-7 bg-border" />
          {t("poweredBy")}
          <span className="h-px w-7 bg-border" />
        </div>
        <p className="font-display text-[14px] leading-snug text-canvas-ink-muted">
          {t("poweredTagline")}
        </p>
      </div>

      {/* CTA area: Google sign-in pill + Continue as Guest, standing in for
          design.png's "Start Skin Analysis" button / "Learn More" link */}
      <div className="relative z-10 mt-5 flex flex-col items-center gap-3 px-[22px] pb-6">
        <GoogleSignInButton
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-primary py-4 text-[15px] font-semibold text-surface disabled:opacity-60"
          onSignedIn={async ({ redirectTo }) => {
            await fetchUser();
            // A first-time sign-in (no scan on file) lands on /welcome —
            // seal it off from whatever page history held before this
            // login screen. A returning user (redirectTo === "/routine")
            // keeps normal history/showcase behavior.
            if (redirectTo === "/welcome") sealWelcomeHistory();
            // replace, not push: sending a freshly-signed-in user Back into
            // the login they just left is never what they want.
            router.replace(redirectTo);
          }}
        >
          <GoogleIcon />
          {t("signInGoogle")}
        </GoogleSignInButton>
        <button
          type="button"
          onClick={handleContinueAsGuest}
          className="text-[13px] font-semibold text-canvas-ink-muted"
        >
          {t("continueGuest")}
        </button>
        <p className="mt-0.5 max-w-[300px] text-center text-[10px] leading-relaxed text-text-faint">
          {t("legal")}
        </p>
      </div>
    </div>
  );
}

function Feature({
  icon,
  label,
  divider,
}: {
  icon: ReactNode;
  label: string;
  divider?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center gap-1.5 px-1 text-center ${
        divider ? "border-l border-border" : ""
      }`}
    >
      <span className="text-primary">{icon}</span>
      <span className="text-[10.5px] font-medium leading-tight text-canvas-ink">
        {label}
      </span>
    </div>
  );
}

function ScanFaceIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 9V6a2 2 0 0 1 2-2h3" />
      <path d="M20 9V6a2 2 0 0 0-2-2h-3" />
      <path d="M4 15v3a2 2 0 0 0 2 2h3" />
      <path d="M20 15v3a2 2 0 0 1-2 2h-3" />
      <circle cx="9.5" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="11" r="0.9" fill="currentColor" stroke="none" />
      <path d="M9.5 15c.8.6 1.7.9 2.5.9s1.7-.3 2.5-.9" />
    </svg>
  );
}

function DropIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 3c3 4 6 7.6 6 11a6 6 0 1 1-12 0c0-3.4 3-7 6-11Z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.71A5.4 5.4 0 0 1 3.69 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.59-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}
