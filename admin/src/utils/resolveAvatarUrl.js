const API_BASE = import.meta.env.VITE_API_BASE || "";
const CDN_BASE = import.meta.env.VITE_ASSET_CDN_BASE || "";

export function resolveAvatarUrl(avatar) {
  if (!avatar) return null;
  if (avatar.startsWith("http://") || avatar.startsWith("https://")) return avatar;
  if (avatar.startsWith("/")) return `${API_BASE}${avatar}`;
  if (!CDN_BASE) return avatar;
  return `${CDN_BASE.replace(/\/$/, "")}/${avatar}`;
}
