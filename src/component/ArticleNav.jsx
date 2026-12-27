import styled from "@emotion/styled";
import { NavLink, useLocation } from "react-router-dom";
import theme from "../theme";

const LINKS = [
  { to: "/blog", label: "글 모음" },
  { to: "/appointment-scheduling-guide", label: "조율 가이드" },
  { to: "/guide", label: "사용법" },
  { to: "/about", label: "소개" },
];

/** 읽을거리 화면끼리 오가는 메뉴. 글·가이드·사용법·소개 화면에서만 머리말 아래에 나온다. */
export default function ArticleNav() {
  const { pathname } = useLocation();
  if (!LINKS.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`))) return null;

  return (
    <Nav aria-label="읽을거리">
      <ul>
        {LINKS.map(({ to, label }) => (
          <li key={to}>
            <NavLink to={to}>{label}</NavLink>
          </li>
        ))}
      </ul>
    </Nav>
  );
}

const Nav = styled.nav`
  background: ${theme.color.surface};
  border-bottom: 1px solid ${theme.text.gamma[900]};

  ul {
    display: flex;
    justify-content: center;
    gap: ${theme.space[2]};
    max-width: 1000px;
    margin: 0 auto;
    padding: 0 ${theme.space[2]};
    list-style: none;
  }

  a {
    display: flex;
    align-items: center;
    min-height: 48px;
    padding: 0 ${theme.space[3]};
    border-bottom: 2px solid transparent;
    font-family: ${theme.font.family.medium};
    font-size: ${theme.font.size.body};
    color: ${theme.text.gamma[400]};
    text-decoration: none;
    white-space: nowrap;
  }

  a:hover { color: ${theme.text.gamma[100]}; }

  a[aria-current="page"] {
    border-bottom-color: ${theme.color.primaryBorder};
    font-family: ${theme.font.family.bold};
    color: ${theme.color.primaryText};
  }

  a:focus-visible {
    outline: 2px solid ${theme.color.focusRing};
    outline-offset: -2px;
  }

  @media (max-width: 480px) {
    ul { justify-content: space-between; gap: 0; }
  }
`;
