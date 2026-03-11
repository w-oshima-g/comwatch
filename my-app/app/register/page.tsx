'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const CATEGORIES = ['誹謗中傷', 'スパム', '荒らし', '不適切', 'その他'] as const;
type Category = typeof CATEGORIES[number];

export default function RegisterPage() {
  const router = useRouter();
  const [commentUrl, setCommentUrl] = useState('');
  const [accountUrl, setAccountUrl] = useState('');
  const [accountName, setAccountName] = useState('');
  const [category, setCategory] = useState<Category>('誹謗中傷');
  const [fingerprintId, setFingerprintId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingInfo, setIsFetchingInfo] = useState(false);
  const [fetchInfoStatus, setFetchInfoStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // FingerprintJS初期化
  useEffect(() => {
    import('@fingerprintjs/fingerprintjs').then((FingerprintJS) => {
      FingerprintJS.load().then((fp) => fp.get()).then((result) => {
        setFingerprintId(result.visitorId);
      });
    });
  }, []);

  // コメントURLからアカウントURLと名前を自動取得
  async function handleCommentUrlBlur() {
    const url = commentUrl.trim();
    if (!url || !url.includes('lc=')) return;

    setIsFetchingInfo(true);
    setFetchInfoStatus('loading');
    try {
      const res = await fetch(`/api/youtube-info?commentUrl=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) {
        console.error('[youtube-info] error:', data);
        setFetchInfoStatus('error');
        return;
      }
      if (data.accountUrl && !accountUrl) setAccountUrl(data.accountUrl);
      if (data.accountName && !accountName) setAccountName(data.accountName);
      setFetchInfoStatus('ok');
    } catch (e) {
      console.error('[youtube-info] fetch failed:', e);
      setFetchInfoStatus('error');
    } finally {
      setIsFetchingInfo(false);
    }
  }

  // アカウントURLからアカウント名を自動取得
  async function handleAccountUrlBlur() {
    const url = accountUrl.trim();
    if (!url || accountName) return; // すでに名前が入力済みならスキップ

    const isYouTubeChannelUrl = /youtube\.com\/(@|channel\/)/.test(url);
    if (!isYouTubeChannelUrl) return;

    setIsFetchingInfo(true);
    setFetchInfoStatus('loading');
    try {
      const res = await fetch(`/api/youtube-info?accountUrl=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) {
        console.error('[youtube-info] error:', data);
        setFetchInfoStatus('error');
        return;
      }
      if (data.accountName) setAccountName(data.accountName);
      setFetchInfoStatus('ok');
    } catch (e) {
      console.error('[youtube-info] fetch failed:', e);
      setFetchInfoStatus('error');
    } finally {
      setIsFetchingInfo(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comment_url: commentUrl.trim(),
          account_url: accountUrl.trim(),
          account_name: accountName.trim() || undefined,
          category,
          fingerprint_id: fingerprintId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'エラーが発生しました。');
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push('/'), 2000);
    } catch {
      setError('ネットワークエラーが発生しました。');
    } finally {
      setIsSubmitting(false);
    }
  }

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

      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">コメントを報告する</h1>
        <p className="text-gray-600 text-sm mb-6">
          悪質なコメントのURLとアカウント情報を登録します。
          コメント本文は保存されず、URLのみ記録されます。
        </p>

        {success ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
            <p className="text-green-800 font-semibold">登録が完了しました！</p>
            <p className="text-green-600 text-sm mt-1">トップページへ移動します...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                {error}
              </div>
            )}

            {/* コメントURL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                コメントURL <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                value={commentUrl}
                onChange={(e) => setCommentUrl(e.target.value)}
                onBlur={handleCommentUrlBlur}
                placeholder="https://www.youtube.com/watch?v=...&lc=..."
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                YouTubeのコメントを右クリック → 「リンクをコピー」で取得できます。入力後にアカウント情報を自動取得します。
              </p>
            </div>

            {/* アカウントURL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                アカウントURL <span className="text-red-500">*</span>
                {fetchInfoStatus === 'loading' && (
                  <span className="ml-2 text-xs text-blue-500 font-normal">取得中...</span>
                )}
                {fetchInfoStatus === 'ok' && (
                  <span className="ml-2 text-xs text-green-600 font-normal">自動取得しました</span>
                )}
                {fetchInfoStatus === 'error' && (
                  <span className="ml-2 text-xs text-orange-500 font-normal">自動取得に失敗しました（手動で入力してください）</span>
                )}
              </label>
              <input
                type="url"
                value={accountUrl}
                onChange={(e) => setAccountUrl(e.target.value)}
                onBlur={handleAccountUrlBlur}
                placeholder="https://www.youtube.com/@username"
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* アカウント名（任意） */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                アカウント名（任意）
              </label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="表示名"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* カテゴリ */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                カテゴリ <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      category === cat
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isFetchingInfo}
              className="w-full bg-red-600 text-white py-2.5 rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? '送信中...' : '報告する'}
            </button>

            <p className="text-xs text-gray-400 text-center">
              虚偽の報告は行わないでください。判断は閲覧者に委ねます。
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
