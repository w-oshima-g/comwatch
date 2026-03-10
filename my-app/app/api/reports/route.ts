import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashIp } from '@/lib/hash';

// レート制限用の簡易ストア（本番ではRedis等を使うこと）
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 1000; // 1分

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'レート制限に達しました。しばらく待ってから再度お試しください。' },
      { status: 429 }
    );
  }

  const body = await request.json();
  const { comment_url, account_id, account_name, account_url, category, fingerprint_id } = body;

  if (!comment_url || !account_url || !category) {
    return NextResponse.json({ error: '必須項目が不足しています。' }, { status: 400 });
  }

  const youtubeUrlPattern = /^https:\/\/(www\.)?youtube\.com\/watch\?.*v=.+/;
  if (!youtubeUrlPattern.test(comment_url)) {
    return NextResponse.json({ error: '有効なYouTubeコメントURLを入力してください。' }, { status: 400 });
  }

  const admin = supabaseAdmin();

  // プラットフォームID取得
  const { data: platform } = await admin
    .from('platforms')
    .select('id')
    .eq('name', 'YouTube')
    .single();

  if (!platform) {
    return NextResponse.json({ error: 'プラットフォームが見つかりません。' }, { status: 500 });
  }

  // YouTubeチャンネルIDをURLから抽出
  const channelMatch = account_url.match(/youtube\.com\/(channel\/|@)([^/?]+)/);
  const extractedAccountId = channelMatch ? channelMatch[2] : account_url;

  // アカウントをupsert
  const { data: account, error: accountError } = await admin
    .from('accounts')
    .upsert(
      {
        platform_id: platform.id,
        account_id: account_id ?? extractedAccountId,
        account_name: account_name ?? null,
        account_url,
      },
      { onConflict: 'platform_id,account_id', ignoreDuplicates: false }
    )
    .select('id')
    .single();

  if (accountError) {
    return NextResponse.json({ error: accountError.message }, { status: 500 });
  }

  // レポートを挿入
  const { data: report, error: reportError } = await admin
    .from('reports')
    .insert({
      account_id: account.id,
      platform_id: platform.id,
      comment_url,
    })
    .select('id')
    .single();

  if (reportError) {
    if (reportError.code === '23505') {
      return NextResponse.json({ error: 'このコメントURLはすでに登録されています。' }, { status: 409 });
    }
    return NextResponse.json({ error: reportError.message }, { status: 500 });
  }

  // 評価を挿入
  const ip_hash = hashIp(ip);
  const { error: ratingError } = await admin.from('ratings').insert({
    report_id: report.id,
    category,
    ip_hash,
    fingerprint_id: fingerprint_id ?? null,
  });

  if (ratingError) {
    return NextResponse.json({ error: ratingError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, report_id: report.id }, { status: 201 });
}
