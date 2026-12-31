import { formatMoney } from "../../utils/money.js";

/** The same numbers as text, for exact amounts and for screen readers. rows: [[name, paise, ...]] */
export default function ChartTable({ heads, rows }) {
  return (
    <details className="pt-1">
      <summary className="flex h-11 cursor-pointer items-center text-sm font-bold text-river">Show amounts</summary>
      <table className="w-full text-sm">
        <thead className="text-muted">
          <tr>
            {heads.map((head, index) => (
              <th key={head} scope="col" className={`pb-1 font-semibold ${index ? "text-right" : "text-left"}`}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...amounts]) => (
            <tr key={name} className="border-t border-stone">
              <th scope="row" className="py-1.5 text-left font-medium">{name}</th>
              {amounts.map((paise, index) => (
                <td key={heads[index + 1]} className="text-right font-bold">{formatMoney(paise)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
