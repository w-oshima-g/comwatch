import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import SearchBar from '@/components/SearchBar';
import AccountCard from '@/components/AccountCard';

interface AccountSummary {
  account_id: string;
  account_name: string | null;
  account_url: string;
  platform_name: string;
  report_count: number;
  rating_count: number;
  created_at: string;
}

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

async function searchAccounts(query?: string): Promise<AccountSummary[]> {
  if (!query) {
    const { data } = await supabase
      .from('account_summary')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    return data ?? [];
  }

  const { data } = await supabase
    .from('account_summary')
    .select('*')
    .or(`account_name.ilike.%${query}%,account_url.ilike.%${query}%`)
    .order('report_count', { ascending: false })
    .limit(20);
  return data ?? [];
}

export default async function HomePage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const accounts = await searchAccounts(q);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-gray-900">
            ComWatch
          </Link>
          <Link
            href="/register"
            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            + コメントを報告
          </Link>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* ヒーローセクション */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">ComWatch</h1>
          <p className="text-gray-600 mb-6">
            SNS上の悪質コメントアカウントを記録・参照できるデータベース
          </p>
          <div className="flex justify-center">
            <SearchBar defaultValue={q ?? ''} />
          </div>
        </div>

        {/* 検索結果・一覧 */}
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            {q ? `「${q}」の検索結果（${accounts.length}件）` : '最近登録されたアカウント'}
          </h2>

          {accounts.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {q ? '該当するアカウントが見つかりませんでした。' : 'まだ登録されたアカウントはありません。'}
            </div>
          ) : (
            <div className="grid gap-3">
              {accounts.map((account) => (
                <AccountCard key={account.account_id} account={account} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* フッター */}
      <footer className="mt-16 border-t border-gray-200 py-8 text-center text-sm text-gray-500">
        <p>ComWatch - SNSブラックリストデータベース</p>
        <p className="mt-1">掲載内容の正確性・完全性について当サービスは責任を負いません。判断は閲覧者に委ねます。</p>
      </footer>
    </div>
  );
}
