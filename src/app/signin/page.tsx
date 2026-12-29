import type { Metadata } from "next";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { SignInOptions } from "@/components/auth/SignInOptions";

export const metadata: Metadata = { title: "Sign in · Paropkar" };

export default function SignInPage() {
  return (
    <AuthFrame>
      <SignInOptions />
    </AuthFrame>
  );
}
