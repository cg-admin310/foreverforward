import { contrast, passes, REQUIRED } from "@/lib/brand/contrast";
import { PALETTE_KEYS, type Direction } from "@/lib/brand/directions";

const KIND_LABEL = { text: "Text", large: "Large text", ui: "UI and graphics" } as const;

export function PalettePanel({ d }: { d: Direction }) {
  const rows = d.pairs.map((p) => {
    const ratio = contrast(d.palette[p.fg], d.palette[p.bg]);
    return { ...p, ratio, ok: passes(ratio, p.kind) };
  });
  const failing = rows.filter((r) => !r.ok).length;

  return (
    <div className="bb-palette">
      <ul className="bb-swatches" aria-label={`${d.name} palette`}>
        {PALETTE_KEYS.map((k) => (
          <li key={k} className="bb-swatch">
            <span className="bb-swatch-chip" style={{ background: d.palette[k] }} />
            <span className="bb-swatch-name">{k}</span>
            <span className="bb-swatch-hex">{d.palette[k]}</span>
            <span className="bb-swatch-note">{d.paletteNotes[k]}</span>
          </li>
        ))}
      </ul>

      <div className="bb-table-wrap" tabIndex={0} role="region" aria-label={`${d.name} contrast checks`}>
        <table className="bb-table">
          <caption>
            Every color pair this direction uses, checked against WCAG 2.2 AA:{" "}
            {failing === 0 ? `all ${rows.length} pass.` : `${failing} of ${rows.length} fail.`}
          </caption>
          <thead>
            <tr>
              <th scope="col">Sample</th>
              <th scope="col">Pair</th>
              <th scope="col">Used for</th>
              <th scope="col">Ratio</th>
              <th scope="col">Needs</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.fg}-${r.bg}`}>
                <td>
                  <span
                    className="bb-sample"
                    style={{ color: d.palette[r.fg], background: d.palette[r.bg] }}
                    aria-hidden="true"
                  >
                    {r.kind === "ui" ? <span className="bb-sample-dot" style={{ background: d.palette[r.fg] }} /> : "Aa"}
                  </span>
                </td>
                <td>
                  {r.fg} on {r.bg}
                </td>
                <td>{r.use}</td>
                <td className="bb-num">{r.ratio.toFixed(2)}:1</td>
                <td className="bb-num">
                  {REQUIRED[r.kind]}:1 <span className="bb-kind">{KIND_LABEL[r.kind]}</span>
                </td>
                <td>
                  <span className={r.ok ? "bb-pass" : "bb-fail"}>{r.ok ? "Pass" : "Fail"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
