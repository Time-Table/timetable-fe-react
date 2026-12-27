/* eslint-disable testing-library/no-node-access -- 검색용 데이터(script)와 글의 첫 문단은 역할로 찾을 수 없다. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { blogPosts } from "../../data/blogPosts";
import { trackBlogView } from "../../utils/analytics";
import BlogDetailPage from "./BlogDetailPage";
import { glue } from "./blogContent";

jest.mock("../../utils/analytics", () => ({ trackBlogView: jest.fn() }));
jest.mock("../../component/AdSense", () => () => <div data-testid="ad" />);
jest.mock("react-dom/test-utils", () => ({
  ...jest.requireActual("react-dom/test-utils"), act: require("react").act,
}));

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

function openBlog(slug) {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/blog/${slug}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Location />
        <Routes>
          <Route path="/blog" element={<h1>목록</h1>} />
          <Route path="/blog/:id" element={<BlogDetailPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

const jsonLd = () =>
  [...document.head.querySelectorAll('script[type="application/ld+json"]')].map((script) => JSON.parse(script.textContent));

describe("없는 주소와 옛 주소", () => {
  test.each(["constructor", "toString", "__proto__", "no-such-post", "23"])("%s는 옮기지 않고 404를 보여 준다", (slug) => {
    openBlog(slug);
    expect(screen.getByRole("heading", { name: "404 Error" })).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(`/blog/${slug}`);
    expect(trackBlogView).not.toHaveBeenCalled();
    expect(screen.queryByTestId("ad")).not.toBeInTheDocument();
  });

  test.each([
    ["1", "group-project-schedule-coordination"],
    ["22", "meeting-scheduler-app-vs-web"],
    ["club-meeting-date-scheduling", "friends-gathering-scheduling-tips"],
    ["stop-procrastination-time-management", "friends-gathering-scheduling-tips"],
  ])("옛 주소 %s는 지금 글로 옮기고 조회는 한 번만 센다", (old, now) => {
    openBlog(old);
    expect(screen.getByTestId("location")).toHaveTextContent(`/blog/${now}`);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(blogPosts.find((post) => post.slug === now).title);
    expect(trackBlogView.mock.calls).toEqual([[now]]);
  });

  test("가까운 글이 없는 옛 주소는 목록으로 간다", () => {
    openBlog("leader-time-management-philosophy");
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/blog$/);
    expect(trackBlogView).not.toHaveBeenCalled();
  });
});

describe.each(blogPosts.map((post) => [post.slug, post]))("%s", (slug, post) => {
  test("첫 문단이 짧은 답이고 관련 글과 문답이 화면에 있다", () => {
    openBlog(slug);
    const article = screen.getByRole("article");
    expect(within(article).getByRole("heading", { level: 1 })).toHaveTextContent(post.title);
    expect(article.querySelector("p")).toHaveTextContent(glue(post.lead));
    expect(screen.getByAltText(post.images[0].alt)).toHaveAttribute("src", post.images[0].url);
    post.related.forEach((to) => {
      const { title } = blogPosts.find((other) => other.slug === to);
      expect(within(article).getByRole("link", { name: title })).toHaveAttribute("href", `/blog/${to}`);
    });
    post.faq.forEach(({ q, a }) => {
      expect(within(article).getByRole("heading", { level: 3, name: `Q. ${q}` })).toBeInTheDocument();
      expect(within(article).getByText(glue(`A. ${a}`))).toBeInTheDocument();
    });
  });

  test("광고는 글 가운데와 문답 뒤 두 곳이고 바로 옆에 누를 것이 없다", () => {
    openBlog(slug);
    const [middle, end, ...rest] = screen.getAllByTestId("ad");
    expect(rest).toHaveLength(0);
    const heading = middle.nextElementSibling;
    expect(heading.tagName).toMatch(/^H[23]$/);
    [middle.previousElementSibling, heading, heading.nextElementSibling, end.previousElementSibling]
      .forEach((part) => expect(part.querySelector("a, button, img")).toBeNull());
    expect(end.previousElementSibling).toHaveTextContent(/^자주 묻는 질문/);
    expect(end.nextElementSibling).toHaveTextContent(/^이어서 읽을 글/);
  });

  test("검색용 데이터의 날짜는 화면의 발행일·수정일과 같다", async () => {
    openBlog(slug);
    expect(screen.getByText(`발행 ${post.date}`)).toBeInTheDocument();
    expect(screen.getByText(`수정 ${post.updated}`)).toBeInTheDocument();
    await waitFor(() => expect(jsonLd()).toHaveLength(2));
    const [article, faq] = jsonLd();
    expect(article).toMatchObject({
      "@type": "BlogPosting",
      datePublished: post.date,
      dateModified: post.updated,
      image: `https://timetable2.com${post.images[0].url}`,
      url: `https://timetable2.com/blog/${slug}`,
    });
    expect(faq.mainEntity.map((entry) => entry.name)).toEqual(post.faq.map(({ q }) => q));
  });
});

test("다른 글로 옮기면 앞 글의 광고를 끌고 가지 않는다", () => {
  const [first] = blogPosts;
  openBlog(first.slug);
  const before = screen.getAllByTestId("ad");
  const next = blogPosts.find((post) => post.slug === first.related[0]);
  fireEvent.click(screen.getByRole("link", { name: next.title }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(next.title);
  screen.getAllByTestId("ad").forEach((ad) => expect(before).not.toContain(ad));
});

describe("문구 복사", () => {
  const setClipboard = (writeText) =>
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

  afterEach(() => { delete navigator.clipboard; });

  test("단추를 누르면 글에 적은 문구를 그대로 복사하고 알려 준다", async () => {
    const copied = [];
    setClipboard((text) => { copied.push(text); return Promise.resolve(); });
    const slug = "friends-gathering-scheduling-tips";
    const { content } = blogPosts.find((post) => post.slug === slug);
    const messages = content.match(/(?:^> .*\n?)+/gm).map((box) => box.trim().replace(/^> /gm, ""));
    // 화면에는 물결표 옆에 줄바꿈을 막는 글자(U+2060)를 넣는다. 복사한 글에 그 글자가 섞이면 안 된다.
    expect(messages.join()).toMatch(/~/);

    openBlog(slug);
    screen.getAllByRole("button", { name: "문구 복사" }).forEach((button) => fireEvent.click(button));
    expect(copied).toEqual(messages);
    expect(await screen.findAllByText("복사했어요")).toHaveLength(messages.length);
  });

  test("복사하지 못하면 됐다고 하지 않는다", async () => {
    setClipboard(() => Promise.reject(new Error("막힘")));
    openBlog("friends-gathering-scheduling-tips");
    fireEvent.click(screen.getAllByRole("button", { name: "문구 복사" })[0]);
    expect(await screen.findByText(/복사하지 못했어요/)).toBeInTheDocument();
    expect(screen.queryByText("복사했어요")).not.toBeInTheDocument();
  });
});
