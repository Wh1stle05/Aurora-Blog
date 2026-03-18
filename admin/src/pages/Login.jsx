import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, tokenStore } from "../api/client.js";
import TurnstileWidget from "../components/TurnstileWidget.jsx";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [status, setStatus] = useState(null);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!turnstileToken) {
      setStatus("请完成人机验证");
      return;
    }
    try {
      const data = await api.login({ ...form, turnstile_token: turnstileToken });
      tokenStore.set(data.access_token);
      // Verify admin permission before entering dashboard
      await api.listAdminUsers({ skip: 0, limit: 1 });
      onLogin(data.user);
      setStatus("登录成功，正在进入后台...");
      navigate("/", { replace: true });
    } catch (err) {
      tokenStore.clear();
      setTurnstileToken("");
      setStatus(err.message);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>博客后台管理</h1>
        <p className="muted">仅管理员账号可登录</p>
        <form onSubmit={submit} className="form">
          <label>
            邮箱
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label>
            密码
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
          <TurnstileWidget
            siteKey={TURNSTILE_SITE_KEY}
            onVerify={setTurnstileToken}
            onExpire={() => {
              setTurnstileToken("");
              setStatus("验证已过期，请重新验证");
            }}
            onError={() => {
              setTurnstileToken("");
              setStatus("验证服务不可用，请稍后再试");
            }}
          />
          <button className="btn" type="submit">登录</button>
          {status && <p className="status">{status}</p>}
        </form>
      </div>
    </div>
  );
}
