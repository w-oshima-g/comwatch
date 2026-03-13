import { notFound } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import RatingBadge from '@/components/RatingBadge';

interface Report {
  id: string;
  comment_url: string;
  created_at: string;
  ratings: Array<{ category: string }>;
}

interface GroupedReport {
  comment_url: string;
  count: number;
  latest_created_at: string;
  ratings: Array<{ category: string }>;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getAccount(id: string) {
  const { data } = await supabase
    .from('account_summary')
    .select('*')
    .eq('account_id', id)
    .single();
  return data;
}

async function getReports(accountId: string): Promise<Report[]> {
  const { data } = await supabase
    .from('reports')
    .select(`
      id,
      comment_url,
      created_at,
      ratings ( category )
    `)
    .eq('account_id', accountId)
    .order('created_at', { ascending: false });
  return (data as Report[]) ?? [];
}

function countByCategory(ratings: Array<{ category: string }>) {
  const counts: Record<string, number> = {};
  for (const r of ratings) {
    counts[r.category] = (counts[r.category] ?? 0) + 1;
  }
  return counts;
}

function groupReports(reports: Report[]): GroupedReport[] {
  const map = new Map<string, GroupedReport>();
  for (const r of reports) {
    const existing = map.get(r.comment_url);
    if (existing) {
      existing.count++;
      existing.ratings.push(...r.ratings);
      if (r.created_at > existing.latest_created_at) {
        existing.latest_created_at = r.created_at;
      }
    } else {
      map.set(r.comment_url, {
        comment_url: r.comment_url,
        count: 1,
        latest_created_at: r.created_at,
        ratings: [...r.ratings],
      });
    }
  }
  return Array.from(map.values());
}

export default async function AccountPage({ params }: PageProps) {
  const { id } = await params;
  const account = await getAccount(id);
  if (!account) notFound();

  const reports = await getReports(id);
  const groupedReports = groupReports(reports);

  // 全評価のカテゴリ集計
  const allRatings = reports.flatMap((r) => r.ratings);
  const categoryCounts = countByCategory(allRatings);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-gray-500 hover:text-gray-700 text-sm">
            ← トップへ戻る
          </Link>
          <span className="text-xl font-bold text-gray-900">ComWatch</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* アカウント情報 */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {account.account_name ?? 'アカウント名不明'}
              </h1>
              <a
                href={account.account_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline text-sm break-all"
              >
                {account.account_url}
              </a>
            </div>
            <span className="shrink-0 text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
              {account.platform_name}
            </span>
          </div>

          {/* サマリ */}
          <div className="flex gap-6 text-sm">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{account.report_count}</p>
              <p className="text-gray-500">報告数</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{account.rating_count}</p>
              <p className="text-gray-500">評価数</p>
            </div>
          </div>

          {/* カテゴリ内訳 */}
          {Object.keys(categoryCounts).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(categoryCounts).map(([cat, count]) => (
                <RatingBadge key={cat} category={cat} count={count} />
              ))}
            </div>
          )}
        </div>

        {/* コメント一覧 */}
        <h2 className="text-lg font-semibold text-gray-700 mb-3">報告されたコメント</h2>

        {groupedReports.length === 0 ? (
          <p className="text-gray-500 text-center py-8">コメントはまだありません。</p>
        ) : (
          <div className="space-y-3">
            {groupedReports.map((report) => {
              const cats = countByCategory(report.ratings);
              return (
                <div key={report.comment_url} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={report.comment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm break-all"
                    >
                      {report.comment_url}
                    </a>
                    {report.count > 1 && (
                      <span className="shrink-0 text-xs font-semibold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                        {report.count}件の報告
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {Object.entries(cats).map(([cat, count]) => (
                      <RatingBadge key={cat} category={cat} count={count} />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(report.latest_created_at).toLocaleDateString('ja-JP')}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
