import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  // If the imageUrl is a YouTube thumbnail, try to get the best available quality
  const ytMatch = imageUrl.match(/^https?:\/\/i\.ytimg\.com\/vi\/([^\/]+)\/(?:sddefault|hqdefault|mqdefault|maxresdefault|default)\.jpg/);
  if (ytMatch) {
    const videoId = ytMatch[1];
    const thumbQuality = [
      "hq720.jpg", // Best quality
      "maxresdefault.jpg",
      "hqdefault.jpg",
      "sddefault.jpg",
      "mqdefault.jpg",
      "default.jpg" // Worst quality
    ];
    let foundThumbUrl = "https://i.imgur.com/4LwPLai.png";
    for (const quality of thumbQuality) {
      const link = `https://i.ytimg.com/vi/${videoId}/${quality}`;
      try {
        const res = await fetch(link, {
          method: 'HEAD',
          headers: {
            'User-Agent': 'Mozilla/5.0',
            'Accept': 'image/*, */*',
          }
        });
        if (res.ok) {
          foundThumbUrl = link;
          break;
        }
      } catch {}
    }
    // Now fetch the found thumbnail
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      const res = await fetch(foundThumbUrl, {
        cache: 'no-store',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'image/*, */*',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': 'https://music.youtube.com/',
        }
      });
      if (!res.ok) {
        throw new Error('Failed to fetch thumbnail');
      }
      const contentType = res.headers.get('content-type') || 'image/jpeg';
      return new NextResponse(res.body, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    } catch (error) {
      console.error('Image proxy error:', error);
      return NextResponse.json({ error: 'Image proxy error', details: String(error) }, { status: 500 });
    }
  }

  // Otherwise, fetch the image as before
  try {
    await new Promise(resolve => setTimeout(resolve, 100));
    const res = await fetch(imageUrl, { 
      cache: 'no-store',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'image/*, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://music.youtube.com/',
      }
    });
    if (!res.ok) {
      console.error(`Failed to fetch image: ${res.status} ${res.statusText}`);
      if (res.status === 429) {
        const fallbackUrl = 'https://via.placeholder.com/300x300/1a1a1a/ffffff?text=Music';
        const fallbackRes = await fetch(fallbackUrl);
        if (fallbackRes.ok) {
          return new NextResponse(fallbackRes.body, {
            status: 200,
            headers: {
              'Content-Type': 'image/png',
              'Cache-Control': 'public, max-age=3600',
              'Access-Control-Allow-Origin': '*',
            },
          });
        }
      }
      return NextResponse.json({ error: 'Failed to fetch image', status: res.status, statusText: res.statusText }, { status: 502 });
    }
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    return new NextResponse(res.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Image proxy error:', error);
    return NextResponse.json({ error: 'Image proxy error', details: String(error) }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
