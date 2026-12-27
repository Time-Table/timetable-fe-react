import fs from "fs";
import path from "path";
import { blogPosts } from "./blogPosts";
import { BLOG_REDIRECTS } from "./blogRedirects";

/** public/_redirects에 적힌 /blog/… 줄. [옛 주소, 새 주소, 방식] */
const served = fs
  .readFileSync(path.join(__dirname, "..", "..", "public", "_redirects"), "utf8")
  .split("\n")
  .map((line) => line.trim().split(/\s+/))
  .filter(([from]) => from.startsWith("/blog/"));

const live = blogPosts.map((post) => post.slug);
const pages = ["/blog", ...live.map((slug) => `/blog/${slug}`)];

test("서버가 보내는 곳과 화면이 보내는 곳이 같다", () => {
  expect(new Map(served.map(([from, to]) => [from.replace("/blog/", ""), to]))).toEqual(BLOG_REDIRECTS);
  expect(served).toHaveLength(BLOG_REDIRECTS.size);
  served.forEach(([, , how]) => expect(how).toBe("301!"));
});

test("한 번에 지금 있는 글이나 목록으로 간다", () => {
  BLOG_REDIRECTS.forEach((to, old) => {
    expect(live).not.toContain(old);
    expect(pages).toContain(to);
  });
});

test("예전 숫자 주소 1~22가 모두 있다", () => {
  for (let id = 1; id <= 22; id += 1) expect(BLOG_REDIRECTS.has(String(id))).toBe(true);
  blogPosts.forEach((post) => expect(BLOG_REDIRECTS.get(String(post.id))).toBe(`/blog/${post.slug}`));
});
