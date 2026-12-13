export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-4">
        <div className="size-14 animate-pulse rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600" />
        <div className="h-3 w-32 animate-pulse rounded-full bg-white/10" />
        <div className="h-3 w-20 animate-pulse rounded-full bg-white/10" />
      </div>
    </div>
  );
}
