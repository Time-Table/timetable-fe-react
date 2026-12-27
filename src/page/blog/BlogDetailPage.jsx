import { useEffect } from "react";
import styled from "@emotion/styled";
import isPropValid from "@emotion/is-prop-valid";
import { useParams, Navigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import theme from "../../theme";
import Seo, { SITE_URL } from "../../Seo";
import { blogPosts } from "../../data/blogPosts";
import { BLOG_REDIRECTS } from "../../data/blogRedirects";
import AdSense from "../../component/AdSense";
import NotFound from "../NotFound";
import { trackBlogView } from "../../utils/analytics";
import ArticleBody, { SubHeading } from "./ArticleBody";
import { glue } from "./blogContent";

const findPost = (slug) => blogPosts.find((post) => post.slug === slug);

export default function BlogDetailPage() {
  const { id } = useParams();
  const post = findPost(id);

  // 조회 기록은 지금 있는 글에서만 남긴다. 옛 주소는 곧 새 주소로 넘어가 거기서 센다.
  const slug = post?.slug;
  useEffect(() => {
    if (slug) trackBlogView(slug);
  }, [slug]);

  // 옛 주소. 운영은 public/_redirects의 301이 먼저 처리하고, 여기는 사이트 안에서 옮길 때의 안전망이다.
  if (!post) {
    const moved = BLOG_REDIRECTS.get(id);
    return moved ? <Navigate to={moved} replace /> : <NotFound />;
  }

  const postUrl = `${SITE_URL}/blog/${post.slug}`;
  const [cover] = post.images;
  const coverUrl = SITE_URL + cover.url;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    dateModified: post.updated,
    inLanguage: "ko-KR",
    image: coverUrl,
    author: {
      "@type": "Organization",
      name: post.author,
      description: post.authorBio,
      url: `${SITE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: "타임테이블",
      url: `${SITE_URL}/`,
    },
    url: postUrl,
    mainEntityOfPage: postUrl,
  };

  // 화면에 보이는 문답만 구조화 데이터로 낸다. 화면에 없는 문답을 넣으면 정책 위반이다.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <>
      <Seo title={`${post.title} - 타임테이블`} description={post.summary} image={coverUrl} />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
      </Helmet>
      {/* 다른 글로 옮기면 새로 그린다. 그대로 두면 앞 글에서 받은 광고가 남는다. */}
      <PageWrapper key={post.slug}>
        <Article>
          <Header>
            <Category>{post.category}</Category>
            <Title>{post.title}</Title>
            <Meta>
              <MetaDates>
                <MetaDate dateTime={post.date}>발행 {post.date}</MetaDate>
                <MetaDivider>·</MetaDivider>
                <MetaDate dateTime={post.updated}>수정 {post.updated}</MetaDate>
              </MetaDates>
              <MetaAuthor>
                <AuthorName>{post.author}</AuthorName>
                <AuthorBio>{post.authorBio}</AuthorBio>
              </MetaAuthor>
            </Meta>
          </Header>
          {/* 짧은 답은 글의 첫 <p>여야 한다. 검색·AI 요약이 첫 문단을 답으로 집는다. */}
          <Lead>
            <LeadLabel>바쁘면 여기만 읽으세요</LeadLabel>
            <LeadText>{glue(post.lead)}</LeadText>
          </Lead>
          <Cover src={cover.url} alt={cover.alt} width="1200" height="630" loading="eager" fetchpriority="high" />
          <ArticleBody content={post.content} />
          <section>
            <SubHeading>자주 묻는 질문</SubHeading>
            {/* "Q. " "A. "는 CSS ::before가 아니라 텍스트다. 크롤러와 스크린리더가 읽어야 한다. */}
            {post.faq.map(({ q, a }) => (
              <FaqItem key={q}>
                <h3>{`Q. ${q}`}</h3>
                <p>{glue(`A. ${a}`)}</p>
              </FaqItem>
            ))}
          </section>
          <AdSense />
          <Related>
            <SubHeading>이어서 읽을 글</SubHeading>
            <ul>
              {post.related.map(findPost).map(({ slug: to, title, images }) => (
                <li key={to}>
                  <Link to={`/blog/${to}`}>
                    <img src={images[0].url} alt="" width="1200" height="630" loading="lazy" />
                    <span>{title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Related>
          <Footer>
            <p>
              지금 잡아야 할 약속이 있다면 표부터 하나 만들어 보세요. 만드는 사람도 답하는 사람도 가입하지 않습니다.
            </p>
            {/* 버튼이 아니라 링크여야 크롤러가 따라간다. */}
            <HomeLink to="/">약속 시간 정하기</HomeLink>
            <p>
              틀린 내용을 찾으셨다면 <Link to="/contact">문의</Link>로 알려 주세요. 확인하고 고치겠습니다.
            </p>
          </Footer>
        </Article>
      </PageWrapper>
    </>
  );
}

const narrow = "@media (max-width: 480px)";

const PageWrapper = styled.main`
  /* 바탕색은 화면 끝까지, 글은 가운데 800px */
  padding: ${theme.space[8]} max(${theme.space[5]}, calc(50% - 400px)) 80px;
  background-color: ${theme.text.gamma[950]};

  ${narrow} { padding: ${theme.space[4]} ${theme.space[3]} ${theme.space[10]}; }
`;

const Article = styled.article`
  background: ${theme.color.surface};
  padding: 60px;
  border-radius: ${theme.radius.xl};
  border: 1px solid ${theme.text.gamma[900]};

  ${narrow} { padding: ${theme.space[6]} ${theme.space[4]}; }
`;

const Header = styled.header`
  margin-bottom: ${theme.space[8]};
  text-align: center;
`;

const Category = styled.span`
  display: block;
  margin-bottom: ${theme.space[3]};
  font-family: ${theme.font.family.bold};
  font-size: ${theme.font.size.body};
  color: ${theme.color.primaryText};
`;

const Title = styled.h1`
  font-family: ${theme.font.family.black};
  font-size: 36px;
  color: ${theme.text.gamma[100]};
  line-height: 1.3;
  margin: 0 0 ${theme.space[5]};
  word-break: keep-all;
  overflow-wrap: anywhere;
  text-wrap: pretty; /* 마지막 줄에 한 글자만 남지 않게 */

  ${narrow} { font-size: 28px; }
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${theme.space[1]} 10px;
  flex-wrap: wrap;
`;

// 메타 줄은 gamma[500](3.64:1)이 AA 미달이라 gamma[400](6.39:1)로 올렸다.
const MetaDates = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
`;

const MetaDate = styled.time`
  color: ${theme.text.gamma[400]};
  font-size: ${theme.font.size.label};
  font-family: ${theme.font.family.regular};
`;

const MetaDivider = styled.span`
  color: ${theme.text.gamma[400]};
  font-size: ${theme.font.size.label};
`;

const MetaAuthor = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: ${theme.space[1]} 6px;
`;

const AuthorName = styled.span`
  white-space: nowrap;
  font-family: ${theme.font.family.semiBold};
  font-size: ${theme.font.size.label};
  color: ${theme.text.gamma[200]};
`;

const AuthorBio = styled.span`
  word-break: keep-all;
  font-family: ${theme.font.family.regular};
  font-size: ${theme.font.size.small};
  color: ${theme.text.gamma[400]};
`;

// 글 맨 위의 짧은 답. 라벨은 span, 본문은 p 하나다. 글의 첫 <p>가 답이어야 한다.
const Lead = styled.section`
  background: ${theme.color.primarySurface};
  border-radius: ${theme.radius.md};
  padding: ${theme.space[5]};
  margin-bottom: ${theme.space[8]};

  ${narrow} {
    padding: ${theme.space[4]};
    margin-bottom: ${theme.space[6]};
  }
`;

const LeadLabel = styled.span`
  display: block;
  font-family: ${theme.font.family.bold};
  font-size: ${theme.font.size.small};
  color: ${theme.color.primaryText};
  margin-bottom: ${theme.space[2]};
`;

const LeadText = styled.p`
  font-family: ${theme.font.family.medium};
  font-size: ${theme.font.size.bodyLg};
  line-height: ${theme.font.lineHeight.relaxed};
  color: ${theme.text.gamma[200]};
  margin: 0;
  word-break: keep-all;
`;

// emotion은 알려진 HTML 속성만 DOM으로 넘긴다. `fetchpriority`는 그 목록(is-prop-valid 1.3)에 없어
// 잘리므로 그것만 추가로 허용한다.
const Cover = styled("img", {
  shouldForwardProp: (prop) => prop === "fetchpriority" || isPropValid(prop),
})`
  /* width/height 속성과 같은 비율. 그림이 오기 전에 자리를 잡아 화면이 밀리지 않게 한다. */
  box-sizing: border-box;
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1200 / 630;
  margin-bottom: ${theme.space[8]};
  border: 1px solid ${theme.text.gamma[900]};
  border-radius: ${theme.radius.lg};

  ${narrow} { margin-bottom: ${theme.space[6]}; }
`;

const FaqItem = styled.div`
  background: ${theme.text.gamma[950]};
  padding: ${theme.space[5]};
  border-radius: ${theme.radius.md};
  word-break: keep-all;

  & + & { margin-top: ${theme.space[5]}; }

  h3 {
    font-family: ${theme.font.family.bold};
    font-size: ${theme.font.size.bodyLg};
    line-height: ${theme.font.lineHeight.snug};
    color: ${theme.text.gamma[100]};
    margin: 0 0 ${theme.space[2]};
  }

  p {
    font-family: ${theme.font.family.regular};
    font-size: ${theme.font.size.bodyLg};
    line-height: ${theme.font.lineHeight.relaxed};
    color: ${theme.text.gamma[200]};
    margin: 0;
  }

  ${narrow} { padding: ${theme.space[4]}; }
`;

const Related = styled.section`
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li + li { border-top: 1px solid ${theme.text.gamma[900]}; }

  a {
    display: flex;
    align-items: center;
    gap: ${theme.space[4]};
    padding: ${theme.space[3]} 0;
    color: ${theme.text.gamma[100]};
    text-decoration: none;
  }

  a:hover span { text-decoration: underline; text-underline-offset: 3px; }
  a:focus-visible { outline: 2px solid ${theme.color.focusRing}; outline-offset: 2px; }

  img {
    flex-shrink: 0;
    width: 132px;
    height: auto;
    border: 1px solid ${theme.text.gamma[900]};
    border-radius: ${theme.radius.sm};
  }

  span {
    font-family: ${theme.font.family.semiBold};
    font-size: 16px;
    line-height: ${theme.font.lineHeight.normal};
    word-break: keep-all;
  }

  ${narrow} {
    img { width: 104px; }
    span { font-size: ${theme.font.size.body}; }
  }
`;

const Footer = styled.div`
  margin-top: ${theme.space[10]};
  padding-top: ${theme.space[8]};
  border-top: 1px solid ${theme.text.gamma[900]};
  text-align: center;
  word-break: keep-all;

  p {
    margin: 0;
    font-size: ${theme.font.size.body};
    line-height: ${theme.font.lineHeight.normal};
    color: ${theme.text.gamma[400]};
  }

  p a { color: ${theme.color.primaryText}; }
`;

const HomeLink = styled(Link)`
  display: inline-block;
  margin: ${theme.space[5]} 0 ${theme.space[8]};
  padding: ${theme.space[4]} ${theme.space[8]};
  border-radius: ${theme.radius.md};
  background: ${theme.color.primaryText};
  font-family: ${theme.font.family.bold};
  font-size: 16px;
  color: ${theme.color.surface};
  text-decoration: none;

  &:hover { opacity: 0.92; }
  &:focus-visible { outline: 2px solid ${theme.color.focusRing}; outline-offset: 3px; }
`;
