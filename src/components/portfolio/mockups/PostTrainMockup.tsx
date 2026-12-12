import { BrowserFrame } from "./BrowserFrame";

const platforms = ["X", "LinkedIn", "Bluesky", "Mastodon"];
const queue = [
  { time: "9:00 AM", label: "Launch thread", status: "Scheduled" },
  { time: "12:30 PM", label: "Product demo clip", status: "Scheduled" },
  { time: "Yesterday", label: "Weekly recap", status: "Posted" },
];

export function PostTrainMockup() {
  return (
    <BrowserFrame domain="posttrain.app" background="#061a1c">
      <div className="h-full flex flex-col items-center justify-center gap-2.5 px-6 text-center">
        <h3 className="text-xl font-bold text-white tracking-tight">Post Train</h3>
        <p className="text-[10px] text-white/50 max-w-[230px] leading-snug">
          One upload. Every platform. Schedule once, publish everywhere.
        </p>
        <div className="flex flex-wrap justify-center gap-1.5 mt-0.5">
          {platforms.map((p) => (
            <span
              key={p}
              className="text-[8px] font-medium text-white/80 rounded-full px-2 py-0.5 border"
              style={{ borderColor: "rgba(45, 212, 191, 0.4)" }}
            >
              {p}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-1.5 mt-2 w-full max-w-[250px]">
          {queue.map((q) => (
            <div
              key={q.label}
              className="flex items-center justify-between border border-white/10 rounded-md px-2 py-1.5 text-left"
            >
              <div>
                <p className="text-[7px] text-white/40 leading-tight">{q.time}</p>
                <p className="text-[8px] text-white/75 leading-tight">{q.label}</p>
              </div>
              <span
                className="text-[7px] font-medium rounded px-1.5 py-0.5"
                style={{
                  background: q.status === "Posted" ? "rgba(255,255,255,0.08)" : "rgba(45, 212, 191, 0.18)",
                  color: q.status === "Posted" ? "rgba(255,255,255,0.55)" : "rgb(94, 234, 212)",
                }}
              >
                {q.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </BrowserFrame>
  );
}
