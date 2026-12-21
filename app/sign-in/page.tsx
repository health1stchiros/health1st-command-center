import { redirect } from "next/navigation";
import { getSession, passwordConfigured } from "@/lib/auth";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function SignInPage() {
  const session = await getSession();
  if (session) redirect("/today");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-4 py-8">
      <img src="/brand/mark.svg" alt="" className="h-12 w-12" />
      <h1 className="mt-4 font-serif text-4xl leading-tight">Health 1st</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Enter the clinic staff password to open the Command Center. You stay signed in on this phone or computer for 30 days.</p>
      <SignInForm ready={passwordConfigured()} />
    </main>
  );
}
