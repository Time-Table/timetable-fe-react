import { Fragment, useState } from "react";
import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import theme from "../../theme";
import AdSense from "../../component/AdSense";
import { adBreak, glue, parseContent, parseInline } from "./blogContent";
import FreePeriodExample from "./FreePeriodExample";

/** 본문의 [[이름]] 자리에 들어가는 부품. 이름을 바꾸면 scripts/generate-llms.js도 같이 고친다. */
export const WIDGETS = { "공강 예시": FreePeriodExample };

/** 글 안의 링크. 사이트 안은 화면을 새로 받지 않고 옮기고, 파일은 내려받고, 밖은 새 창으로 연다. */
const TextLink = ({ to, children }) => {
  if (/\.(xlsx)$/.test(to)) return <a href={to} download>{children}</a>;
  if (to.startsWith("/")) return <Link to={to}>{children}</Link>;
  return <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
};

const Inline = ({ text }) =>
  parseInline(text).map((part, i) => {
    if (part.type === "strong") return <strong key={i}>{glue(part.text)}</strong>;
    if (part.type === "code") return <code key={i}>{part.text}</code>;
    if (part.type === "link") return <TextLink key={i} to={part.to}>{part.text}</TextLink>;
    return glue(part.text);
  });

/** 단톡방에 붙여 넣을 문구. 복사하지 못하면 됐다고 말하지 않는다. */
const Message = ({ text }) => {
  const [state, setState] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("복사했어요");
    } catch {
      setState("복사하지 못했어요. 글을 길게 눌러 복사해 주세요.");
    }
  };
  return (
    <MessageBox>
      <p>{text}</p>
      <MessageFoot>
        <button type="button" onClick={copy}>문구 복사</button>
        <span role="status">{state}</span>
      </MessageFoot>
    </MessageBox>
  );
};

const Block = ({ block }) => {
  if (block.type === "heading") {
    const Heading = block.level === 2 ? SubHeading : MinorHeading;
    return <Heading>{block.text}</Heading>;
  }
  if (block.type === "list") {
    return (
      <List as={block.ordered ? "ol" : "ul"}>
        {block.items.map((item) => <li key={item}><Inline text={item} /></li>)}
      </List>
    );
  }
  if (block.type === "table") {
    return (
      <Table>
        <thead>
          <tr>{block.head.map((cell, i) => <th key={cell} scope="col" data-right={block.right[i] || undefined}>{cell}</th>)}</tr>
        </thead>
        <tbody>
          {block.rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row"><Inline text={name} /></th>
              {cells.map((cell, i) => <td key={i} data-right={block.right[i + 1] || undefined}><Inline text={cell} /></td>)}
            </tr>
          ))}
        </tbody>
      </Table>
    );
  }
  if (block.type === "image") {
    // 휴대폰 화면을 두 배로 찍은 그림(780)과 글자가 든 넓은 그림(1200)을 다르게 보여 준다.
    const phone = block.width <= 780;
    return (
      <Figure data-phone={phone || undefined}>
        <div>
          <img src={block.src} alt={block.alt} width={block.width} height={block.height} loading="lazy" />
        </div>
        <figcaption>
          {!phone && <em>옆으로 밀어서 보세요. </em>}
          {glue(block.caption)}
        </figcaption>
      </Figure>
    );
  }
  if (block.type === "message") return <Message text={block.text} />;
  if (block.type === "widget") {
    const Widget = WIDGETS[block.name];
    return Widget ? <Widget /> : null;
  }
  return <Paragraph><Inline text={block.text} /></Paragraph>;
};

export default function ArticleBody({ content }) {
  const blocks = parseContent(content);
  const adAt = adBreak(blocks);
  return (
    <Body>
      {blocks.map((block, i) => (
        <Fragment key={i}>
          {i === adAt && <AdSense />}
          <Block block={block} />
        </Fragment>
      ))}
    </Body>
  );
}

const narrow = "@media (max-width: 480px)";

const Body = styled.div`
  a {
    color: ${theme.color.primaryText};
    text-underline-offset: 3px;
  }

  /* 내려받기는 글에서 가장 먼저 찾는 것이라 버튼으로 보인다. */
  a[download] {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    padding: 0 ${theme.space[5]};
    border-radius: ${theme.radius.md};
    background: ${theme.color.primaryText};
    font-family: ${theme.font.family.bold};
    font-size: 16px;
    color: ${theme.color.surface};
    text-decoration: none;
  }

  a:focus-visible {
    outline: 2px solid ${theme.color.focusRing};
    outline-offset: 2px;
  }

  strong {
    font-family: ${theme.font.family.bold};
    font-weight: normal;
  }

  code {
    padding: 2px 6px;
    border-radius: 6px;
    background: ${theme.text.gamma[900]};
    font-family: ${theme.font.family.medium};
    font-size: 0.88em;
    letter-spacing: 0;
    overflow-wrap: anywhere;
  }
`;

