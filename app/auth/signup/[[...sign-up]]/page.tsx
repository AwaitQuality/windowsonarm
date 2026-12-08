import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex min-h-[calc(100dvh-var(--header-h))] flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Join the community
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          Create a free account to add apps, vote on statuses and write
          reviews.
        </p>
      </div>
      <SignUp />
    </div>
  );
}
