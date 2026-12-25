import "server-only";
import { Suspense } from "react";
import { StatsError } from "./stats-status";

async function Loaded<T>({ load, render }: { load: () => Promise<T>; render: (data: T) => React.ReactNode }) {
  let data: T;
  try {
    data = await load();
  } catch {
    return <StatsError />;
  }
  return render(data);
}

/** One independently streamed part of a stats page: skeleton, data, or error. */
export function StatsBlock<T>({
  fallback,
  ...props
}: {
  fallback: React.ReactNode;
  load: () => Promise<T>;
  render: (data: T) => React.ReactNode;
}) {
  return (
    <Suspense fallback={fallback}>
      <Loaded {...props} />
    </Suspense>
  );
}
