import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ArticleNav from "./ArticleNav";

jest.mock("react-dom/test-utils", () => ({
  ...jest.requireActual("react-dom/test-utils"), act: require("react").act,
}));

const open = (address) =>
  render(
    <MemoryRouter initialEntries={[address]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ArticleNav />
    </MemoryRouter>,
  );

test.each([
  ["/blog", "글 모음"],
  ["/blog/friends-gathering-scheduling-tips", "글 모음"],
  ["/appointment-scheduling-guide", "조율 가이드"],
  ["/guide", "사용법"],
  ["/about", "소개"],
])("%s에서는 메뉴가 보이고 '%s'이 지금 자리다", (address, label) => {
  open(address);
  expect(screen.getAllByRole("link")).toHaveLength(4);
  expect(screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page")).toEqual([
    screen.getByRole("link", { name: label }),
  ]);
});

test.each(["/", "/quick-create", "/table/313fcb21-583e-4e82-942c-713eeb3d607d", "/managerPage", "/privacy", "/guidebook"])(
  "%s에서는 메뉴가 없다",
  (address) => {
    open(address);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  },
);
