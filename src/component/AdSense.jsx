import { useEffect, useRef } from "react";
import styled from "@emotion/styled";
import theme from "../theme";

/**
 * 애드센스가 사이트를 승인하면 true로 바꾼다. 그 전에는 광고가 나오지 않아 빈 상자만 남으므로 칸을 그리지 않는다.
 * 켠 뒤에는 진짜 광고가 붙은 글을 휴대폰과 PC에서 바로 확인한다.
 */
const APPROVED = false;

/**
 * 글 속 광고 칸. 블로그 글에만 쓴다. 바꿀 때 지킬 것(애드센스 광고 게재위치 정책):
 * - 광고에 붙이는 글자는 "광고"뿐이다. 안내 문장이나 링크를 붙이지 않는다.
 * - 넘친 부분을 숨기지 않는다(overflow: hidden). 휴대폰에서 광고 양옆이 잘린다.
 * - 자리를 미리 비워 둔다. 광고가 늦게 떠서 아래 링크가 밀리면 잘못 누르게 된다.
 */
export default function AdSense({ approved = APPROVED }) {
  const slot = useRef(null);

  // 심사가 보는 코드라 칸을 그리지 않아도 받는다. 운영 주소에서 관리자가 아닐 때만 있는 함수다(public/index.html).
  useEffect(() => { window.loadAdSense?.(); }, []);

  useEffect(() => {
    if (!approved) return undefined;
    // 글이 자리를 잡은 뒤에 칸마다 한 번 요청한다.
    const timer = setTimeout(() => {
      if (!slot.current?.getBoundingClientRect().width) return;
      try {
        window.adsbygoogle?.push({});
      } catch {
        // 광고를 받지 못해도 글은 그대로 보여야 한다.
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [approved]);

  if (!approved) return null;

  return (
    <Slot ref={slot} aria-label="광고">
      <p>광고</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-7558566935889139"
        data-ad-slot="2480057478"
        data-ad-format="auto"
        data-full-width-responsive="false"
      />
    </Slot>
  );
}

const Slot = styled.aside`
  /* 이름표 한 줄 + 광고 높이. 구글은 칸 폭이 336px 이상이면 280px, 좁으면 250px짜리를 넣는다. */
  min-height: 341px;
  @media (max-width: 393px) { min-height: 311px; }
  /* 글 속 회색 상자(문답)와 헷갈리지 않게 바탕 없이 위아래 선만 둔다. */
  margin: ${theme.space[10]} 0;
  padding: ${theme.space[3]} 0 ${theme.space[5]};
  border-top: 1px solid ${theme.text.gamma[800]};
  border-bottom: 1px solid ${theme.text.gamma[800]};
  box-sizing: border-box;

  p {
    margin: 0 0 ${theme.space[2]};
    font-family: ${theme.font.family.regular};
    font-size: ${theme.font.size.footnote};
    line-height: ${theme.font.lineHeight.normal};
    text-align: center;
    color: ${theme.text.gamma[400]};
  }

  /* 받은 광고가 없으면 빈 자리를 접는다. */
  &:has(ins[data-ad-status="unfilled"]) { display: none; }
`;
