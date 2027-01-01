import { formatMoney } from "../../utils/money.js";

/** The same numbers as text, for exact amounts and for screen readers. rows: [[name, paise, ...]] */
export default function ChartTable({ heads, rows }) {
  return (
    <details className="pt-1">
      <summary className="flex h-11 cursor-pointer items-center text-sm font-bold text-river select-none hover:underline">
        Show amounts
      </summary>
      <div className="max-h-60 overflow-y-auto rounded-2xl bg-mist/60 p-3">
        <table className="w-full text-sm">
          <thead className="text-muted">
            <tr>
              {heads.map((head, index) => (
                <th key={head} scope="col" className={`pb-1.5 font-semibold ${index ? "text-right" : "text-left"}`}>
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...amounts]) => (
              <tr key={name} className="border-t border-stone/80">
                <th scope="row" className="py-1.5 text-left font-medium">{name}</th>
                {amounts.map((paise, index) => (
                  <td key={heads[index + 1]} className="money-num text-right font-bold">{formatMoney(paise)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
