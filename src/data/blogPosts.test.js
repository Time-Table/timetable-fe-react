import fs from "fs";
import path from "path";
import { blogPosts } from "./blogPosts";
import { adBreak, parseContent, parseInline } from "../page/blog/blogContent";
import { WIDGETS } from "../page/blog/ArticleBody";

/**
 * 글 자료 검사. 글은 손으로 쓰므로 없는 그림, 끊긴 링크, 잘못 쓴 표가 화면에 나가기 전에 여기서 걸린다.
 */
const publicFile = (address) => path.join(__dirname, "..", "..", "public", address);

/** webp(VP8) 파일에 적힌 실제 가로·세로. */
const sizeOf = (address) => {
  const file = fs.readFileSync(publicFile(address));
  expect(file.toString("latin1", 12, 16)).toBe("VP8 ");
  return [file.readUInt16LE(26), file.readUInt16LE(28)];
};

const slugs = blogPosts.map((post) => post.slug);
const textsOf = (block) => {
  if (block.type === "list") return block.items;
  if (block.type === "table") return block.rows.flat();
  return block.type === "paragraph" ? [block.text] : [];
};

test("번호와 주소가 겹치지 않는다", () => {
  expect(new Set(slugs).size).toBe(blogPosts.length);
  expect(new Set(blogPosts.map((post) => post.id)).size).toBe(blogPosts.length);
});

test("사이트맵에 지금 있는 글만 모두 있고 고친 날이 같다", () => {
  const xml = fs.readFileSync(publicFile("sitemap.xml"), "utf8");
  const listed = [...xml.matchAll(/<loc>https:\/\/timetable2\.com\/blog\/(.+?)<\/loc>\s*<lastmod>(.+?)<\/lastmod>/g)];
  expect(listed.map(([, slug, day]) => [slug, day])).toEqual(blogPosts.map((post) => [post.slug, post.updated]));
});

describe.each(blogPosts.map((post) => [post.slug, post]))("%s", (_, post) => {
  const blocks = parseContent(post.content);
  const links = blocks.flatMap(textsOf).flatMap(parseInline).filter((part) => part.type === "link");

  test("날짜가 맞고 관련 글 셋이 있다", () => {
    expect(post.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(post.date <= post.updated).toBe(true);
    expect(new Set(post.related).size).toBe(3);
    expect(slugs.filter((slug) => slug !== post.slug)).toEqual(expect.arrayContaining(post.related));
    expect(post.faq.length).toBeGreaterThan(0);
  });

  test("그림 파일이 있고 크기가 이름과 같다", () => {
    expect(sizeOf(post.images[0].url)).toEqual([1200, 630]);
    expect(post.images[0].alt).not.toBe("");
    blocks
      .filter((block) => block.type === "image")
      .forEach(({ src, width, height }) => expect([src, ...sizeOf(src)]).toEqual([src, width, height]));
  });

  test("그림마다 설명 글이 있고 소제목 바로 뒤에 오지 않는다", () => {
    blocks.filter((block) => block.type === "image").forEach(({ alt, caption }) => expect(alt && caption).toBeTruthy());
    blocks.forEach((block, i) => expect([block.type, blocks[i - 1]?.type]).not.toEqual(["image", "heading"]));
  });

  test("사이트 안 링크는 있는 글이나 파일로 간다", () => {
    links
      .filter((link) => link.to.startsWith("/"))
      .forEach(({ to }) => expect(slugs.includes(to.replace("/blog/", "")) || fs.existsSync(publicFile(to))).toBe(true));
    links
      .filter((link) => !link.to.startsWith("/"))
      .forEach(({ to }) => expect(to).toMatch(/^https:\/\//));
  });

  test("표는 세 칸까지고 줄마다 칸 수가 같고 첫 칸이 겹치지 않는다", () => {
    blocks
      .filter((block) => block.type === "table")
      .forEach(({ head, rows, right }) => {
        expect(head.length).toBeLessThanOrEqual(3);
        [right, ...rows].forEach((row) => expect(row).toHaveLength(head.length));
        expect(new Set(rows.map(([name]) => name)).size).toBe(rows.length);
      });
  });

  test("글 한가운데쯤에 광고를 넣을 소제목이 있다", () => {
    const size = (part) => part.flatMap(textsOf).join("").length;
    const share = size(blocks.slice(0, adBreak(blocks))) / size(blocks);
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.7);
  });

  test("알아듣지 못한 표시가 글자로 남지 않는다", () => {
    blocks
      .filter((block) => block.type === "widget")
      .forEach(({ name }) => expect(Object.keys(WIDGETS)).toContain(name));
    blocks
      .flatMap(textsOf)
      .flatMap(parseInline)
      .filter((part) => part.type === "text")
      .forEach(({ text }) => expect(text).not.toMatch(/^#|^\||^>|\*\*|\]\(|\[\[|`|\n/));
  });
});
