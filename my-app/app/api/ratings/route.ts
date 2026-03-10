import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashIp } from '@/lib/hash';

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '127.0.0.1';

  const body = await request.json();
  const { report_id, category, fingerprint_id } = body;

  if (!report_id || !category) {
    return NextResponse.json({ error: '必須項目が不足しています。' }, { status: 400 });
  }

  const validCategories = ['誹謗中傷', 'スパム', '荒らし', '不適切', 'その他'];
  if (!validCategories.includes(category)) {
    return NextResponse.json({ error: '無効なカテゴリです。' }, { status: 400 });
  }

  const ip_hash = hashIp(ip);
  const admin = supabaseAdmin();

  const { error } = await admin.from('ratings').insert({
    report_id,
    category,
    ip_hash,
    fingerprint_id: fingerprint_id ?? null,
  });

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'すでに評価済みです。' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
