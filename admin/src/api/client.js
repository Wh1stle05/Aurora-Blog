const API_BASE = import.meta.env.VITE_API_BASE || "";

export const tokenStore = {
  get() {
    return localStorage.getItem("admin_token");
  },
  set(token) {
    localStorage.setItem("admin_token", token);
  },
  clear() {
    localStorage.removeItem("admin_token");
  }
};

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const token = tokenStore.get();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const message = data.detail || data.message || "请求失败";
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  login: (payload) => request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/api/auth/me"),
  listAdminPosts: ({ skip, limit, search, tag, sort_by, show_deleted }) => {
    let url = `/api/admin/posts?skip=${skip}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (tag) url += `&tag=${encodeURIComponent(tag)}`;
    if (sort_by) url += `&sort_by=${sort_by}`;
    if (show_deleted) url += `&show_deleted=true`;
    return request(url);
  },
  updateAdminPost: (id, payload) => request(`/api/admin/posts/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteAdminPost: (id) => request(`/api/admin/posts/${id}`, { method: "DELETE" }),
  restoreAdminPost: (id) => request(`/api/admin/posts/${id}/restore`, { method: "POST" }),
  getPostRevisions: (id) => request(`/api/admin/posts/${id}/revisions`),
  restorePostVersion: (revisionId) => request(`/api/admin/revisions/${revisionId}/restore`, { method: "POST" }),
  listAdminContacts: ({ skip, limit }) => request(`/api/admin/contacts?skip=${skip}&limit=${limit}`),
  listAdminComments: ({ skip, limit }) => request(`/api/admin/comments?skip=${skip}&limit=${limit}`),
  deleteAdminComment: (id) => request(`/api/admin/comments/${id}`, { method: "DELETE" }),
  toggleCommentVisibility: (id) => request(`/api/admin/comments/${id}/toggle_visibility`, { method: "POST" }),
  setCommentVisibility: (id, is_visible) =>
    request(`/api/admin/comments/${id}/toggle_visibility`, {
      method: "POST",
      body: JSON.stringify({ is_visible })
    }),
  listAdminUsers: ({ skip, limit }) => request(`/api/admin/users?skip=${skip}&limit=${limit}`),
  getUserNicknameHistory: (id) => request(`/api/admin/users/${id}/history/nickname`),
  getUserEmailHistory: (id) => request(`/api/admin/users/${id}/history/email`),
  getUserAvatarHistory: (id) => request(`/api/admin/users/${id}/history/avatar`),
  deleteAdminUser: (id) => request(`/api/admin/users/${id}`, { method: "DELETE" }),
  toggleUserBan: (id) => request(`/api/admin/users/${id}/toggle_ban`, { method: "POST" }),
  
  // 关于页管理
  getAboutHistory: () => request("/api/about/history"),
  updateAbout: (payload) => request("/api/about", { method: "POST", body: JSON.stringify(payload) }),
  deleteAboutVersion: (id) => request(`/api/about/${id}`, { method: "DELETE" }),

  // 标签管理
  listTags: () => request("/api/tags"),
  createTag: (payload) => request("/api/tags", { method: "POST", body: JSON.stringify(payload) }),
  deleteTag: (id) => request(`/api/tags/${id}`, { method: "DELETE" }),
  toggleTagVisibility: (id) => request(`/api/admin/tags/${id}/toggle_visibility`, { method: "POST" }),

  // 系统维护
  cleanupOrphanedImages: () => request("/api/admin/system/cleanup-images", { method: "POST" }),
  getApiRoutes: () => request("/api/system/routes"),

  // 用户操作
  deleteMyComment: (id) => request(`/api/posts/comments/${id}`, { method: "DELETE" }),
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const token = tokenStore.get();
    const res = await fetch(`${API_BASE}/api/auth/avatar`, {
      method: "POST",
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: formData
    });
    if (!res.ok) throw new Error("头像上传失败");
    return res.json();
  },


  // 全量上传 (.md + 图片)
  uploadFullPost: async (formData) => {
    const token = tokenStore.get();
    const res = await fetch(`${API_BASE}/api/admin/posts/upload-full`, {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
        // 注意：上传 FormData 时不要手动设置 Content-Type，让浏览器自动处理 boundary
      },
      body: formData
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || "上传失败");
    }
    return res.json();
  }
};
