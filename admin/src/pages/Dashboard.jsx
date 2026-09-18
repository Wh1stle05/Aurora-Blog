import React, { useEffect, useState, useMemo } from "react";
import { api } from "../api/client.js";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ReactDiffViewer from 'react-diff-viewer-continued';
import { 
  FaEdit, FaTrash, FaPlus, FaSync, FaSignOutAlt, 
  FaTag, FaUser, FaComments, FaHistory, FaSun, FaMoon, FaSearch,
  FaFileUpload, FaImage, FaCheckCircle, FaExclamationTriangle, FaPaperPlane,
  FaEye, FaEyeSlash, FaWrench, FaClock, FaFilter, FaUndo, FaChevronRight, FaEnvelope
} from 'react-icons/fa';
import UserAvatar from "../components/UserAvatar.jsx";
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from "../utils/datetime.js";

const API_BASE = import.meta.env.VITE_API_BASE || "";
const SITE_URL = import.meta.env.VITE_SITE_URL || "http://localhost:3000";

// 附件预览辅助组件
function AttachmentPreview({ file }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? <img src={url} alt="preview" /> : <div className="loading-thumb">...</div>;
}

export default function Dashboard({ user, onLogout }) {
  const [tab, setTab] = useState("posts");
  const [theme, setTheme] = useState(() => localStorage.getItem("admin_theme") || "light");
  
  // Data State
  const [posts, setPosts] = useState([]);
  const [tags, setTags] = useState([]);
  const [comments, setComments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [users, setUsers] = useState([]);
  const [aboutHistory, setAboutHistory] = useState([]);
  const [apiRoutes, setApiRoutes] = useState([]);
  
  // History & Revision State
  const [showUserHistoryModal, setShowUserHistoryModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userHistory, setUserHistory] = useState({ nickname: [], email: [], avatar: [] });
  const [userHistoryType, setUserHistoryType] = useState('nickname');
  
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [selectedRevision, setSelectedRevision] = useState(null);
  const [selectedPostForRevision, setSelectedPostForRevision] = useState(null);
  
  // UI & Filter State
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [postSearch, setPostSearch] = useState("");
  const [postTagFilter, setPostTagFilter] = useState("");
  const [postSortBy, setPostSortBy] = useState("created_at");
  const [showDeletedPosts, setShowDeletedPosts] = useState(false);
  const [tagSearch, setTagSearch] = useState("");

  // Post Form State
  // publishedAt: <input type="datetime-local"> 的值；留空表示跟随上传时间
  const [newPost, setNewPost] = useState({ title: "", slug: "", content: "", tags: [], publishedAt: "" });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", slug: "", content: "", tags: [], publishedAt: "" });
  
  // Bulk Upload State
  const [mdFile, setMdFile] = useState(null);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [newAbout, setNewAbout] = useState("");
  const [newTagName, setNewTagName] = useState("");

  // Theme Logic
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("admin_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === "light" ? "dark" : "light");

  // API Call Helpers
  const fetchData = async (type) => {
    setLoading(true);
    try {
      if (type === "posts") {
        const data = await api.listAdminPosts({ 
          skip: 0, 
          limit: 100, 
          search: postSearch, 
          tag: postTagFilter, 
          sort_by: postSortBy,
          show_deleted: showDeletedPosts
        });
        setPosts(data);
      } else if (type === "tags") {
        const data = await api.listTags();
        setTags(data);
      } else if (type === "comments") {
        const data = await api.listAdminComments({ skip: 0, limit: 100 });
        setComments(Array.isArray(data) ? data : []);
      } else if (type === "contacts") {
        const data = await api.listAdminContacts({ skip: 0, limit: 100 });
        setContacts(Array.isArray(data) ? data : []);
      } else if (type === "users") {
        const data = await api.listAdminUsers({ skip: 0, limit: 100 });
        setUsers(Array.isArray(data) ? data : []);
      } else if (type === "about") {
        const data = await api.getAboutHistory();
        setAboutHistory(data);
        if (data.length > 0) setNewAbout(data[0].content);
      } else if (type === "system") {
        const routes = await api.getApiRoutes();
        setApiRoutes(routes);
      }
    } catch (err) {
      console.error(`Fetch ${type} error:`, err);
      setStatus(`${type} 加载失败: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setStatus(null);
    if (tab !== "publish") fetchData("tags");
    fetchData(tab);
  }, [tab, postSearch, postTagFilter, postSortBy, showDeletedPosts]);

  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => setStatus(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  // Filters
  const filteredTags = useMemo(() => {
    if (!tagSearch) return tags;
    return tags.filter(t => t.name.toLowerCase().includes(tagSearch.toLowerCase()));
  }, [tags, tagSearch]);

  const filteredUsers = useMemo(() => {
    if (!searchTerm) return users;
    const s = searchTerm.toLowerCase();
    return users.filter(u => 
      u.nickname.toLowerCase().includes(s) || 
      u.email.toLowerCase().includes(s)
    );
  }, [users, searchTerm]);

  const filteredComments = useMemo(() => {
    if (!searchTerm) return comments;
    const s = searchTerm.toLowerCase();
    return comments.filter(c => 
      c.author.nickname.toLowerCase().includes(s) || 
      c.author.email.toLowerCase().includes(s) ||
      c.content.toLowerCase().includes(s)
    );
  }, [comments, searchTerm]);

  // Actions
  const restorePost = async (postId) => {
    try {
      await api.restoreAdminPost(postId);
      setStatus("♻️ 文章已从回收站恢复");
      fetchData("posts");
    } catch (err) {
      alert(err.message);
    }
  };

  const openRevisionModal = async (post) => {
    setSelectedPostForRevision(post);
    setLoading(true);
    try {
      const data = await api.getPostRevisions(post.id);
      setRevisions(data);
      setSelectedRevision(null);
      setShowRevisionModal(true);
    } catch (err) {
      alert("获取修订历史失败: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreRevision = async (revisionId) => {
    if (!confirm("确定要将文章内容恢复到此版本吗？当前内容将被备份。")) return;
    try {
      await api.restorePostVersion(revisionId);
      setStatus("✨ 文章内容已成功恢复到选中版本");
      setShowRevisionModal(false);
      fetchData("posts");
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateAbout = async () => {
    try {
      await api.updateAbout({ content: newAbout });
      setStatus("✨ 关于页内容已成功应用并发布");
      fetchData("about");
    } catch (err) {
      alert(err.message);
    }
  };

  const fetchUserHistory = async (userId, type = 'nickname') => {
    setLoading(true);
    setUserHistoryType(type);
    try {
      if (type === 'nickname') {
        const data = await api.getUserNicknameHistory(userId);
        setUserHistory(prev => ({ ...prev, nickname: data }));
      } else if (type === 'email') {
        const data = await api.getUserEmailHistory(userId);
        setUserHistory(prev => ({ ...prev, email: data }));
      } else if (type === 'avatar') {
        const data = await api.getUserAvatarHistory(userId);
        setUserHistory(prev => ({ ...prev, avatar: data }));
      }
    } catch (err) {
      alert("获取历史失败: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const openHistoryModal = (u) => {
    setSelectedUser(u);
    setUserHistory({ nickname: [], email: [], avatar: [] });
    fetchUserHistory(u.id, 'nickname');
    setShowUserHistoryModal(true);
  };

  const handleCleanupImages = async () => {
    if (!confirm("确定要清理未关联的孤儿图片吗？这将永久删除无效文件。")) return;
    setLoading(true);
    try {
      const res = await api.cleanupOrphanedImages();
      alert(`清理完成！\n数据库记录删除: ${res.database_records_removed}\n物理文件删除: ${res.physical_files_removed}`);
      setStatus("🧹 系统资源清理完成");
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const togglePostVisibility = async (post) => {
    try {
      await api.updateAdminPost(post.id, { is_visible: post.is_visible === 1 ? 0 : 1 });
      setStatus(post.is_visible === 1 ? "👁️ 文章已设为隐藏" : "👁️ 文章已恢复公开显示");
      fetchData("posts");
    } catch (err) {
      alert(err.message);
    }
  };

  const setCommentVisibility = async (commentId, targetVisible) => {
    try {
      await api.setCommentVisibility(commentId, targetVisible);
      setStatus(targetVisible === 0 ? "💬 评论已设为不可见" : "💬 评论已恢复可见");
      fetchData("comments");
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleTagVisibility = async (tag) => {
    try {
      await api.toggleTagVisibility(tag.id);
      setStatus(tag.is_visible === 1 ? "🏷️ 标签已隐藏" : "🏷️ 标签已恢复显示");
      fetchData("tags");
    } catch (err) {
      alert(err.message);
    }
  };

  const handleFullUpload = async () => {
    if (!newPost.title.trim() || !newPost.content.trim()) return alert("标题和内容不能为空");
    setUploading(true);
    setStatus("🚀 正在同步发布中...");

    const formData = new FormData();
    images.forEach(img => formData.append('images', img));
    if (newPost.tags.length > 0) {
      formData.append('tags', newPost.tags.join(','));
    }
    if (newPost.slug.trim()) {
      formData.append('slug', newPost.slug.trim());
    }
    const publishedAtIso = fromDatetimeLocalValue(newPost.publishedAt);
    if (publishedAtIso) {
      formData.append('published_at', publishedAtIso);
    }
    const finalContent = `# ${newPost.title}\n\n${newPost.content}`;
    const finalBlob = new Blob([finalContent], { type: 'text/markdown' });
    formData.set('md_file', finalBlob, `${newPost.title}.md`);

    try {
      await api.uploadFullPost(formData);
      setNewPost({ title: "", slug: "", content: "", tags: [], publishedAt: "" });
      setMdFile(null);
      setImages([]);
      setStatus("✅ 文章同步发布成功！");
      setTab("posts");
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const onDrop = async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    const md = files.find(f => f.name.endsWith('.md'));
    if (md) {
      setMdFile(md);
      const text = await md.text();
      const lines = text.split('\n');
      if (lines[0].startsWith('# ')) {
        setNewPost(prev => ({ ...prev, title: lines[0].replace('# ', '').trim(), content: lines.slice(1).join('\n') }));
      } else {
        setNewPost(prev => ({ ...prev, content: text }));
      }
    }
    const imgs = files.filter(f => f.type.startsWith('image/'));
    if (imgs.length > 0) setImages(prev => [...prev, ...imgs]);
  };

  const saveEdit = async (postId) => {
    try {
      await api.updateAdminPost(postId, {
        ...editForm,
        slug: editForm.slug.trim(),
        tags: editForm.tags.join(','),
        published_at: fromDatetimeLocalValue(editForm.publishedAt),
      });
      setEditingId(null);
      setStatus("📝 文章修改已保存");
      fetchData("posts");
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleTagSelection = (tagName, isEdit = false) => {
    const setter = isEdit ? setEditForm : setNewPost;
    setter(prev => ({
      ...prev,
      tags: prev.tags.includes(tagName) 
        ? prev.tags.filter(t => t !== tagName) 
        : [...prev.tags, tagName]
    }));
  };

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="brand">AURORA ADMIN</div>
        <nav>
          <button className={tab === "posts" ? "active" : ""} onClick={() => setTab("posts")}><FaHistory /> 文章列表</button>
          <button className={tab === "publish" ? "active" : ""} onClick={() => setTab("publish")}><FaPlus /> 投稿发布</button>
          <button className={tab === "tags" ? "active" : ""} onClick={() => setTab("tags")}><FaTag /> 标签管理</button>
          <button className={tab === "about" ? "active" : ""} onClick={() => setTab("about")}><FaEdit /> 关于管理</button>
          <button className={tab === "comments" ? "active" : ""} onClick={() => setTab("comments")}><FaComments /> 评论管理</button>
          <button className={tab === "contacts" ? "active" : ""} onClick={() => setTab("contacts")}><FaEnvelope /> 联系消息</button>
          <button className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}><FaUser /> 账号管理</button>
          <button className={tab === "system" ? "active" : ""} onClick={() => setTab("system")}><FaWrench /> 系统维护</button>
        </nav>
        <div style={{marginTop: 'auto', padding: '10px'}}>
          <button className="btn ghost" style={{width: '100%'}} onClick={onLogout}>
            <FaSignOutAlt /> 退出系统
          </button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <h1 style={{fontSize: '1.5rem', fontWeight: 800}}>
              {tab === "posts" && "文章列表"}
              {tab === "publish" && "文章投稿"}
              {tab === "tags" && "标签管理"}
              {tab === "about" && "关于页历史"}
              {tab === "comments" && "评论管理"}
              {tab === "contacts" && "联系消息"}
              {tab === "users" && "账号管理"}
              {tab === "system" && "系统维护"}
            </h1>
            <p className="muted">欢迎，{user.nickname}</p>
          </div>
          <div className="top-actions">
            <button className="icon-btn" onClick={toggleTheme} title="切换主题">
              {theme === "light" ? <FaMoon /> : <FaSun />}
            </button>
            <button className="icon-btn" onClick={() => fetchData(tab)} title="刷新数据">
              <FaSync className={loading ? "fa-spin" : ""} />
            </button>
          </div>
        </header>

        {status && <div className="status-banner">{status}</div>}

        {/* --- 文章列表 --- */}
        {tab === "posts" && (
          <>
            <div className="search-bar posts-filter-bar" style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
              <div style={{position: 'relative', flex: 2}}>
                <FaSearch style={{position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)'}} />
                <input className="admin-input" style={{paddingLeft: '40px'}} placeholder="搜索标题或内容..." value={postSearch} onChange={(e) => setPostSearch(e.target.value)} />
              </div>
              <select className="admin-input" style={{flex: 1}} value={postTagFilter} onChange={(e) => setPostTagFilter(e.target.value)}>
                <option value="">所有标签</option>
                {tags.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
              <select className="admin-input" style={{flex: 1}} value={postSortBy} onChange={(e) => setPostSortBy(e.target.value)}>
                <option value="created_at">按发布时间</option>
                <option value="view_count">按阅读量</option>
                <option value="like_count">按点赞数</option>
              </select>
              <button 
                className={`tag-btn ${showDeletedPosts ? 'danger' : ''}`} 
                onClick={() => setShowDeletedPosts(!showDeletedPosts)}
                style={{ whiteSpace: 'nowrap' }}
              >
                {showDeletedPosts ? "查看已发布" : "回收站"}
              </button>
            </div>
            <div className="admin-table">
              {posts.map((post) => (
                <div key={post.id} className="admin-row">
                  <div className="row-main">
                    {editingId === post.id ? (
                      <div className="edit-mode" style={{ width: '100%' }}>
                        <input className="admin-input" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                        <input className="admin-input" style={{ marginTop: '10px' }} placeholder="slug（留空则按标题自动生成）" value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} />
                        <div className="published-at-field">
                          <label>
                            <FaClock size={11} /> 页面显示的发布时间
                            <input
                              type="datetime-local"
                              className="admin-input"
                              value={editForm.publishedAt}
                              onChange={(e) => setEditForm({ ...editForm, publishedAt: e.target.value })}
                            />
                          </label>
                          <span className="muted published-at-hint">
                            留空 = 使用上传时间（{post.uploaded_at ? new Date(post.uploaded_at).toLocaleString() : new Date(post.created_at).toLocaleString()}）
                          </span>
                        </div>
                        <div className="tag-flex" style={{margin: '10px 0'}}>
                          {tags.map(t => (
                            <button key={t.id} className={`tag-btn ${editForm.tags.includes(t.name) ? 'selected' : ''}`} onClick={() => toggleTagSelection(t.name, true)}>{t.name}</button>
                          ))}
                        </div>
                        <div className="md-editor mini"><textarea value={editForm.content} onChange={(e) => setEditForm({ ...editForm, content: e.target.value })} /></div>
                        <div className="edit-actions"><button className="btn" onClick={() => saveEdit(post.id)}>保存修改</button><button className="btn ghost" onClick={() => setEditingId(null)}>取消</button></div>
                      </div>
                    ) : (
                      <>
                        <div className="row-info">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong
                              style={{ fontSize: '1.1rem', cursor: 'pointer' }}
                              title="在新标签页打开"
                              onClick={() => window.open(`${SITE_URL}/blog/${post.slug || post.id}`, "_blank")}
                            >
                              {post.title}
                            </strong>
                            {post.slug && <span className="muted" style={{ fontSize: '0.8rem' }}>/ {post.slug}</span>}
                            {post.is_visible === 0 && <span className="badge danger" style={{ background: 'var(--danger)', fontSize: '0.7rem' }}>已隐藏</span>}
                          </div>
                          <span className="muted">
                            {new Date(post.created_at).toLocaleString()} · 👁️ {post.view_count} · 🏷️ {post.tags || "无标签"}
                            {post.published_at ? ` · 上传于 ${new Date(post.uploaded_at || post.created_at).toLocaleString()}` : ""}
                          </span>                        </div>
                        <div className="row-actions">
                          {!showDeletedPosts && (
                            <button className="icon-btn" onClick={() => openRevisionModal(post)} title="版本时光机">
                              <FaHistory />
                            </button>
                          )}
                          {showDeletedPosts ? (
                            <button className="icon-btn" onClick={() => restorePost(post.id)} title="从回收站恢复">
                              <FaUndo />
                            </button>
                          ) : (
                            <>
                              <button className={`icon-btn ${post.is_visible === 0 ? 'warning' : ''}`} onClick={() => togglePostVisibility(post)} title={post.is_visible === 1 ? "隐藏" : "公开"}>
                                {post.is_visible === 1 ? <FaEye /> : <FaEyeSlash />}
                              </button>
                              <button className="icon-btn" onClick={() => {
                                setEditingId(post.id);
                                setEditForm({
                                  title: post.title,
                                  slug: post.slug || "",
                                  content: post.content,
                                  tags: post.tags ? post.tags.split(',') : [],
                                  publishedAt: toDatetimeLocalValue(post.published_at),
                                });
                              }}><FaEdit /></button>
                            </>
                          )}
                          <button className="icon-btn danger" onClick={async () => {
                            if(confirm(showDeletedPosts ? "彻底删除此文章？此操作不可逆！" : "确定将文章移入回收站？")) { 
                              await api.deleteAdminPost(post.id); 
                              fetchData("posts"); 
                            }
                          }}><FaTrash /></button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- 文章投稿 (新分离页面) --- */}
        {tab === "publish" && (
          <div className="card full-publisher">
            <div className="publisher-section">
              <input className="admin-input" style={{ fontSize: '1.2rem', fontWeight: 'bold' }} placeholder="请输入文章标题..." value={newPost.title} onChange={(e) => setNewPost({ ...newPost, title: e.target.value })} />
              <input className="admin-input" style={{ marginTop: '12px' }} placeholder="可选：自定义 slug（留空则按标题自动生成）" value={newPost.slug} onChange={(e) => setNewPost({ ...newPost, slug: e.target.value })} />
              <div className="published-at-field">
                <label>
                  <FaClock size={11} /> 页面显示的发布时间（留空 = 使用上传时间）
                  <input
                    type="datetime-local"
                    className="admin-input"
                    value={newPost.publishedAt}
                    onChange={(e) => setNewPost({ ...newPost, publishedAt: e.target.value })}
                  />
                </label>
                <span className="muted published-at-hint">不填就是现在；想「装成旧文」或置顶时改这里。</span>
              </div>
              <div className="tag-selector-admin" style={{ marginTop: '15px' }}>
                <p className="muted" style={{ marginBottom: '10px', fontSize: '0.9rem' }}>选择分类标签：</p>
                <div className="tag-flex">
                  {tags.map(t => (
                    <button key={t.id} className={`tag-btn ${newPost.tags.includes(t.name) ? 'selected' : ''}`} onClick={() => toggleTagSelection(t.name)}>{t.name}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className={`unified-dropzone-compact ${mdFile ? 'active' : ''}`} onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
              <div className="drop-hint">
                <FaFileUpload />
                <span>{mdFile ? `博文已加载: ${mdFile.name}` : "拖拽 .md 文件或图片到此处"}</span>
              </div>
            </div>
            {images.length > 0 && (
              <div className="attachments-preview">
                {images.map((img, i) => (
                  <div key={i} className="thumb-card">
                    <AttachmentPreview file={img} />
                    <div className="thumb-info"><span>{img.name}</span><FaTrash onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))} /></div>
                  </div>
                ))}
              </div>
            )}
            <div className="md-editor">
              <textarea placeholder="编辑 Markdown 内容..." value={newPost.content} onChange={(e) => setNewPost({ ...newPost, content: e.target.value })} />
              <div className="preview-pane"><ReactMarkdown remarkPlugins={[remarkGfm]}>{newPost.content}</ReactMarkdown></div>
            </div>
            <button className="btn primary large-publish" style={{ width: '100%' }} onClick={handleFullUpload} disabled={uploading || !newPost.title || !newPost.content}>
              {uploading ? "发布中..." : <><FaPaperPlane /> 立即发布文章</>}
            </button>
          </div>
        )}

        {/* --- 账号管理 --- */}
        {tab === "users" && (
          <>
            <div className="search-bar"><input className="admin-input" placeholder="搜索昵称或邮箱..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
            <div className="admin-table">
              {filteredUsers.map((u) => (
                <div key={u.id} className="admin-row">
                  <div className="row-main">
                    <div className="row-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' }}>
                      <UserAvatar avatar={u.avatar} size={50} />
                      <div>
                        <strong style={{fontSize: '1.1rem'}}>{u.nickname}</strong>
                        <div className="muted" style={{ fontSize: '0.85rem' }}>{u.email} · <FaClock size={10}/> 注册于 {new Date(u.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="row-actions">
                      <button className="icon-btn" onClick={() => openHistoryModal(u)} title="查看修改历史">
                        <FaHistory />
                      </button>
                      {u.id !== user.id && (
                        <>
                          <button className={`btn ${u.is_banned === 1 ? 'ghost' : 'danger'}`} onClick={async () => {
                            await api.toggleUserBan(u.id); fetchData("users");
                          }}>{u.is_banned === 1 ? '解除封禁' : '封禁账号'}</button>
                          <button className="icon-btn danger" onClick={() => { if(confirm(`确定删除用户 ${u.nickname}？`)) api.deleteAdminUser(u.id).then(() => fetchData("users")) }}><FaTrash /></button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- 历史记录弹窗 --- */}
        {showUserHistoryModal && selectedUser && (
          <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
            zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '600px', margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0 }}>{selectedUser.nickname} 的修改历史</h3>
                <button className="icon-btn" onClick={() => setShowUserHistoryModal(false)}>&times;</button>
              </div>
              
              <div className="tab-flex" style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button 
                  className={`tag-btn ${userHistoryType === 'nickname' ? 'selected' : ''}`}
                  onClick={() => fetchUserHistory(selectedUser.id, 'nickname')}
                >昵称历史</button>
                <button 
                  className={`tag-btn ${userHistoryType === 'email' ? 'selected' : ''}`}
                  onClick={() => fetchUserHistory(selectedUser.id, 'email')}
                >邮箱历史</button>
                <button 
                  className={`tag-btn ${userHistoryType === 'avatar' ? 'selected' : ''}`}
                  onClick={() => fetchUserHistory(selectedUser.id, 'avatar')}
                >头像历史</button>
              </div>

              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {(userHistory[userHistoryType] || []).length > 0 ? (
                  (userHistory[userHistoryType] || []).map(h => (
                    <div key={h.id} style={{ 
                      padding: '12px', borderBottom: '1px solid var(--glass-border)',
                      display: 'flex', flexDirection: 'column', gap: '5px'
                    }}>
                      <span className="muted" style={{ fontSize: '0.8rem' }}>{new Date(h.created_at).toLocaleString()}</span>
                      {userHistoryType === 'avatar' ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginTop: '10px' }}>
                          <div style={{ textAlign: 'center' }}>
                            <div className="muted" style={{ fontSize: '0.8rem', marginBottom: '5px' }}>旧头像</div>
                            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--input-bg)', overflow: 'hidden' }}>
                              {h.old_value ? <img src={`${API_BASE}${h.old_value}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <FaUser style={{ margin: '20px', color: 'var(--text-muted)' }}/>}
                            </div>
                          </div>
                          <span style={{ color: 'var(--text-muted)', fontSize: '1.5rem' }}>&rarr;</span>
                          <div style={{ textAlign: 'center' }}>
                            <div className="muted" style={{ fontSize: '0.8rem', marginBottom: '5px' }}>新头像</div>
                            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--input-bg)', overflow: 'hidden', border: '2px solid var(--accent)' }}>
                              {h.new_value ? <img src={`${API_BASE}${h.new_value}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <FaUser style={{ margin: '20px', color: 'var(--text-muted)' }}/>}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontWeight: 600 }}>
                          <span style={{ textDecoration: 'line-through', color: 'var(--muted)', marginRight: '10px' }}>{h.old_value}</span>
                          <span style={{ color: 'var(--accent)' }}>&rarr; {h.new_value}</span>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px' }} className="muted">暂无记录</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- 版本时光机弹窗 --- */}
        {showRevisionModal && selectedPostForRevision && (
          <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
            zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px'
          }}>
            <div className="card" style={{ width: '95%', maxWidth: '1400px', height: '90vh', margin: 0, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexShrink: 0 }}>
                <div>
                  <h3 style={{ margin: 0 }}>《{selectedPostForRevision.title}》 版本时光机</h3>
                  <p className="muted" style={{ fontSize: '0.9rem' }}>选择历史版本与当前内容进行双栏对比</p>
                </div>
                <button className="icon-btn" style={{ fontSize: '1.5rem' }} onClick={() => setShowRevisionModal(false)}>&times;</button>
              </div>
              
              <div style={{ display: 'flex', gap: '20px', flex: 1, minHeight: 0 }}>
                {/* 版本列表 */}
                <div style={{ width: '300px', borderRight: '1px solid var(--glass-border)', overflowY: 'auto', paddingRight: '15px' }}>
                  <div 
                    className={`revision-item ${!selectedRevision ? 'active' : ''}`}
                    onClick={() => setSelectedRevision(null)}
                    style={{ 
                      padding: '12px', borderRadius: '8px', cursor: 'pointer', marginBottom: '10px',
                      background: !selectedRevision ? 'var(--accent)' : 'var(--input-bg)',
                      color: !selectedRevision ? '#fff' : 'inherit'
                    }}
                  >
                    <strong>当前最新版本</strong>
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>实时编辑中的内容</div>
                  </div>
                  {revisions.map((rev, index) => (
                    <div 
                      key={rev.id} 
                      className={`revision-item ${selectedRevision?.id === rev.id ? 'active' : ''}`}
                      onClick={() => setSelectedRevision(rev)}
                      style={{ 
                        padding: '12px', borderRadius: '8px', cursor: 'pointer', marginBottom: '10px',
                        background: selectedRevision?.id === rev.id ? 'var(--accent)' : 'var(--input-bg)',
                        color: selectedRevision?.id === rev.id ? '#fff' : 'inherit',
                        borderLeft: '4px solid transparent'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>修订版本 #{revisions.length - index}</strong>
                        {selectedRevision?.id === rev.id && <FaChevronRight />}
                      </div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{new Date(rev.created_at).toLocaleString()}</div>
                      {rev.revision_note && <div style={{ fontSize: '0.8rem', marginTop: '5px', fontStyle: 'italic' }}>"{rev.revision_note}"</div>}
                    </div>
                  ))}
                </div>

                {/* 对比区域 */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--input-bg)', borderRadius: '12px', overflow: 'hidden' }}>
                  {!selectedRevision ? (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '20px' }}>
                      <FaHistory size={50} className="muted" />
                      <p className="muted">请在左侧选择一个历史版本进行对比</p>
                    </div>
                  ) : (
                    <>
                      <div style={{ padding: '15px', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>对比视图：左侧 (历史) vs 右侧 (当前)</span>
                        <button className="btn primary small" onClick={() => handleRestoreRevision(selectedRevision.id)}>
                          <FaUndo /> 恢复此版本内容
                        </button>
                      </div>
                      <div style={{ flex: 1, overflowY: 'auto', background: theme === 'dark' ? '#1e1e1e' : '#fff' }}>
                        <ReactDiffViewer 
                          oldValue={selectedRevision.content} 
                          newValue={selectedPostForRevision.content} 
                          splitView={true}
                          useDarkTheme={theme === 'dark'}
                          leftTitle="历史版本"
                          rightTitle="当前内容"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- 评论管理 --- */}
        {tab === "comments" && (
          <>
            <div className="search-bar"><input className="admin-input" placeholder="搜索评论内容..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
            <div className="admin-table">
              {filteredComments.map((comment) => (
                <div key={comment.id} className="admin-row">
                  <div className="row-main">
                    <div className="row-info" style={{flex: 1}}>
                      <div style={{marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px'}}>
                        <UserAvatar avatar={comment.author?.avatar} size={36} />
                        <strong>{comment.author.nickname}</strong> 
                        <span className="muted"> 评论于 《{comment.post_title}》</span>
                        <span className="muted"><FaClock size={12}/> {new Date(comment.created_at).toLocaleString()}</span>
                        {comment.is_visible === 0 && <span className="badge danger">已隐藏</span>}
                      </div>
                      <p
                        style={{
                          background: 'var(--input-bg)',
                          padding: '12px',
                          borderRadius: '8px',
                          opacity: comment.is_visible === 0 ? 0.6 : 1,
                          cursor: 'pointer'
                        }}
                        title="在新标签页打开"
                        onClick={() => window.open(`${SITE_URL}/blog/${comment.post_id}#comment-${comment.id}`, "_blank")}
                      >
                        {comment.content}
                      </p>
                    </div>
                    <div className="row-actions" style={{marginLeft: '20px', display: 'flex', gap: '10px'}}>
                      <button
                        className={`icon-btn ${comment.is_visible === 0 ? 'warning' : ''}`}
                        onClick={() => setCommentVisibility(comment.id, 0)}
                        title="隐藏"
                      >
                        <FaEyeSlash />
                      </button>
                      <button
                        className="icon-btn"
                        onClick={() => setCommentVisibility(comment.id, 1)}
                        title="可见"
                      >
                        <FaEye />
                      </button>
                      <button className="icon-btn danger" onClick={() => { if(confirm("彻底删除？")) api.deleteAdminComment(comment.id).then(() => fetchData("comments")) }}><FaTrash /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}



        {/* --- 联系消息 --- */}
        {tab === "contacts" && (
          <div className="admin-table">
            {contacts.map((contact) => (
              <div key={contact.id} className="admin-row">
                <div className="row-main">
                  <div className="row-info" style={{ flex: 1 }}>
                    <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <strong>{contact.nickname}</strong>
                      <span className="muted">{contact.email}</span>
                      <span className="muted"><FaClock size={12}/> {new Date(contact.created_at).toLocaleString()}</span>
                    </div>
                    <div style={{ background: 'var(--input-bg)', padding: '14px', borderRadius: '10px', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {contact.content}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {contacts.length === 0 && <div className="muted" style={{ textAlign: 'center', padding: '20px' }}>暂无联系消息</div>}
          </div>
        )}

                {/* --- 标签管理 --- */}
        {tab === "tags" && (
          <>
            <div className="card">
              <h3>新增标签</h3>
              <div style={{display: 'flex', gap: '10px'}}><input className="admin-input" placeholder="输入标签名..." value={newTagName} onChange={(e) => setNewTagName(e.target.value)} />
              <button className="btn" onClick={async () => { if(newTagName.trim()) { await api.createTag({ name: newTagName.trim() }); setNewTagName(""); fetchData("tags"); }}}><FaPlus /> 添加</button></div>
            </div>
            <div className="search-bar"><input className="admin-input" placeholder="搜索标签..." value={tagSearch} onChange={(e) => setTagSearch(e.target.value)} /></div>
            <div className="admin-table">
              {filteredTags.map(tag => (
                <div key={tag.id} className="admin-row">
                  <div className="row-main">
                    <div className="row-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{tag.name}</strong>
                        {tag.is_visible === 0 && <span className="badge danger">已软删除</span>}
                      </div>
                      <span className="muted"><FaClock size={12}/> 创建于 {new Date(tag.created_at).toLocaleString()}</span>
                    </div>
                    <div className="row-actions">
                      <button className={`icon-btn ${tag.is_visible === 0 ? 'warning' : ''}`} onClick={() => toggleTagVisibility(tag)} title={tag.is_visible === 1 ? "软删除" : "恢复"}>
                        {tag.is_visible === 1 ? <FaEye /> : <FaEyeSlash />}
                      </button>
                      <button className="icon-btn danger" onClick={async () => { if(confirm("彻底物理删除？")) { await api.deleteTag(tag.id); fetchData("tags"); }}}><FaTrash /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- 关于管理 --- */}
        {tab === "about" && (
          <>
            <div className="card">
              <h3>编辑“关于”页</h3>
              <div className="md-editor" style={{height: '500px'}}>
                <textarea value={newAbout} onChange={(e) => setNewAbout(e.target.value)} />
                <div className="preview-pane"><ReactMarkdown remarkPlugins={[remarkGfm]}>{newAbout}</ReactMarkdown></div>
              </div>
              <button className="btn" onClick={handleUpdateAbout}><FaSync /> 立即发布</button>
            </div>

            <div className="card" style={{ marginTop: '30px' }}>
              <h3>历史版本</h3>
              <div className="admin-table">
                {aboutHistory.map((h, i) => (
                  <div key={h.id} className="admin-row">
                    <div className="row-main">
                      <div className="row-info">
                        <strong>版本 #{aboutHistory.length - i}</strong>
                        <span className="muted"> 创建于 {new Date(h.created_at).toLocaleString()}</span>
                      </div>
                      <div className="row-actions">
                        <button className="btn ghost small" onClick={() => setNewAbout(h.content)}>查看/编辑</button>
                        <button className="icon-btn danger" onClick={async () => {
                          if (confirm("确定删除此历史版本？")) {
                            await api.deleteAboutVersion(h.id);
                            fetchData("about");
                          }
                        }}><FaTrash /></button>
                      </div>
                    </div>
                  </div>
                ))}
                {aboutHistory.length === 0 && <div className="muted" style={{ textAlign: 'center', padding: '20px' }}>暂无历史记录</div>}
              </div>
            </div>
          </>
        )}

        {/* --- 系统维护 --- */}
        {tab === "system" && (
          <section className="panel">
            <div className="card">
              <h3>API 资产清单</h3>
              <div className="api-route-list" style={{ maxHeight: '300px', overflowY: 'auto', background: 'var(--input-bg)', borderRadius: '12px' }}>
                <table style={{ width: '100%', fontSize: '0.8rem' }}>
                  <thead><tr style={{ textAlign: 'left' }}><th style={{ padding: '10px' }}>路径</th><th style={{ padding: '10px' }}>方法</th></tr></thead>
                  <tbody>{apiRoutes.map((route, i) => (
                    <tr key={i}><td style={{ padding: '8px', color: 'var(--accent)' }}>{route.path}</td><td style={{ padding: '8px' }}>{route.methods.join(', ')}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <button className="btn warning" onClick={handleCleanupImages}><FaTrash /> 清理孤儿图片</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
