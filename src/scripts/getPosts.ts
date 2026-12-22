import { getCollection } from 'astro:content';
import { getBenBlueskyPosts } from '../scripts/getBenBlueskyPosts';

export async function getPosts(maxCount?: number) {
    const posts = await getCollection("blog");
    const skeets = await getBenBlueskyPosts(maxCount);
    const allEntries = [...posts, ...skeets];
    allEntries.sort((lhs, rhs) => {
        const lhsDate = "data" in lhs ? lhs.data.date : new Date(lhs.post.record.createdAt as string);
        const rhsDate = "data" in rhs ? rhs.data.date : new Date(rhs.post.record.createdAt as string);
    
        if (lhsDate > rhsDate) { return -1; }
        if (lhsDate < rhsDate) { return 1; }
        return 0;
    });
    
    if (maxCount != null) {
        allEntries.splice(allEntries.length - Math.floor(maxCount) + 1);
    }

    return allEntries;
}

