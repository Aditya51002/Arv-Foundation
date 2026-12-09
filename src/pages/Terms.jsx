import SectionHeading from "../components/SectionHeading.jsx";
import { ngoConfig } from "../data/ngoConfig.js";

const Terms = () => {
  return (
    <div className="section-shell space-y-6 pb-16">
      <title>Terms of Use — ARV Foundation</title>
      <meta
        name="description"
        content="Terms of use placeholder for the ARV Foundation website, forms, and certificate verification services."
      />

      <SectionHeading eyebrow="Website Terms" title="Terms of Use" />

      {import.meta.env.DEV && (
        <div
          role="note"
          className="rounded-xl border border-amber-400/50 bg-amber-100/80 px-4 py-3 text-sm font-medium text-amber-900"
        >
          TODO: Legal review pending — placeholder text for development review only.
        </div>
      )}

      <div className="glass-card border border-slate-300 rounded-2xl p-6 md:p-8 space-y-6 text-sm md:text-base text-slate-700 leading-relaxed">
        <p className="text-xs text-slate-500">
          [Placeholder Notice — Legal review pending before production publication]
        </p>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">1. Acceptance of Terms</h2>
          <p>
            By accessing or submitting forms on the {ngoConfig.name} website, you agree to provide accurate
            information and to use this website solely for lawful informational, volunteering, partnership, or
            certificate-related purposes.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">2. Inquiries, Volunteering & Certificates</h2>
          <p>
            Submission of a volunteer, internship, partnership, contribution inquiry, or certificate request form
            does not automatically create an employment relationship, binding contract, or payment transaction.
            Certificates issued by {ngoConfig.name} remain subject to verification against our official registry.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">3. Content & Trademarks</h2>
          <p>
            All photos, descriptions, logos, and program materials displayed on this site belong to{" "}
            {ngoConfig.name} or are published with permission and may not be misrepresented or reused to
            impersonate the organization.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">4. Contact</h2>
          <p>
            Questions regarding these Terms may be sent to{" "}
            <a href={`mailto:${ngoConfig.email}`} className="text-emerald-700 underline font-medium">
              {ngoConfig.email}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
};

export default Terms;
