export function SkeletonCards({ n = 12 }) {
  return Array.from({ length: n }, (_, i) => <div key={i} className="skeleton skeleton-card" />);
}
