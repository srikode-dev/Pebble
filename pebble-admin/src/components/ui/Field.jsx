/** A labelled input. Text is 16px so iPhones don't zoom in when you tap it. */
export default function Field({ label, className = "", ...inputProps }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] font-semibold">
      {label}
      <input {...inputProps} className={`h-13 w-full rounded-2xl border-[1.5px] border-[#6e7771] bg-white px-3.5 text-base ${className}`} />
    </label>
  );
}
