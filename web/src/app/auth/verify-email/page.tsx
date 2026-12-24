"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [message, setMessage] = useState("Verifying your email...");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!token) return;

    let active = true;
    api.auth.verifyEmail(token).then(
      (result) => {
        if (active) setMessage(result.message);
      },
      (error: unknown) => {
        if (active) {
          setMessage(error instanceof Error ? error.message : "Email verification failed.");
          setFailed(true);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [token]);

  const displayMessage = token ? message : "This verification link is missing its token.";
  const hasFailed = failed || !token;

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border-subtle bg-pure-white p-8 text-center shadow-xl">
        <h1 className="text-2xl font-black text-on-surface">Email verification</h1>
        <p className={`mt-3 text-sm ${hasFailed ? "text-accent-rose" : "text-on-surface-variant"}`}>
          {displayMessage}
        </p>
        {hasFailed && (
          <p className="mt-2 text-xs text-on-surface-variant">
            Verification links expire after one hour. Return to registration to request another.
          </p>
        )}
        {!hasFailed && message !== "Verifying your email..." && (
          <Link
            href="/auth/login"
            className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
          >
            Sign in
          </Link>
        )}
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-on-surface-variant">Verifying email...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
