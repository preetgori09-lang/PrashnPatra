import React, { useMemo, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';

interface SeatingPlanModalProps {
  open: boolean;
  onClose: () => void;
  defaultSchoolName: string;
}

export const SeatingPlanModal: React.FC<SeatingPlanModalProps> = ({
  open,
  onClose,
  defaultSchoolName,
}) => {
  const doorChartRef = useRef<HTMLDivElement | null>(null);
  const slipsRef = useRef<HTMLDivElement | null>(null);

  const [roomName, setRoomName] = useState('Room No. 204');
  const [classA, setClassA] = useState('Class 10-A');
  const [rollStart, setRollStart] = useState(1);
  const [rollEnd, setRollEnd] = useState(30);
  const [alternateClassEnabled, setAlternateClassEnabled] = useState(false);
  const [classB, setClassB] = useState('Class 9-B');
  const [rollBStart, setRollBStart] = useState(1);
  const [rows, setRows] = useState(6);
  const [cols, setCols] = useState(5);
  const [viewMode, setViewMode] = useState<'chart' | 'slips'>('chart');

  const seats = useMemo(() => {
    const totalSeats = Math.max(1, Math.min(80, rows * cols));
    const list: Array<{ benchNo: number; label: string; classTag: string; roll: number | null }> = [];
    let a = rollStart;
    let b = rollBStart;

    for (let i = 0; i < totalSeats; i += 1) {
      const useB = alternateClassEnabled && i % 2 === 1;
      if (useB) {
        list.push({ benchNo: i + 1, label: `${classB} #${b}`, classTag: classB, roll: b });
        b += 1;
      } else if (a <= rollEnd) {
        list.push({ benchNo: i + 1, label: `${classA} #${a}`, classTag: classA, roll: a });
        a += 1;
      } else {
        list.push({ benchNo: i + 1, label: 'Empty', classTag: '', roll: null });
      }
    }
    return list;
  }, [rows, cols, rollStart, rollEnd, alternateClassEnabled, classA, classB, rollBStart]);

  if (!open) return null;

  const printNode = (node: HTMLDivElement | null, title: string) => {
    if (!node) return;
    const html = node.outerHTML;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!doctype html><html><head><title>${title}</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 10mm; color: #000; background: #fff; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1.5px solid #000; padding: 10px 6px; text-align: center; font-size: 12px; }
        .slip-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .slip { border: 1.5px dashed #000; padding: 10px; text-align: center; page-break-inside: avoid; }
        @media print { body { margin: 8mm; } }
      </style></head><body>${html}</body></html>`);
      doc.close();
      iframe.contentWindow?.focus();
      setTimeout(() => {
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 800);
      }, 200);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Exam Hall Seating Plan and Desk Slips Maker"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-3 bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              🪑 Exam Hall Seating Plan &amp; Desk Roll-No. Slips
            </h2>
            <p className="text-[11.5px] text-slate-300">
              Generate an A4 classroom door chart plus cut-and-stick desk slips
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close seating plan modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4 flex-1">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Room Name</span>
              <input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Class A Label</span>
              <input
                value={classA}
                onChange={(e) => setClassA(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Roll Start</span>
              <input
                type="number"
                min={1}
                value={rollStart}
                onChange={(e) => setRollStart(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Roll End</span>
              <input
                type="number"
                min={rollStart}
                value={rollEnd}
                onChange={(e) => setRollEnd(Math.max(rollStart, Number(e.target.value) || rollStart))}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Rows</span>
              <input
                type="number"
                min={1}
                max={12}
                value={rows}
                onChange={(e) => setRows(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300 font-semibold text-[11px]">Columns</span>
              <input
                type="number"
                min={1}
                max={8}
                value={cols}
                onChange={(e) => setCols(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
                className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 font-mono"
              />
            </label>
            <label className="col-span-2 flex items-center gap-2 pt-4 cursor-pointer text-zinc-200">
              <input
                type="checkbox"
                checked={alternateClassEnabled}
                onChange={(e) => setAlternateClassEnabled(e.target.checked)}
                className="rounded border-white/20"
              />
              <span>Alternate with a second class (anti-copying)</span>
            </label>
          </div>

          {alternateClassEnabled && (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold text-[11px]">Class B Label</span>
                <input
                  value={classB}
                  onChange={(e) => setClassB(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300 font-semibold text-[11px]">Class B Roll Start</span>
                <input
                  type="number"
                  min={1}
                  value={rollBStart}
                  onChange={(e) => setRollBStart(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-1.5 bg-[#0e1f3d] border border-[#8fd5f1]/16 rounded-lg text-zinc-100 font-mono"
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-white/[0.05] border border-[#8fd5f1]/16 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('chart')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  viewMode === 'chart' ? 'accent-btn-primary' : 'text-slate-200'
                }`}
              >
                Door Seating Chart
              </button>
              <button
                type="button"
                onClick={() => setViewMode('slips')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  viewMode === 'slips' ? 'accent-btn-primary' : 'text-slate-200'
                }`}
              >
                Printable Desk Slips
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                viewMode === 'chart'
                  ? printNode(doorChartRef.current, `${roomName} Seating Chart`)
                  : printNode(slipsRef.current, `${roomName} Desk Slips`)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {viewMode === 'chart' ? 'Print Door Chart' : 'Print Desk Slips'}
            </button>
          </div>

          {viewMode === 'chart' ? (
            <div ref={doorChartRef} className="bg-white text-black p-5 border-2 border-black rounded-lg">
              <div className="text-center border-b-2 border-black pb-2 mb-3">
                <div className="text-base font-extrabold uppercase">{defaultSchoolName}</div>
                <div className="text-sm font-bold">
                  EXAM HALL SEATING PLAN — {roomName}
                </div>
                <div className="text-[11px] mt-0.5">
                  Blackboard / Teacher&apos;s Desk ▲ (Front of Room)
                </div>
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  {Array.from({ length: rows }, (_, rIdx) => (
                    <tr key={rIdx}>
                      {Array.from({ length: cols }, (_, cIdx) => {
                        const seat = seats[rIdx * cols + cIdx];
                        return (
                          <td
                            key={cIdx}
                            className={`border border-black p-2.5 text-center text-xs ${
                              alternateClassEnabled && (rIdx * cols + cIdx) % 2 === 1
                                ? 'bg-slate-100'
                                : 'bg-white'
                            }`}
                          >
                            <div className="text-[9.5px] text-slate-500">Desk {seat.benchNo}</div>
                            <div className="font-extrabold text-sm mt-0.5">{seat.label}</div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div ref={slipsRef} className="bg-white text-black p-4 rounded-lg border border-slate-300">
              <div className="slip-grid grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {seats
                  .filter((s) => s.roll !== null)
                  .map((s) => (
                    <div
                      key={s.benchNo}
                      className="slip border-2 border-dashed border-black p-3 text-center rounded"
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-600">
                        {roomName} · Desk {s.benchNo}
                      </div>
                      <div className="text-xs font-bold mt-0.5">{s.classTag}</div>
                      <div className="text-xl font-black mt-0.5">Roll {s.roll}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
