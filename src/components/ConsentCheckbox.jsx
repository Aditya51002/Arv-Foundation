import { Link } from "react-router-dom";

export default function ConsentCheckbox({
  id,
  checked,
  onChange,
  disabled = false,
  className = "",
}) {
  return (
    <div className={`flex items-start gap-2.5 text-left ${className}`}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required
        disabled={disabled}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-2 focus:ring-amber-400 cursor-pointer"
      />
      <label htmlFor={id} className="text-xs text-slate-600 leading-relaxed cursor-pointer">
        I agree to the{" "}
        <Link to="/privacy" className="text-emerald-700 underline hover:text-emerald-800 font-medium">
          Privacy Policy
        </Link>{" "}
        and consent to ARV Foundation processing my submitted details.
      </label>
    </div>
  );
}
