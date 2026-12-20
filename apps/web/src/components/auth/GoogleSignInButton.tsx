"use client";

import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useRouter } from "next/navigation";
import { useAuth, type UserRole } from "@/lib/auth-context";

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export function GoogleAuthProvider({ children }: { children: React.ReactNode }) {
  if (!googleClientId) return <>{children}</>;
  return <GoogleOAuthProvider clientId={googleClientId}>{children}</GoogleOAuthProvider>;
}

export function GoogleSignInButton({
  role,
  redirectUrl,
  onError,
}: {
  role: UserRole;
  redirectUrl?: string | null;
  onError: (message: string) => void;
}) {
  const router = useRouter();
  const { loginWithGoogle } = useAuth();

  if (!googleClientId) {
    return (
      <p className="text-center text-xs text-on-surface-variant">
        Google sign-in is unavailable until it is configured.
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <GoogleLogin
        text="continue_with"
        onSuccess={async ({ credential }) => {
          if (!credential) {
            onError("Google did not return a sign-in credential.");
            return;
          }
          try {
            const user = await loginWithGoogle(credential, role);
            if (redirectUrl) {
              router.push(redirectUrl);
            } else {
              router.push(user.role === "PG_OWNER" ? "/owner/dashboard" : "/pgs");
            }
          } catch (error) {
            onError(error instanceof Error ? error.message : "Google sign-in failed.");
          }
        }}
        onError={() => onError("Google sign-in failed. Please try again.")}
      />
    </div>
  );
}
