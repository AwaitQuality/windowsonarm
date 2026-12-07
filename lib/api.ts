import { auth, clerkClient } from "@clerk/nextjs/server";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import getPrisma from "@/lib/db/prisma";
import { lookupClerkUsersByIds } from "@/lib/backend/clerk";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PENDING_STATUS_ID } from "@/lib/schemas/post";

import { cache } from "react";

/**
 * One post with everything its page shows. Wrapped in React's `cache` so
 * generateMetadata and the page share a single lookup per render.
 *
 * Views are no longer recorded here: worker/views.ts counts them in the Worker
 * entry, because signed-out page views are mostly served from the edge cache
 * without rendering, and an API read of a post is not a page view.
 */
export const getAppById = cache(
  async (id: string): Promise<FullPost | null> => {
  const { userId } = await auth();
  const { env } = await getCloudflareContext({ async: true });
  const prisma = getPrisma(env.DB);

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        status: true,
        effective_status: true,
        tags: true,
        upvotes: userId
          ? {
              where: {
                user_id: userId,
              },
              take: 1,
            }
          : false,
        category: true,
      },
    });

    if (!post) {
      return null;
    }

    let fullPost: FullPost = {
      ...post,
      // Read from the denormalised counters, not a live `_count`. The listing
      // orders by these columns, so serving live counts here let a post rank
      // above another while displaying a lower number. It also drops two
      // correlated subqueries from every post page.
      _count: { upvotes: post.upvotes_count, views: post.views_count },
      userUpvoted: (post.upvotes?.length ?? 0) > 0,
      user: null,
    };

    if (post.user_id) {
      // Plain summary, not Clerk's User class: this object crosses the RSC
      // boundary into client components.
      const users = await lookupClerkUsersByIds([post.user_id]);
      fullPost.user = users.get(post.user_id) ?? null;
    }

    return fullPost;
  } catch (error) {
    console.error("Error fetching app by ID:", error);
    return null;
  }
});

export async function getBlogPostById(id: string) {
  const { env } = await getCloudflareContext({ async: true });
  const prisma = getPrisma(env.DB);

  const post = await prisma.blogPost.findUnique({
    where: {
      id: id,
    },
  });

  if (!post) return null;

  // Fetch author information from Clerk
  try {
    const user = await (await clerkClient()).users.getUser(post.author_id);
    return {
      ...post,
      author: {
        username: user.username || `${user.firstName} ${user.lastName}`.trim(),
        imageUrl: user.imageUrl,
      },
    };
  } catch (error) {
    // Return post with anonymous author if user fetch fails
    return {
      ...post,
      author: {
        username: "Anonymous",
        imageUrl: undefined,
      },
    };
  }
}
