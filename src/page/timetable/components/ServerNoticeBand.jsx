import { useState } from "react";
import styled from "@emotion/styled/macro";
import { FiX } from "react-icons/fi";
import { LuMegaphone } from "react-icons/lu";
import theme from "../../../theme";
import { SERVER_NOTICE_KEY, readStorage, writeStorage } from "../../../utils/storage";

// 다음 공지를 띄울 때는 이 값을 바꾼다. 닫은 횟수를 공지마다 따로 센다.
const NOTICE_ID = "server-2026-12";
// 12월 31일(한국 시각)까지 보인다. 지나면 코드를 지우지 않아도 뜨지 않는다.
const ENDS_AT = Date.parse("2027-01-01T00:00:00+09:00");
// 이만큼 닫으면 이 브라우저에는 더 띄우지 않는다.
const MAX_CLOSES = 3;

const readCloses = () => {
  try {
    const saved = JSON.parse(readStorage(SERVER_NOTICE_KEY));
    return saved?.id === NOTICE_ID && Number.isInteger(saved.closes) ? saved.closes : 0;
  } catch {
    return 0;
  }
};

/**
 * 서버 확장 공지 띠(2026-12-21 사람 지시). 사이트 헤더 밑 표 화면 맨 위, "새 화면" 띠보다 위에 둔다.
 * 표 화면과 함께 처음부터 그려 나중에 끼어들며 내용을 밀지 않는다.
 * 닫기는 이번 화면에서만 감춘다. 새로고침하거나 다시 들어오면 또 뜨고, 세 번 닫으면 이 브라우저에는 더 뜨지 않는다.
 * 저장소가 막힌 브라우저는 횟수를 세지 못해 들어올 때마다 뜬다.
 * narrowWidth: 새 화면(B)처럼 PC에서도 좁은 폭으로 그리는 화면이면 띠도 그 폭(px)에 맞춘다(TableUiBand와 같다).
 */
export default function ServerNoticeBand({ narrowWidth }) {
  const [open, setOpen] = useState(() => Date.now() < ENDS_AT && readCloses() < MAX_CLOSES);
  if (!open) return null;

  const handleClose = () => {
    writeStorage(SERVER_NOTICE_KEY, JSON.stringify({ id: NOTICE_ID, closes: readCloses() + 1 }));
    setOpen(false);
  };

  return (
    <Wrap $narrowWidth={narrowWidth}>
      <Band role="region" aria-label="공지" $narrowWidth={narrowWidth}>
        <Inner>
          <Icon aria-hidden="true">
            <LuMegaphone />
          </Icon>
          <Text>
            <strong>더 나은 서비스를 위해 서버를 확장 중이에요.</strong>
            <span>* 12월 21일~31일 동안 잠깐 불안정할 수 있어요.</span>
          </Text>
          <CloseButton type="button" aria-label="공지 닫기" onClick={handleClose}>
            <FiX aria-hidden="true" />
          </CloseButton>
        </Inner>
      </Band>
    </Wrap>
  );
}

const Wrap = styled.div`
  // 좁힐 때는 양옆을 새 화면 바탕(회색)으로 채우고 띠는 그 폭 한가운데에 둔다.
  ${({ $narrowWidth }) => $narrowWidth && `@media (min-width: ${$narrowWidth + 1}px) { background-color: ${theme.color.appSurface}; }`}
`;

// 분홍 "새 화면" 띠와 구분되고 오류(빨강)로 읽히지 않게 가장 어두운 중립색을 바탕으로 쓴다. 흰 글자 17.4:1.
const Band = styled.div`
  background-color: ${theme.text.gamma[100]};
  padding: ${theme.space[1]} ${theme.space[6]};
  box-sizing: border-box;
  @media (max-width: 480px) {
    padding: ${theme.space[1]} ${theme.space[4]};
  }
  ${({ $narrowWidth }) =>
    $narrowWidth && `@media (min-width: ${$narrowWidth + 1}px) { max-width: ${$narrowWidth}px; margin: 0 auto; padding: ${theme.space[1]} ${theme.space[4]}; }`}
`;

// 아래 표 화면 내용 폭(휴대폰·태블릿 800px, PC 1200px)에 맞춘다.
const Inner = styled.div`
  max-width: 800px;
  margin: 0 auto;
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: ${theme.space[2]};
  @media (min-width: ${theme.breakpoint.lg}) {
    max-width: 1200px;
  }
`;

const Icon = styled.span`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-size: ${theme.font.size.title3};
  color: ${theme.text.gamma[800]};
`;

// 두 문장은 한 줄에 다 들어가면 나란히, 모자라면 문장 단위로 줄을 바꾼다(휴대폰에서 두 줄).
const Text = styled.p`
  flex: 1;
  min-width: 0;
  margin: 0;
  font-family: ${theme.font.family.regular};
  font-size: ${theme.font.size.label};
  line-height: ${theme.font.lineHeight.snug};
  color: ${theme.text.gamma[800]}; // 띠 바탕 위 12.1:1
  word-break: keep-all;
  @media (max-width: 480px) {
    font-size: ${theme.font.size.small};
  }

  strong,
  span {
    display: inline-block;
  }
  strong {
    margin-right: ${theme.space[1]};
    font-family: ${theme.font.family.semiBold};
    font-weight: normal;
    color: ${theme.color.surface};
  }
`;

// 터치 영역 44px. 아이콘 오른쪽 끝이 아래 내용의 오른쪽 끝과 맞도록 여백만큼 밖으로 뺀다.
const CloseButton = styled.button`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin-right: -${theme.space[3]};
  padding: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: ${theme.radius.pill};
  background: transparent;
  color: ${theme.text.gamma[800]};
  font-size: ${theme.font.size.title3};
  cursor: pointer;

  @media (hover: hover) {
    &:hover {
      color: ${theme.color.surface};
    }
  }
  // 어두운 바탕에서는 검정 포커스 링이 보이지 않아 흰색으로 그린다(시작 화면의 어두운 바탕 단추와 같은 처리).
  &:focus-visible {
    outline: 2px solid ${theme.color.surface};
    outline-offset: -4px;
  }
`;
