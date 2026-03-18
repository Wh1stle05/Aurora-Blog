import React, { useState } from "react";
import { FaUser } from "react-icons/fa";
import { resolveAvatarUrl } from "../utils/resolveAvatarUrl.js";

export default function UserAvatar({ avatar, size = 40, className = "", alt = "avatar" }) {
  const [failed, setFailed] = useState(false);
  const url = resolveAvatarUrl(avatar);
  const showImage = url && !failed;

  return (
    <div className={`admin-avatar ${className}`} style={{ width: size, height: size }}>
      {showImage ? (
        <img src={url} alt={alt} onError={() => setFailed(true)} />
      ) : (
        <div className="admin-avatar-fallback" aria-label="default-avatar">
          <FaUser />
        </div>
      )}
    </div>
  );
}
