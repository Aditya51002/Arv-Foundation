export default function EmailFailedBadge({ emailStatus, emailError }) {
  if (emailStatus !== "failed") return null;

  return (
    <span
      title={emailError || "Email notification failed"}
      className="inline-flex items-center rounded-full border border-red-400/30 bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-600"
    >
      email failed
    </span>
  );
}
