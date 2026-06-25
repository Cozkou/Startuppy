// MKBHD channel ID
const CHANNEL_ID = 'UCBJycsmduvYEL83R_U4JriQ'

export interface ChannelStats {
  name: string
  handle: string
  subscribers: number
  views: number
  videos: number
  thumbnail: string | null
}

export async function GET() {
  const key = process.env.YOUTUBE_API_KEY
  if (!key) {
    return Response.json({ error: 'YOUTUBE_API_KEY not set' }, { status: 503 })
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&id=${CHANNEL_ID}&key=${key}`,
      { next: { revalidate: 300 } } // cache 5 minutes
    )

    if (!res.ok) {
      const err = await res.json()
      return Response.json({ error: err?.error?.message ?? 'YouTube API error' }, { status: res.status })
    }

    const data = await res.json() as {
      items?: Array<{
        snippet: { title: string; customUrl: string; thumbnails: { default?: { url: string } } }
        statistics: { subscriberCount: string; viewCount: string; videoCount: string }
      }>
    }

    const channel = data.items?.[0]
    if (!channel) return Response.json({ error: 'Channel not found' }, { status: 404 })

    const stats: ChannelStats = {
      name:        channel.snippet.title,
      handle:      channel.snippet.customUrl ?? '@mkbhd',
      subscribers: parseInt(channel.statistics.subscriberCount, 10),
      views:       parseInt(channel.statistics.viewCount, 10),
      videos:      parseInt(channel.statistics.videoCount, 10),
      thumbnail:   channel.snippet.thumbnails?.default?.url ?? null,
    }

    return Response.json(stats)
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Unknown error' }, { status: 500 })
  }
}
