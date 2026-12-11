// Simple single-series column chart (orders per hour / weekday). One color, thin bars, hover tooltip.

type Props = { values: number[]; labels: string[]; unit: string; showEvery?: number };

export function BarChart({ values, labels, unit, showEvery = 1 }: Props) {
  const max = Math.max(1, ...values);
  return (
    <div>
      <div className="flex h-36 items-end gap-[2px] border-b border-neutral-200" role="img" aria-label={`Diagramm: ${unit}`}>
        {values.map((v, i) => (
          <div key={i} className="group relative flex h-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-6 rounded-t-[4px] bg-neutral-800 transition group-hover:bg-neutral-500"
              style={{ height: v ? `${Math.max(3, (v / max) * 100)}%` : 0 }}
            />
            <span className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs text-white group-hover:block">
              {labels[i]}: {v} {unit}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-neutral-500">
        {labels.map((l, i) => (
          <span key={i} className="flex-1 text-center">
            {i % showEvery === 0 ? l : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <th>{labels[i]}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}
