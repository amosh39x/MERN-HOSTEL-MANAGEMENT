// One square per bed: filled = taken, marigold outline = free.
// The squares appear in one quick wave when the map first shows.
export default function BedMap({ total = 0, occupied = 0, max = 240, size = "md", label }) {
  const scale = total > max ? total / max : 1; // very large hostels: one square stands for several beds
  const n = Math.round(total / scale);
  const filled = Math.round(occupied / scale);
  const free = total - occupied;
  return (
    <div
      className={`bedmap ${size}`}
      role="img"
      aria-label={label || `${free} of ${total} beds free`}
    >
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i < filled ? "taken" : "free"} style={{ animationDelay: `${Math.min(i * 7, 900)}ms` }} />
      ))}
    </div>
  );
}
