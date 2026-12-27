/* eslint-disable testing-library/no-node-access -- 광고 칸(ins)은 역할이 없어 선택자로 찾는다. */
import fs from "fs";
import path from "path";
import vm from "vm";
import { render, screen, act, waitFor } from "@testing-library/react";
import App from "./App";
import { blogPosts } from "./data/blogPosts";

/**
 * 애드센스 코드는 읽을 글이 있는 화면에서만 불러온다(2026-12-27 사람 결정).
 * 여기서는 두 가지를 본다. 첫 화면 문서(public/index.html)가 코드를 바로 받지 않는지, 그리고 어느 주소가 코드를 부르는지.
 */
jest.mock("./api/interceptors", () => ({}));
jest.mock("./api/visit", () => ({ trackVisit: jest.fn() }));
jest.mock("sweetalert2", () => ({ fire: jest.fn(), mixin: () => ({ fire: jest.fn() }) }));
jest.mock("./utils/analytics", () => ({
  setGaPage: jest.fn(),
  trackPageView: jest.fn(),
  trackBlogView: jest.fn(),
  trackEvent: jest.fn(),
  EVENTS: {},
}));
// 주소 묶음만 보므로 무거운 화면은 이름만 그린다. 표 화면에 광고 칸이 없는지는 tableReload.test.jsx가 본다.
jest.mock("./page/start/LandingRoute", () => () => <h1>랜딩</h1>);
jest.mock("./page/start/LandingV2Page", () => () => <h1>랜딩 미리보기</h1>);
jest.mock("./page/create/QuickCreatePage.jsx", () => () => <h1>빠른 만들기</h1>);
jest.mock("./page/timetable/TimetablePage", () => () => <h1>표</h1>);
jest.mock("./page/ManagerPage", () => () => <h1>관리자</h1>);
jest.mock("react-dom/test-utils", () => ({
  ...jest.requireActual("react-dom/test-utils"), act: require("react").act,
}));

const ADS = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/;

describe("첫 화면 문서(public/index.html)", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((found) => found[1]);

  const openDocument = (hostname, { admin = false } = {}) => {
    const added = [];
    const page = {
      URL,
      URLSearchParams,
      location: { hostname, href: `https://${hostname}/`, pathname: "/" },
      localStorage: { getItem: (key) => (admin && key === "admin_token" ? "token" : null) },
      document: {
        referrer: "",
        createElement: () => ({ setAttribute: () => {} }),
        head: { appendChild: (element) => added.push(element.src) },
      },
    };
    page.window = page;
    inline.forEach((code) => vm.runInNewContext(code, page));
    return { page, added };
  };

  test("애드센스 주소는 태그로 박혀 있지 않다", () => {
    expect(html).not.toMatch(/<script[^>]+adsbygoogle/);
  });

  test("운영 주소라도 바로 받지 않고, 부르면 한 번만 받는다", () => {
    const { page, added } = openDocument("timetable2.com");
    expect(added.length).toBeGreaterThan(0);
    expect(added.some((src) => ADS.test(src))).toBe(false);
    expect(page.adsbygoogle).toBeUndefined();

    page.loadAdSense();
    page.loadAdSense();
    expect(added.filter((src) => ADS.test(src))).toHaveLength(1);
    // 코드가 도착하기 전에 광고 칸이 먼저 요청해도 쌓이게 대기열을 만들어 둔다.
    expect(page.adsbygoogle).toHaveLength(0);
  });

  test.each([
    ["로컬 주소", "localhost", {}],
    ["관리자", "timetable2.com", { admin: true }],
  ])("%s에는 부를 함수가 없다", (_, hostname, options) => {
    const { page, added } = openDocument(hostname, options);
    expect(page.loadAdSense).toBeUndefined();
    expect(added).toHaveLength(0);
  });
});

describe("주소마다 애드센스 코드를 부르는지", () => {
  const openApp = async (address) => {
    window.history.pushState({}, "", address);
    window.loadAdSense = jest.fn();
    render(<App />);
    // 소개 화면은 열 때 파일을 따로 받는다. 컴퓨터가 바쁘면 기본 1초를 넘긴다.
    await screen.findAllByRole("heading", { level: 1 }, { timeout: 4000 });
  };

  beforeEach(() => {
    window.scrollTo = jest.fn();
    // 소개 화면의 스크롤 효과가 쓴다. jsdom에는 없다. 화면을 치우는 순서 때문에 지우지 않고 둔다.
    window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  });

  afterEach(() => {
    delete window.loadAdSense;
    window.history.pushState({}, "", "/");
  });

  test.each([
    "/",
    "/about",
    "/guide",
    "/appointment-scheduling-guide",
    "/terms",
    "/privacy",
    "/contact",
    "/blog",
    `/blog/${blogPosts[0].slug}`,
  ])("글이 있는 %s는 부른다", async (address) => {
    await openApp(address);
    await waitFor(() => expect(window.loadAdSense).toHaveBeenCalled());
  });

  test.each([
    "/quick-create",
    "/table/313fcb21-583e-4e82-942c-713eeb3d607d",
    "/managerPage",
    "/landing-v2",
    "/no-such-page",
    "/blog/no-such-post",
  ])("글이 없는 %s는 부르지 않는다", async (address) => {
    await openApp(address);
    // 늦게 받는 화면은 그려진 다음에 효과가 돈다. 그 뒤까지 기다려도 부르지 않아야 한다.
    await act(() => new Promise((resolve) => { setTimeout(resolve, 50); }));
    expect(window.loadAdSense).not.toHaveBeenCalled();
    expect(document.querySelector(".adsbygoogle")).toBeNull();
  });

  // 승인되어 AdSense.jsx의 APPROVED를 켜면 두 칸이 보이는지로 바꾼다.
  test("승인 전에는 글 화면에 빈 광고 칸을 그리지 않는다", async () => {
    await openApp(`/blog/${blogPosts[0].slug}`);
    expect(document.querySelector(".adsbygoogle")).toBeNull();
  });
});
