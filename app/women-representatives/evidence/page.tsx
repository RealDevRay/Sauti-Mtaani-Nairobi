import { redirect } from "next/navigation";

/** Evidence hub removed from the resident flow — rankings are vote-only. */
export default function NationalEvidenceRedirect() {
  redirect("/women-representatives/about");
}