// 소제목에 브랜드색을 쓰지 않는다(흰 배경 2.72:1). 제목 36px → 소제목 24px → 작은 소제목 20px → 본문 18px.
export const SubHeading = styled.h2`
  font-family: ${theme.font.family.bold};
  font-size: ${theme.font.size.title2};
  line-height: ${theme.font.lineHeight.snug};
  color: ${theme.text.gamma[100]};
  margin: ${theme.space[10]} 0 ${theme.space[4]};
  word-break: keep-all;

  ${narrow} {
    font-size: ${theme.font.size.title3};
    margin: ${theme.space[8]} 0 ${theme.space[3]};
  }
`;

const MinorHeading = styled.h3`
  font-family: ${theme.font.family.semiBold};
  font-size: ${theme.font.size.title3};
  line-height: ${theme.font.lineHeight.snug};
  color: ${theme.text.gamma[100]};
  margin: ${theme.space[8]} 0 ${theme.space[3]};
  word-break: keep-all;

  ${narrow} {
    font-size: 18px;
    margin: ${theme.space[6]} 0 ${theme.space[2]};
  }
`;

const Paragraph = styled.p`
  font-family: ${theme.font.family.regular};
  font-size: 18px;
  line-height: 1.8;
  color: ${theme.text.gamma[200]};
  margin: 0 0 ${theme.space[6]};
  word-break: keep-all;
  overflow-wrap: anywhere;

  ${narrow} {
    font-size: ${theme.font.size.bodyLg};
    margin-bottom: ${theme.space[5]};
  }
`;

const List = styled(Paragraph)`
  padding-left: 1.4em;

  li + li { margin-top: ${theme.space[2]}; }
  li::marker { color: ${theme.text.gamma[400]}; }
`;

/* 휴대폰에서 옆으로 밀지 않고 보게 칸은 셋까지만 쓴다(blogPosts.test.js가 본다). */
const Table = styled.table`
  width: 100%;
  margin-bottom: ${theme.space[6]};
  border-collapse: collapse;
  font-family: ${theme.font.family.regular};
  font-size: 16px;
  line-height: 1.6;
  color: ${theme.text.gamma[200]};
  word-break: keep-all;

  th,
  td {
    padding: ${theme.space[3]};
    border-bottom: 1px solid ${theme.text.gamma[800]};
    text-align: left;
    vertical-align: top;
  }

  th {
    font-family: ${theme.font.family.semiBold};
    font-weight: normal;
    color: ${theme.text.gamma[100]};
  }

  thead th {
    background: ${theme.text.gamma[950]};
    border-bottom-color: ${theme.text.gamma[700]};
  }

  [data-right] {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  ${narrow} {
    font-size: ${theme.font.size.body};

    th,
    td { padding: 10px ${theme.space[2]}; }
  }
`;

const Figure = styled.figure`
  margin: ${theme.space[8]} 0;

  > div { overflow-x: auto; }

  img {
    box-sizing: border-box;
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid ${theme.text.gamma[800]};
    border-radius: ${theme.radius.lg};
  }

  /* 휴대폰 화면을 찍은 그림은 휴대폰 크기로 가운데 둔다. */
  &[data-phone] img {
    max-width: 375px;
    margin: 0 auto;
  }

  figcaption {
    margin-top: ${theme.space[3]};
    font-family: ${theme.font.family.regular};
    font-size: ${theme.font.size.label};
    line-height: ${theme.font.lineHeight.normal};
    color: ${theme.text.gamma[400]};
    text-align: center;
    word-break: keep-all;
  }

  em { display: none; font-style: normal; }

  /* 글자가 든 넓은 그림을 휴대폰 폭에 맞추면 읽을 수 없다. 줄이지 않고 그림 칸 안에서 옆으로 민다. */
  ${narrow} {
    &:not([data-phone]) img { width: 640px; max-width: none; }
    em { display: inline; }
  }
`;

const MessageBox = styled.div`
  margin: 0 0 ${theme.space[6]};
  padding: ${theme.space[4]} ${theme.space[5]};
  border-radius: ${theme.radius.lg};
  background: ${theme.text.gamma[950]};
  border: 1px solid ${theme.text.gamma[900]};

  p {
    margin: 0;
    font-family: ${theme.font.family.medium};
    font-size: ${theme.font.size.bodyLg};
    line-height: ${theme.font.lineHeight.relaxed};
    color: ${theme.text.gamma[200]};
    white-space: pre-line;
    word-break: keep-all;
  }
`;

const MessageFoot = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${theme.space[3]};
  margin-top: ${theme.space[3]};
  font-size: ${theme.font.size.label};
  color: ${theme.text.gamma[400]};

  button {
    min-height: 44px;
    padding: 0 ${theme.space[4]};
    border: 1px solid ${theme.text.gamma[600]};
    border-radius: ${theme.radius.md};
    background: ${theme.color.surface};
    font-family: ${theme.font.family.semiBold};
    font-size: ${theme.font.size.label};
    color: ${theme.text.gamma[200]};
    cursor: pointer;
  }

  button:focus-visible {
    outline: 2px solid ${theme.color.focusRing};
    outline-offset: 2px;
  }
`;
