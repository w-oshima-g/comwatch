import Link from 'next/link';
import RatingBadge from './RatingBadge';

interface AccountSummary {
  account_id: string;
  account_name: string | null;
  account_url: string;
  platform_name: string;
  report_count: number;
  rating_count: number;
  created_at: string;
}

interface AccountCardProps {
  account: AccountSummary;
}

export default function AccountCard({ account }: AccountCardProps) {
  const displayName = account.account_name ?? account.account_url;

  return (
    <Link href={`/account/${account.account_id}`}>
      <div className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer bg-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 truncate">{displayName}</p>
            <p className="text-xs text-gray-500 truncate">{account.account_url}</p>
          </div>
          <span className="shrink-0 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {account.platform_name}
          </span>
        </div>
        <div className="mt-3 flex gap-4 text-sm text-gray-600">
          <span>
            <span className="font-bold text-gray-900">{account.report_count}</span> 件のコメント
          </span>
          <span>
            <span className="font-bold text-gray-900">{account.rating_count}</span> 件の評価
          </span>
        </div>
      </div>
    </Link>
  );
}
