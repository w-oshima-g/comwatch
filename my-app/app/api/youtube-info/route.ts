import { NextRequest, NextResponse } from 'next/server';

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

export async function GET(req: NextRequest) {
  if (!YOUTUBE_API_KEY) {
    return NextResponse.json({ error: 'YouTube API not configured' }, { status: 503 });
  }

  const { searchParams } = req.nextUrl;
  const commentUrl = searchParams.get('commentUrl');
  const accountUrl = searchParams.get('accountUrl');

  if (commentUrl) {
    return fetchFromCommentUrl(commentUrl);
  } else if (accountUrl) {
    return fetchFromAccountUrl(accountUrl);
  }

  return NextResponse.json({ error: 'Missing parameter' }, { status: 400 });
}

async function fetchFromCommentUrl(commentUrl: string) {
  console.log('[youtube-info] commentUrl:', commentUrl);

  let url: URL;
  try {
    url = new URL(commentUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  const commentId = url.searchParams.get('lc');
  if (!commentId) {
    return NextResponse.json({ error: 'No comment ID (lc=) found in URL' }, { status: 400 });
  }

  const apiUrl = `https://www.googleapis.com/youtube/v3/comments?part=snippet&id=${encodeURIComponent(commentId)}&key=${YOUTUBE_API_KEY}`;
  const res = await fetch(apiUrl);
  const data = await res.json();

  if (!res.ok || !data.items?.length) {
    console.error('[youtube-info] comment not found. status:', res.status, 'body:', JSON.stringify(data));
    return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
  }

  const snippet = data.items[0].snippet;
  console.log('[youtube-info] result - accountUrl:', snippet.authorChannelUrl, 'accountName:', snippet.authorDisplayName);
  return NextResponse.json({
    accountUrl: snippet.authorChannelUrl,
    accountName: snippet.authorDisplayName,
  });
}

async function fetchFromAccountUrl(accountUrl: string) {
  let url: URL;
  try {
    url = new URL(accountUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  const path = url.pathname;
  const handleMatch = path.match(/^\/@(.+)/);
  const channelMatch = path.match(/^\/channel\/([^/]+)/);

  let apiUrl: string;
  if (handleMatch) {
    apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet&forHandle=${encodeURIComponent(handleMatch[1])}&key=${YOUTUBE_API_KEY}`;
  } else if (channelMatch) {
    apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${encodeURIComponent(channelMatch[1])}&key=${YOUTUBE_API_KEY}`;
  } else {
    return NextResponse.json({ error: 'Invalid YouTube account URL' }, { status: 400 });
  }

  const res = await fetch(apiUrl);
  const data = await res.json();

  if (!res.ok || !data.items?.length) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }

  return NextResponse.json({
    accountName: data.items[0].snippet.title,
  });
}
