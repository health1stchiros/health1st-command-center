import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function SignInPage() {
  const identity = await getIdentity(await headers());
  if (identity.verified) redirect("/today");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-4 py-8">
      <img src="/brand/mark.svg" alt="" className="h-12 w-12" />
      <h1 className="mt-4 font-serif text-4xl leading-tight">Health 1st</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Sign in with Grok Bot to open the Command Center.</p>
    </main>
  );
}
