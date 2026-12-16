import { redirect } from "next/navigation";
import { getSession, passwordConfigured } from "@/lib/auth";
import { CLINIC } from "@/lib/clinic";
import { SignInForm } from "./form";

export default async function SignInPage() {
  const session = await getSession();
  if (session) redirect("/today");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col justify-center px-4 py-8">
      <img src="/brand/mark.svg" alt="" className="h-14 w-14" />
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Clinic team</p>
      <h1 className="mt-1 font-serif text-4xl leading-none">Health 1st Command Center</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Shared staff access for {CLINIC.name}. It is meant to open inside GoHighLevel. One shared password unlocks it for the team. The name you type is only a label on decisions, and it is not checked.
      </p>
      <SignInForm configured={passwordConfigured()} />
      <p className="mt-6 text-xs leading-5 text-muted">
        {CLINIC.address}
        <br />
        {CLINIC.phone} · {CLINIC.instagram}
        <br />
        Do not enter patient names or health information.
      </p>
    </main>
  );
}
