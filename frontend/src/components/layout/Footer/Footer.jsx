import { useEffect, useState } from 'react';
import { getStats } from '../../../services/blogService.js';
import { formatUptimeDays } from '../../../pages/Home/uptime.js';
import styles from './Footer.module.css';
import { FaGithub } from 'react-icons/fa';

const Footer = () => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let active = true;
    getStats().then(result => { if (active && result.success) setStats(result.data); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return (
    <footer className={`glass blur ${styles.footer}`}>
      <div className={styles.footerInner}>
        <div className={styles.copyright}>
          © {new Date().getFullYear()} Aurora Blog
          <div className={styles.siteStats}>记录已持续 {formatUptimeDays()}{stats && <> · {stats.posts} 篇文章 · {stats.views} 次阅读</>}</div>
        </div>
        <div className={styles.links}>
          <a 
            href="https://github.com/Wh1stle05/Aurora-Blog" 
            target="_blank" 
            rel="noopener noreferrer" 
            className={styles.footerLink}
          >
            <FaGithub size={18} />
            <span>GitHub 仓库</span>
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
