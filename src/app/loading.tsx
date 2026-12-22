export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded-xl bg-teal-900/10" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-28 rounded-2xl p-5" />
        ))}
      </div>
      <div className="glass-card h-72 rounded-2xl p-6" />
    </div>
  );
}
