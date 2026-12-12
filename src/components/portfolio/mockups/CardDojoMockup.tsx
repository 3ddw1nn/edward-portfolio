import { BrowserFrame } from "./BrowserFrame";

const history = [
  { label: "Last sold", value: "$412" },
  { label: "30-day avg", value: "$398" },
  { label: "Owners", value: "3" },
];

export function CardDojoMockup() {
  return (
    <BrowserFrame domain="carddojo.app" background="#0a0b0f">
      <div className="h-full flex flex-col items-center justify-center gap-2.5 px-6 text-center">
        <h3 className="text-xl font-bold text-white tracking-tight">CardDojo</h3>
        <p className="text-[10px] text-white/50 max-w-[230px] leading-snug">
          Scan a card or graded slab. See its price, sale history, and chain of custody.
        </p>
        <div className="flex items-center gap-3 mt-1 w-full max-w-[250px] border border-white/10 rounded-md p-2 text-left">
          <div className="w-10 h-14 rounded-sm border border-white/15 bg-white/[0.04] flex items-center justify-center shrink-0">
            <span className="text-[6px] font-bold text-white/50">PSA 10</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[8px] text-white/80 leading-tight">Verified slab</p>
            <p className="text-[7px] text-white/40 leading-tight">Cert scanned · not reported stolen</p>
            <div className="grid grid-cols-3 gap-1 mt-1.5">
              {history.map((h) => (
                <div key={h.label}>
                  <p className="text-[6px] text-white/40 leading-tight">{h.label}</p>
                  <p className="text-[9px] font-semibold leading-tight" style={{ color: "rgb(96, 165, 250)" }}>
                    {h.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <button
          className="text-[9px] font-medium text-white rounded-md px-3 py-1.5 mt-1"
          style={{ background: "rgb(37, 99, 235)" }}
        >
          Scan a card
        </button>
      </div>
    </BrowserFrame>
  );
}
