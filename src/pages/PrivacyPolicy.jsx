import SectionHeading from "../components/SectionHeading.jsx";
import { ngoConfig } from "../data/ngoConfig.js";

const PrivacyPolicy = () => {
  return (
    <div className="section-shell space-y-6 pb-16">
      <title>Privacy Policy — ARV Foundation</title>
      <meta
        name="description"
        content="How ARV Foundation collects, processes, retains, and protects personal data under India DPDP guidelines."
      />

      <SectionHeading eyebrow="Privacy & Data Protection" title="Privacy Policy" />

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
          <h2 className="text-lg font-semibold text-slate-800">1. Information We Collect</h2>
          <p>
            When you submit forms or create an account on the {ngoConfig.name} website, we collect only the
            personal information you voluntarily provide: your name, email address, phone number, message or
            inquiry details, partnership or contribution preferences, certificate verification details, and resumes
            (CVs) uploaded as part of internship applications.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">2. Purpose of Collection</h2>
          <p>
            We use this information solely to respond to contact inquiries, coordinate volunteer and contribution
            activities, evaluate internship and partnership proposals, send newsletters you explicitly subscribe to,
            and issue or publicly verify certificates upon request.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">3. Service Providers & Data Processors</h2>
          <p>
            To operate the platform reliably, your submitted information may be processed by our trusted
            infrastructure providers: MongoDB Atlas (database storage), Cloudinary (media and private resume storage),
            and our transactional email provider (Gmail SMTP or Brevo) to deliver confirmation and admin
            notifications.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">4. Data Retention</h2>
          <p>
            Closed contact, volunteer, partnership, contribution, and completed internship application records
            (including uploaded resumes) are retained for up to 24 months from closure/submission, after which
            they are scheduled for removal. Newsletter subscriptions remain active until you unsubscribe via the
            link included in newsletter emails. Certificate verification records remain available so issued
            certificates can continue to be verified.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">5. Your Rights & Deletion Requests</h2>
          <p>
            In accordance with applicable Indian data protection principles (including the Digital Personal Data
            Protection Act), you may request access, correction, or deletion of your personal data at any time by
            writing to{" "}
            <a href={`mailto:${ngoConfig.email}`} className="text-emerald-700 underline font-medium">
              {ngoConfig.email}
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">6. Grievance Officer & Contact</h2>
          <p>
            For any privacy concerns, grievances, or data requests, please contact our Grievance Desk:
            <br />
            <strong>{ngoConfig.name}</strong> ({ngoConfig.address})
            <br />
            Email:{" "}
            <a href={`mailto:${ngoConfig.email}`} className="text-emerald-700 underline">
              {ngoConfig.email}
            </a>
            <br />
            Phone: {ngoConfig.phone}
          </p>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
