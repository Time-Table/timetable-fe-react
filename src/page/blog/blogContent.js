/**
 * 글 본문(content)을 블록으로 나눈다. 순수 함수라 DOM 없이 시험한다.
 * 빈 줄로 나뉜 덩어리마다 첫머리로 종류를 정한다. 글에 쓰는 것만 받는다(마크다운 전체가 아니다).
 *
 *   ## 소제목 · ### 작은 소제목
 *   - 목록 · 1. 순서
 *   | 표 | 머리 |            둘째 줄은 |---|---:|, 셋째 줄부터 값
 *   > 복사해서 보내는 문구     여러 줄이면 줄마다 >
 *   ![설명](/blog-files/이름-가로x세로.webp "그림 아래 글")
 *   [[부품 이름]]             글 속에서 눌러 보는 화면(ArticleBody WIDGETS)
 *
 * 소제목을 <p>가 아니라 <h2>·<h3>로 그려야 검색·AI 요약이 글의 구조를 읽는다(하네스 specs/seo-strategy.md §9).
 */
const IMAGE = /^!\[(.+)\]\((\S+-(\d+)x(\d+)\.\w+)(?: "(.+)")?\)$/;

const cellsOf = (line) => line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

const parseBlock = (block) => {
  const lines = block.split("\n");
  const every = (mark) => lines.every((line) => mark.test(line));
  const without = (mark) => lines.map((line) => line.replace(mark, ""));

  const heading = block.match(/^(##|###) (.+)$/);
  if (heading) return { type: "heading", level: heading[1].length, text: heading[2] };
  const widget = block.match(/^\[\[(.+)\]\]$/);
  if (widget) return { type: "widget", name: widget[1] };
  const image = block.match(IMAGE);
  if (image) {
    return { type: "image", alt: image[1], src: image[2], width: Number(image[3]), height: Number(image[4]), caption: image[5] };
  }
  if (lines.length > 2 && every(/^\|.*\|$/)) {
    const [head, align, ...rows] = lines.map(cellsOf);
    return { type: "table", head, rows, right: align.map((mark) => mark.endsWith(":")) };
  }
  if (every(/^> /)) return { type: "message", text: without(/^> /).join("\n") };
  if (every(/^- /)) return { type: "list", ordered: false, items: without(/^- /) };
  if (every(/^\d+\. /)) return { type: "list", ordered: true, items: without(/^\d+\. /) };
  return { type: "paragraph", text: block };
};

export const parseContent = (content) =>
  (content || "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(parseBlock);

/**
 * keep-all만으로는 "31%|였습니다", "9시|~18시"처럼 %, ), ~ 옆에서 줄이 갈린다.
 * 붙어 있어야 할 자리에 보이지 않는 이음표(U+2060)를 넣는다. 화면에 그릴 때만 쓴다.
 */
export const glue = (text) => text.replace(/([%)])(?=[가-힣])/g, "$1\u2060").replace(/~/g, "\u2060~\u2060");

/** 글 안의 **굵게**, `칸 이름·수식`, [글자](주소)를 나눈다. */
const INLINE = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\((.+?)\)/g;

export const parseInline = (text) => {
  const parts = [];
  let last = 0;
  for (const found of text.matchAll(INLINE)) {
    if (found.index > last) parts.push({ type: "text", text: text.slice(last, found.index) });
    if (found[1]) parts.push({ type: "strong", text: found[1] });
    else if (found[2]) parts.push({ type: "code", text: found[2] });
    else parts.push({ type: "link", text: found[3], to: found[4] });
    last = found.index + found[0].length;
  }
  if (last < text.length) parts.push({ type: "text", text: text.slice(last) });
  return parts;
};

const readable = (block) => (block.type === "heading" ? "" : block.text || (block.items || block.rows || []).flat().join(" "));

/** 잘못 누를 것이 없는 덩어리: 링크, 단추, 그림, 눌러 보는 화면이 들어 있지 않다. */
const isQuiet = (block) =>
  ["paragraph", "list", "table"].includes(block?.type) && parseInline(readable(block)).every((part) => part.type !== "link");

/**
 * 가운데 광고를 넣을 소제목의 순서를 고른다. 없으면 -1.
 * 소제목 앞이라 읽던 문단이 끊기지 않는다. 앞뒤가 조용한 소제목 가운데 글의 절반에 가장 가까운 곳이다.
 * 링크나 단추 옆에 광고를 두면 잘못 누르기 쉬워 애드센스 정책에 걸린다.
 */
export const adBreak = (blocks) => {
  const half = blocks.reduce((sum, block) => sum + readable(block).length, 0) / 2;
  let read = 0;
  let best = { at: -1, gap: Infinity };
  blocks.forEach((block, i) => {
    const gap = Math.abs(read - half);
    if (block.type === "heading" && gap < best.gap && isQuiet(blocks[i - 1]) && isQuiet(blocks[i + 1])) best = { at: i, gap };
    read += readable(block).length;
  });
  return best.at;
};
