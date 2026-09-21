import Link from "next/link";

export function SiteFooter() {
  const odpc = process.env.NEXT_PUBLIC_ODPC_NUMBER;
  const controller =
    process.env.NEXT_PUBLIC_CONTROLLER_NAME ??
    "Office of the Nairobi Woman Representative";
  const contact = process.env.NEXT_PUBLIC_CONTROLLER_CONTACT ?? "";
  return (
    <footer className="bg-nairobi-deep text-sm text-warm-sand">
      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="font-bold text-white">Sauti Mtaani Nairobi</p>
          <p className="mt-1 italic">Your voice. Your ward. Your Nairobi.</p>
          <p className="mt-3 text-xs leading-relaxed">
            Controller: {controller}
            {contact ? (
              <>
                <br />
                Contact: {contact}
              </>
            ) : null}
          </p>
          <p className="mt-2 text-xs">
            ODPC status:{" "}
            {odpc ? (
              <>Registered — No. {odpc}</>
            ) : (
              <>Registration details available from the Controller on request.</>
            )}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 font-semibold">
          <Link className="hover:underline" href="/privacy">Privacy Notice</Link>
          <Link className="hover:underline" href="/delete-data">Delete My Data</Link>
          <Link className="hover:underline" href="/methodology">Methodology</Link>
          <Link className="hover:underline" href="/about">About the Office & NGAAF</Link>
        </nav>
      </div>
      <div className="border-t border-white/20">
        <p className="mx-auto max-w-4xl px-4 py-4 text-xs leading-relaxed sm:px-6">
          Participation in these polls has no effect on eligibility for bursaries,
          NGAAF programmes, government assistance, public services, opportunities,
          or benefits. Results come from a self-selected online group and are not a
          scientific opinion poll.
        </p>
      </div>
    </footer>
  );
}
