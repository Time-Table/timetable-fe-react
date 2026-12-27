import { adBreak, glue, parseContent, parseInline } from "./blogContent";

describe("본문 파서", () => {
  test("빈 줄로 나뉜 덩어리마다 첫머리로 종류를 정한다", () => {
    const content = `첫 문단

## 소제목

### 작은 소제목

- 하나
- 둘

1. 먼저
2. 다음

> 첫 줄
> 둘째 줄

![설명](/blog-files/a-780x548.webp "그림 아래 글")

[[공강 예시]]`;
    expect(parseContent(content)).toEqual([
      { type: "paragraph", text: "첫 문단" },
      { type: "heading", level: 2, text: "소제목" },
      { type: "heading", level: 3, text: "작은 소제목" },
      { type: "list", ordered: false, items: ["하나", "둘"] },
      { type: "list", ordered: true, items: ["먼저", "다음"] },
      { type: "message", text: "첫 줄\n둘째 줄" },
      { type: "image", alt: "설명", src: "/blog-files/a-780x548.webp", width: 780, height: 548, caption: "그림 아래 글" },
      { type: "widget", name: "공강 예시" },
    ]);
  });

  test("표는 머리와 값으로 나누고 오른쪽 맞춤 칸을 기억한다", () => {
    expect(parseContent("| 요일 | 비율 |\n|---|---:|\n| 월 | 24% |\n| 화 | 25% |")).toEqual([
      { type: "table", head: ["요일", "비율"], right: [false, true], rows: [["월", "24%"], ["화", "25%"]] },
    ]);
  });

  test("빈 덩어리와 빈 본문은 버린다", () => {
    expect(parseContent("a\n\n\n\n  \n\nb")).toHaveLength(2);
    expect(parseContent("")).toEqual([]);
    expect(parseContent(undefined)).toEqual([]);
  });
});

test("%, ), ~ 옆에서 줄이 갈리지 않게 이음표를 넣고 다른 글은 그대로 둔다", () => {
  expect(glue("31%였습니다")).toBe("31%\u2060였습니다");
  expect(glue("금요일(3시간)에 9시~18시")).toBe("금요일(3시간)\u2060에 9시\u2060~\u206018시");
  expect(glue("58% 된다")).toBe("58% 된다");
});

test("글 안의 굵은 글자, 칸 이름, 링크를 나눈다", () => {
  expect(parseInline("먼저 **굵게** 쓰고 `L5` 칸은 [글](/blog)을 본다")).toEqual([
    { type: "text", text: "먼저 " },
    { type: "strong", text: "굵게" },
    { type: "text", text: " 쓰고 " },
    { type: "code", text: "L5" },
    { type: "text", text: " 칸은 " },
    { type: "link", text: "글", to: "/blog" },
    { type: "text", text: "을 본다" },
  ]);
  expect(parseInline("표시가 없는 글")).toEqual([{ type: "text", text: "표시가 없는 글" }]);
});

describe("가운데 광고 자리", () => {
  const at = (content) => {
    const blocks = parseContent(content);
    return blocks[adBreak(blocks)]?.text;
  };
  const text = "열 글자쯤 되는 문단. ".repeat(5).trim();

  test("글의 절반에 가장 가까운 소제목 앞이다", () => {
    expect(at(`${text}\n\n## 하나\n\n${text}\n\n## 둘\n\n${text}\n\n## 셋\n\n${text}`)).toBe("둘");
  });

  test.each([
    ["링크", "[글](/blog)을 보세요"],
    ["문구 복사 단추", "> 보낼 말"],
    ["그림", '![설명](/blog-files/a-780x548.webp "그림 아래 글")'],
    ["눌러 보는 화면", "[[공강 예시]]"],
  ])("%s 옆은 건너뛴다", (_, block) => {
    expect(at(`${text}\n\n## 하나\n\n${text}\n\n${block}\n\n## 둘\n\n${text}\n\n${text}`)).toBe("하나");
    expect(at(`${text}\n\n## 하나\n\n${text}\n\n## 둘\n\n${block}\n\n${text}\n\n${text}`)).toBe("하나");
  });

  test("마땅한 소제목이 없으면 넣지 않는다", () => {
    expect(at(`${text}\n\n${text}`)).toBeUndefined();
    expect(at("")).toBeUndefined();
  });
});
