import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card text-center">
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-stone">The page you asked for does not exist.</p>
      <Link href="/" className="btn-primary mt-4">Home</Link>
    </div>
  );
}
