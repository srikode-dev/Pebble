/** Chooses what kind of account it is */
export default function KindSelect({ value, onChange }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] font-semibold">
      Kind of account
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-13 rounded-2xl border-[1.5px] border-[#6e7771] bg-white px-3 text-base">
        <option value="daily">Daily, such as a bank account</option>
        <option value="savings">Savings</option>
        <option value="cash">Cash</option>
      </select>
    </label>
  );
}
