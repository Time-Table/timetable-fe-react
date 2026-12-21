import { fireEvent, render, screen } from "@testing-library/react";
import ServerNoticeBand from "./ServerNoticeBand";
import { SERVER_NOTICE_KEY, clearTableScopedStorage } from "../../../utils/storage";

// 서버 확장 공지 띠(2026-12-21 사람 지시). 저장소만 쓰고 네트워크 접근은 없다.
const notice = () => screen.queryByRole("region", { name: "공지" });
const close = () => fireEvent.click(screen.getByRole("button", { name: "공지 닫기" }));
const saved = () => JSON.parse(localStorage.getItem(SERVER_NOTICE_KEY));
// 새로고침하거나 다시 들어온 것처럼 화면을 새로 그린다.
const visit = () => render(<ServerNoticeBand />);

beforeEach(() => {
  localStorage.clear();
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-22T10:00:00+09:00"));
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("문구와 기간을 보여 준다", () => {
  visit();
  expect(notice()).toHaveTextContent("더 나은 서비스를 위해 서버를 확장 중이에요.");
  expect(notice()).toHaveTextContent("* 12월 21일~31일 동안 잠깐 불안정할 수 있어요.");
});

test("닫으면 사라지고, 새로고침하면 다시 뜬다", () => {
  const view = visit();
  close();
  expect(notice()).not.toBeInTheDocument();
  expect(saved()).toEqual({ id: "server-2026-12", closes: 1 });
  view.unmount();
  visit();
  expect(notice()).toBeInTheDocument();
});

test("세 번 닫으면 이 브라우저에는 더 뜨지 않는다", () => {
  for (let i = 0; i < 2; i += 1) {
    const view = visit();
    close();
    view.unmount();
  }
  const view = visit();
  expect(notice()).toBeInTheDocument();
  close();
  view.unmount();
  expect(saved().closes).toBe(3);
  visit();
  expect(notice()).not.toBeInTheDocument();
});

test("12월 31일(한국 시각)까지만 뜬다", () => {
  jest.setSystemTime(new Date("2026-12-31T23:59:59+09:00"));
  const view = visit();
  expect(notice()).toBeInTheDocument();
  view.unmount();
  jest.setSystemTime(new Date("2027-01-01T00:00:00+09:00"));
  visit();
  expect(notice()).not.toBeInTheDocument();
});

test("다른 공지를 닫은 횟수나 깨진 값은 세지 않는다", () => {
  localStorage.setItem(SERVER_NOTICE_KEY, JSON.stringify({ id: "old-notice", closes: 5 }));
  const view = visit();
  expect(notice()).toBeInTheDocument();
  close();
  expect(saved()).toEqual({ id: "server-2026-12", closes: 1 });
  view.unmount();
  localStorage.setItem(SERVER_NOTICE_KEY, "{깨진 값");
  visit();
  expect(notice()).toBeInTheDocument();
});

test("저장소가 막힌 브라우저에서도 뜨고 닫힌다(횟수는 세지 못해 다음에도 뜬다)", () => {
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  const view = visit();
  expect(notice()).toBeInTheDocument();
  close();
  expect(notice()).not.toBeInTheDocument();
  view.unmount();
  visit();
  expect(notice()).toBeInTheDocument();
});

test("다른 표로 옮겨도 닫은 횟수는 남는다", () => {
  localStorage.setItem(SERVER_NOTICE_KEY, JSON.stringify({ id: "server-2026-12", closes: 2 }));
  localStorage.setItem("name", "철수");
  clearTableScopedStorage();
  expect(localStorage.getItem("name")).toBeNull();
  expect(saved().closes).toBe(2);
});
