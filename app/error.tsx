"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card text-center" role="alert">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-stone">Please try again. No details are exposed here by design.</p>
      <button onClick={reset} className="btn-primary mt-4">Try again</button>
    </div>
  );
}
