import type { ChartProps } from '../shared/schema.ts';

export function ChartWidget({ props }: { props: ChartProps }) {
  const width = 320;
  const height = 140;
  const padX = 20;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const values = props.data.map((d) => d.value);
  const maxVal = Math.max(1, ...values);
  const avgVal = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const avgY = padY + innerH - (avgVal / maxVal) * innerH;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{props.chartType === 'line' ? 'Trend' : 'Comparison'}</span>
        {props.showAverage && (
          <span className="font-mono text-amber-300">
            avg: {avgVal.toFixed(1)} {props.unit ?? ''}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full overflow-visible">
        {props.showAverage && (
          <line
            x1={padX}
            y1={avgY}
            x2={width - padX}
            y2={avgY}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            strokeWidth={1.2}
            opacity={0.75}
          />
        )}

        {props.chartType === 'bar' ? (
          props.data.map((point, idx) => {
            const slot = innerW / props.data.length;
            const barW = Math.max(10, slot * 0.58);
            const barH = (Math.max(0, point.value) / maxVal) * innerH;
            const x = padX + idx * slot + (slot - barW) / 2;
            const y = padY + innerH - barH;
            return (
              <g key={`${point.label}-${idx}`}>
                <rect x={x} y={y} width={barW} height={barH} rx={4} fill="#10b981" opacity={0.9} />
                <text
                  x={x + barW / 2}
                  y={Math.max(10, y - 4)}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="9"
                >
                  {point.value}
                </text>
                <text
                  x={x + barW / 2}
                  y={height - 2}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="9"
                >
                  {point.label.slice(0, 6)}
                </text>
              </g>
            );
          })
        ) : (
          <>
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth={2.5}
              strokeLinejoin="round"
              points={props.data
                .map((point, idx) => {
                  const x =
                    padX +
                    (props.data.length === 1
                      ? innerW / 2
                      : (idx / (props.data.length - 1)) * innerW);
                  const y = padY + innerH - (Math.max(0, point.value) / maxVal) * innerH;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {props.data.map((point, idx) => {
              const x =
                padX +
                (props.data.length === 1 ? innerW / 2 : (idx / (props.data.length - 1)) * innerW);
              const y = padY + innerH - (Math.max(0, point.value) / maxVal) * innerH;
              return (
                <g key={`${point.label}-${idx}`}>
                  <circle cx={x} cy={y} r={3.5} fill="#34d399" />
                  <text x={x} y={height - 2} textAnchor="middle" fill="#94a3b8" fontSize="9">
                    {point.label.slice(0, 6)}
                  </text>
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}
