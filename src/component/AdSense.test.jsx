/* eslint-disable testing-library/no-node-access -- 광고 칸(ins)은 역할이 없어 선택자로 찾는다. */
import { act, render, screen } from "@testing-library/react";
import AdSense from "./AdSense";

jest.mock("react-dom/test-utils", () => ({
  ...jest.requireActual("react-dom/test-utils"), act: require("react").act,
}));

const setWidth = (width) => jest.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ width });
const waitForRequest = () => act(() => { jest.advanceTimersByTime(1600); });

beforeEach(() => {
  jest.useFakeTimers();
  window.loadAdSense = jest.fn(() => { window.adsbygoogle = window.adsbygoogle || []; });
  setWidth(332);
});

afterEach(() => {
  delete window.loadAdSense;
  delete window.adsbygoogle;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test("승인 전에는 심사가 보는 코드만 받고 빈 칸을 그리지 않는다", () => {
  const { container } = render(<AdSense />);
  waitForRequest();
  expect(container).toBeEmptyDOMElement();
  expect(window.loadAdSense).toHaveBeenCalled();
  expect(window.adsbygoogle).toHaveLength(0);
});

test("켜면 이름표는 '광고'뿐이고 링크나 단추가 붙지 않는다", () => {
  render(<AdSense approved />);
  const slot = screen.getByRole("complementary", { name: "광고" });
  expect(slot).toHaveTextContent(/^광고$/);
  expect(slot.querySelector("a, button")).toBeNull();
});

test("광고가 잘리지 않게 글 폭에 맞추고 넘친 부분을 숨기지 않는다", () => {
  render(<AdSense approved />);
  const slot = screen.getByRole("complementary");
  expect(slot.querySelector("ins")).toHaveAttribute("data-full-width-responsive", "false");
  expect(window.getComputedStyle(slot).overflow).not.toBe("hidden");
  // 광고가 늦게 떠도 아래 링크가 밀리지 않게 자리를 비워 둔다.
  expect(parseInt(window.getComputedStyle(slot).minHeight, 10)).toBeGreaterThanOrEqual(300);
});

test("칸마다 한 번씩만 요청한다", () => {
  render(<><AdSense approved /><AdSense approved /></>);
  waitForRequest();
  expect(window.adsbygoogle).toHaveLength(2);
});

test("자리가 없거나 코드가 없는 곳(로컬, 관리자)에서는 요청하지 않는다", () => {
  setWidth(0);
  render(<AdSense approved />);
  waitForRequest();
  expect(window.adsbygoogle).toHaveLength(0);

  delete window.loadAdSense;
  delete window.adsbygoogle;
  setWidth(332);
  render(<AdSense approved />);
  expect(waitForRequest).not.toThrow();
});
