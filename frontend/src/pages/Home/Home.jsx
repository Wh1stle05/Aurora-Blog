import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaArrowRight } from 'react-icons/fa';
import styles from './Home.module.css';
import { getPosts } from '../../services/blogService.js';
import { usePrerenderReady } from '../../hooks/usePrerenderReady.js';
import { buildDefaultMeta, buildPostPath } from '../../utils/seo.js';
import { postExcerpt, postDate } from '../../utils/presentation.js';

export default function Home() {
  const [latestPosts, setLatestPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postsError, setPostsError] = useState(false);
  useEffect(() => {
    let active = true;
    getPosts(1, 4).then(res => { if (active) setLatestPosts(res?.data || []); })
      .catch(() => { if (active) setPostsError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  usePrerenderReady(!loading);
  const meta = buildDefaultMeta({ title: 'Aurora Blog', description: '记录代码、技术与生活。在这里，分享 Linux、DevOps 与云原生的学习和实践。', path: '/' });
  return (
    <div className={styles.home}>
      <Helmet>
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <link rel="canonical" href={meta.canonical} />
        <meta property="og:type" content={meta.type} />
        <meta property="og:title" content={meta.title} />
        <meta property="og:description" content={meta.description} />
        <meta property="og:url" content={meta.canonical} />
        <meta property="og:image" content={meta.imageUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={meta.title} />
        <meta name="twitter:description" content={meta.description} />
        <meta name="twitter:image" content={meta.imageUrl} />
      </Helmet>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>WH1STLE'S DIGITAL GARDEN</p>
        <h1>在代码与生活之间，<br />记录一点<span>微光。</span></h1>
        <p className={styles.intro}>我是 Wh1stle。这里收藏技术学习、折腾的过程，<br className={styles.desktopBreak} />以及值得留下的日常。</p>
        <div className={styles.actions}>
          <Link to="/blog" className={styles.primary}>浏览文章 <FaArrowRight /></Link>
          <Link to="/about" className={styles.secondary}>认识一下 →</Link>
        </div>
      </section>
      <section className={styles.writing} aria-labelledby="writing-title">
        <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>NOTES & STORIES</p><h2 id="writing-title">最近的记录</h2></div><Link to="/blog">全部文章 <FaArrowRight /></Link></div>
        <div className={styles.posts} data-state={postsError ? 'error' : loading ? 'loading' : 'ready'}>
          {loading ? <p className={styles.status} role="status">正在整理最近的记录…</p> : postsError ? <p className={styles.status}>文章暂时加载失败，请稍后再试。<Link to="/blog">前往文章列表 →</Link></p> : latestPosts.length === 0 ? <p className={styles.status}>新的记录即将到来。</p> : latestPosts.map((post, i) => (
            <Link key={post.id} to={buildPostPath(post)} className={i === 0 ? styles.featured : styles.post}>
              <div className={styles.postMeta}><span>{i === 0 ? '最新文章' : (post.tags?.split(',')[0] || '随笔')}</span><time dateTime={post.created_at}>{postDate(post.created_at)}</time></div>
              <h3>{post.title}</h3><p>{postExcerpt(post.summary || post.content)}</p><span className={styles.readMore}>继续阅读 <FaArrowRight /></span>
            </Link>
          ))}
        </div>
        <div className={styles.note}><span>LINUX / DEVOPS / CLOUD NATIVE</span><p>慢慢探索，持续记录。</p></div>
      </section>
    </div>
  );
}
