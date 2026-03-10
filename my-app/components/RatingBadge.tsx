interface RatingBadgeProps {
  category: string;
  count?: number;
}

const categoryColors: Record<string, string> = {
  誹謗中傷: 'bg-red-100 text-red-800',
  スパム: 'bg-yellow-100 text-yellow-800',
  荒らし: 'bg-orange-100 text-orange-800',
  不適切: 'bg-purple-100 text-purple-800',
  その他: 'bg-gray-100 text-gray-800',
};

export default function RatingBadge({ category, count }: RatingBadgeProps) {
  const colorClass = categoryColors[category] ?? 'bg-gray-100 text-gray-800';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
      {category}
      {count !== undefined && <span className="font-bold">×{count}</span>}
    </span>
  );
}
