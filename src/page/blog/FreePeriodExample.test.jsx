import { fireEvent, render, screen } from "@testing-library/react";
import { blogPosts } from "../../data/blogPosts";
import { fmtRange, shortDay } from "../timetable/b/bModel";
import { parseContent } from "./blogContent";
import FreePeriodExample, { freeBlocksOf } from "./FreePeriodExample";

jest.mock("react-dom/test-utils", () => ({
  ...jest.requireActual("react-dom/test-utils"), act: require("react").act,
}));

const result = () => screen.getByRole("status").textContent;
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));

test("처음에는 네 명이 함께 비는 시간, 이름을 고르면 그 사람들끼리 비는 시간을 보여 준다", () => {
  render(<FreePeriodExample />);
  expect(result()).toMatch(/네 명 모두.*15:00.*18:00.*외 4곳/);

  // 글에 적은 숫자: 도윤이 빠지면 금요일이 13시부터 다섯 시간
  press("지현");
  press("민준");
  press("서연");
  expect(screen.getByRole("button", { name: "지현" })).toHaveAttribute("aria-pressed", "true");
  expect(result()).toMatch(/지현·민준·서연 모두.*13:00.*18:00/);

  press("전체 4");
  expect(result()).toMatch(/네 명 모두.*15:00.*18:00/);
});

test("글의 표에 적은 함께 비는 시간이 예시에서 계산한 값과 같다", () => {
  const { content } = blogPosts.find((post) => post.slug === "university-free-period-timetable");
  const table = parseContent(content).find((block) => block.type === "table" && block.head[1] === "함께 비는 시간");
  const written = table.rows.flatMap(([days, range]) => days.split("·").map((day) => `${day} ${range}`));
  const counted = freeBlocksOf([]).map((block) => `${shortDay(block.date).slice(0, 1)} ${fmtRange(block).replace(/\s/g, "")}`);
  expect(counted.sort()).toEqual(written.sort());
});
