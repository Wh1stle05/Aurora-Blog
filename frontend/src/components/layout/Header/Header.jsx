import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { FaGithub, FaSun, FaMoon, FaUser, FaSignOutAlt, FaBars, FaTimes } from 'react-icons/fa';
import styles from './Header.module.css';
import { resolveAssetUrl } from '../../../utils/assets.js';

const navItems = [{ path: '/', label: '首页' }, { path: '/blog', label: '文章' }, { path: '/about', label: '关于' }, { path: '/contact', label: '联系' }];
export default function Header({ theme, onToggleTheme, onLoginClick, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = event => { if (event.key === 'Escape') { setMenuOpen(false); document.getElementById('mobile-menu-button')?.focus(); } };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menuOpen]);
  const links = navItems.map(item => <NavLink key={item.path} to={item.path} end={item.path === '/'} className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} onClick={() => setMenuOpen(false)}>{item.label}</NavLink>);
  return <header className={styles.header}>
    <div className={styles.navContainer}>
      <Link to="/" className={styles.logoWrapper} aria-label="Aurora 首页"><span className={styles.logo}>Aurora<span className={styles.logoDot} /></span></Link>
      <nav className={styles.navLinks} aria-label="主导航">{links}</nav>
      <div className={styles.navActions}>
        <button className="theme-toggle" onClick={onToggleTheme} title="切换主题" aria-label="切换主题">{theme === 'dark' ? <FaMoon /> : <FaSun />}</button>
        {user ? <div className={styles.userSection}>
          <Link to="/profile" className={styles.avatarWrapper} title="个人中心">{user.avatar ? <img src={resolveAssetUrl(user.avatar)} alt="个人中心" className={styles.avatar} /> : <FaUser />}</Link>
          <button className="icon-btn" onClick={onLogout} title="退出登录" aria-label="退出登录"><FaSignOutAlt /></button>
        </div> : <button className="icon-btn" onClick={onLoginClick} title="登录 / 注册" aria-label="登录 / 注册"><FaUser /></button>}
        <a href="https://github.com/Wh1stle05/Aurora-Blog" target="_blank" rel="noopener noreferrer" className={`icon-btn ${styles.github}`} aria-label="GitHub 仓库"><FaGithub /></a>
        <button id="mobile-menu-button" className={styles.menuButton} aria-label={menuOpen ? '关闭菜单' : '打开菜单'} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <FaTimes /> : <FaBars />}</button>
      </div>
    </div>
    {menuOpen && <nav id="mobile-navigation" className={styles.mobileNavigation} aria-label="手机导航">{links}</nav>}
  </header>;
}
