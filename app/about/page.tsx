import { ProgrammeSlideshow } from "@/components/ProgrammeSlideshow";

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
          About the Office & NGAAF
        </h1>
        <p className="text-sm leading-relaxed">
          Sauti Mtaani Nairobi is operated by the{" "}
          <strong>Office of the Nairobi Woman Representative, Hon. Esther Passaris</strong>,
          who serves as <strong>NGAAF Patron for Nairobi County</strong> under the National
          Government Affirmative Action Fund (NGAAF).
        </p>
        <p className="text-sm leading-relaxed">
          NGAAF supports bursaries, women empowerment groups, youth enterprise and persons
          with disabilities, among other county programmes. This platform collects resident
          feedback to guide priorities — it is not a benefits application system, and taking
          part does not affect eligibility for any programme.
        </p>
      </div>
      <ProgrammeSlideshow />
    </div>
  );
}
