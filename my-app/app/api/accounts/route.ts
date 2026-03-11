import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim();

  if (!q) {
    // 最近登録されたアカウント一覧
    const { data, error } = await supabase
      .from('account_summary')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
  }

  // 部分一致検索
  const { data, error } = await supabase
    .from('account_summary')
    .select('*')
    .or(`account_name.ilike.%${q}%,account_url.ilike.%${q}%`)
    .order('report_count', { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
