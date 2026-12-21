import { AtpAgent } from '@atproto/api';

interface BlueskyRecord {
    text?: string;
    embed?: {
        external?: {
            uri: string;
        }
    }
}

const agent = new AtpAgent({ service: 'https://public.api.bsky.app' });

export async function getBenBlueskyPosts(maxCount?: number) {
  const { data } = await agent.getAuthorFeed({
    actor: 'benhollar.bsky.social',
    limit: maxCount,
    filter: "posts_no_replies",
  });

  return data.feed
    // Remove replies and reposts
    .filter((x) => !x.reason)
    // Remove posts where linked back to this website
    .filter((x) => !((x.post?.record as BlueskyRecord | null)?.text?.includes("benhollar.com")))
    .filter((x) => !((x.post?.record as BlueskyRecord | null)?.embed?.external?.uri.includes("benhollar.com")));
}
