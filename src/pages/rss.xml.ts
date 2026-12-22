import rss from "@astrojs/rss";
import { getPosts, postURL } from "@/lib/content";
import { site } from "@/config";
export async function GET(context: { site: URL | undefined }) {
  const posts = await getPosts();
  return rss({
    title: site.title,
    description: site.description,
    site: context.site!,
    customData: "<language>zh-cn</language>",
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDatetime,
      link: postURL(post.id),
    })),
  });
}
