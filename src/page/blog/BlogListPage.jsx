import styled from "@emotion/styled";
import { Link } from "react-router-dom";
import theme from "../../theme";
import Seo from "../../Seo";
import { blogPosts } from "../../data/blogPosts";

export default function BlogListPage() {
  return (
    <>
      <Seo
        title="약속 잡기 글 모음 - 타임테이블"
        description="친구 모임, 회식, 조별과제, 스터디, 공강 시간을 맞추는 방법입니다. 타임테이블에 모인 표를 직접 세어 본 숫자도 함께 실었습니다."
      />
      <PageWrapper>
        <Header>
          <Title>약속 잡기 글 모음</Title>
          <SubTitle>
            여럿이 날짜와 시간을 맞출 때 도움이 될 글입니다. 숫자는 타임테이블에 모인 표에서 직접 셌습니다.
          </SubTitle>
        </Header>
        {/* 카드는 onClick이 아니라 실제 <a>로 연결한다. 그래야 크롤러가 글을 따라갈 수 있다. */}
        <PostGrid>
          {blogPosts.map((post, i) => (
            <PostCard key={post.id}>
              <img src={post.images[0].url} alt="" width="1200" height="630" loading={i < 2 ? "eager" : "lazy"} />
              <CardText>
                <Category>{post.category}</Category>
                <PostTitle>
                  <PostLink to={`/blog/${post.slug}`}>{post.title}</PostLink>
                </PostTitle>
                <Summary>{post.summary}</Summary>
                <PostDate dateTime={post.updated}>수정 {post.updated}</PostDate>
              </CardText>
            </PostCard>
          ))}
        </PostGrid>
      </PageWrapper>
    </>
  );
}

const PageWrapper = styled.main`
  /* 바탕색은 화면 끝까지, 글은 가운데 1000px */
  padding: ${theme.space[10]} max(${theme.space[5]}, calc(50% - 500px)) 80px;
  background-color: ${theme.text.gamma[950]};
  min-height: 100vh;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: ${theme.space[10]};
  word-break: keep-all;
`;

const Title = styled.h1`
  font-family: ${theme.font.family.black};
  font-size: 36px;
  line-height: 1.3;
  color: ${theme.text.gamma[100]};
  margin: 0 0 ${theme.space[4]};

  @media (max-width: 480px) { font-size: 28px; }
`;

const SubTitle = styled.p`
  max-width: 560px;
  margin: 0 auto;
  font-family: ${theme.font.family.regular};
  font-size: ${theme.font.size.bodyLg};
  line-height: ${theme.font.lineHeight.normal};
  color: ${theme.text.gamma[400]};
  text-wrap: balance; /* 마지막 줄에 한 단어만 떨어지지 않게 */
`;

const PostGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: ${theme.space[6]};
`;

const PostCard = styled.article`
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: ${theme.color.surface};
  border: 1px solid ${theme.text.gamma[900]};
  border-radius: ${theme.radius.lg};
  transition: box-shadow ${theme.duration.base} ${theme.easing.standard};

  &:hover { box-shadow: ${theme.shadow.card}; }

  img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1200 / 630;
    border-bottom: 1px solid ${theme.text.gamma[900]};
  }
`;

const CardText = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: ${theme.space[5]};
  word-break: keep-all;
`;

const Category = styled.span`
  font-family: ${theme.font.family.bold};
  font-size: ${theme.font.size.small};
  color: ${theme.color.primaryText};
  margin-bottom: ${theme.space[2]};
`;

const PostTitle = styled.h2`
  font-family: ${theme.font.family.bold};
  font-size: ${theme.font.size.title3};
  color: ${theme.text.gamma[100]};
  margin: 0 0 ${theme.space[3]};
  line-height: ${theme.font.lineHeight.snug};
`;

// 카드 전체가 눌리도록 링크를 넓히되, 제목 텍스트는 그대로 보이게 한다.
const PostLink = styled(Link)`
  color: inherit;
  text-decoration: none;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: ${theme.radius.lg};
  }

  &:focus-visible { outline: none; }
  &:focus-visible::after { outline: 2px solid ${theme.color.focusRing}; outline-offset: -2px; }
`;

const Summary = styled.p`
  flex: 1;
  margin: 0 0 ${theme.space[4]};
  font-family: ${theme.font.family.regular};
  font-size: ${theme.font.size.body};
  line-height: ${theme.font.lineHeight.normal};
  color: ${theme.text.gamma[400]};
`;

const PostDate = styled.time`
  font-family: ${theme.font.family.regular};
  font-size: ${theme.font.size.small};
  color: ${theme.text.gamma[400]};
`;
