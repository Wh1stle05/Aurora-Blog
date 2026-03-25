# 发布运维文档

## 生产架构

- 主站：Vercel 托管，代码目录 `frontend/`
- 管理后台：Vercel 托管，代码目录 `admin/`
- 后端：服务器 Docker 部署，代码目录 `backend/`
- 图片：Cloudflare R2，自定义域 `https://cdn.aurorablog.me`

## 主站发布

主站不再依赖 Vercel 直接构建 Puppeteer prerender。正式发布链路是：

1. 推送到本仓库 `master`
2. GitHub Actions 运行 `.github/workflows/frontend-prerender-deploy.yml`
3. workflow 在 `frontend/` 下完成测试、prerender 构建和产物校验
4. workflow 使用 `vercel deploy --prebuilt --prod` 部署 `frontend/` 的预构建产物

### GitHub Secrets

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

### GitHub Variables

- `VITE_API_BASE=https://api.aurorablog.me`
- `VITE_SITE_URL=https://aurorablog.me`
- `VITE_ASSET_CDN_BASE=https://cdn.aurorablog.me`
- `VITE_TURNSTILE_SITE_KEY=你的 Turnstile site key`
- `VITE_SITE_LAUNCH_DATE=2026-03-22`

### 主站本地验证

```bash
cd frontend
npm run test:seo
npm run build
npm run verify:prerender
```

### Vercel 项目配置

- Framework Preset：`Vite`
- Root Directory：`frontend`
- Build Command：留空
- Output Directory：留空
- 以 GitHub Actions 的 `vercel deploy --prebuilt` 结果为准

## 管理后台发布

管理后台仍使用 Vercel 直接构建。

### Vercel 配置

- Framework Preset：`Vite`
- Root Directory：`admin`
- Output Directory：`dist`

### 环境变量

```env
VITE_API_BASE=https://api.aurorablog.me
VITE_SITE_URL=https://aurorablog.me
VITE_ASSET_CDN_BASE=https://cdn.aurorablog.me
VITE_TURNSTILE_SITE_KEY=你的 Turnstile site key
```

## 后端发布

后端使用发布分支 `releasev1.0.x` 部署到服务器。

### 服务器更新

```bash
cd ~/Aurora-blog-backend
git fetch origin
git checkout releasev1.0.x
git reset --hard origin/releasev1.0.x
bash scripts/start.sh
```

### 关键环境变量

```env
DATABASE_URL=...
JWT_SECRET=...
JWT_EXPIRES_MINUTES=15
ADMIN_EMAILS=...
TURNSTILE_SECRET_KEY=...
R2_ENDPOINT=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=...
R2_PUBLIC_BASE_URL=https://cdn.aurorablog.me
FRONTEND_REVALIDATE_URL=https://aurorablog.me/api/revalidate
FRONTEND_REVALIDATE_SECRET=...
```

### 后端验证

```bash
curl https://api.aurorablog.me/
curl https://api.aurorablog.me/api/system/routes
```

## 发布后回归检查

### 主站

- 首页可访问
- 博客详情页 HTML 源码包含正文
- `robots.txt` 和 `sitemap.xml` 可访问
- 联系页和评论的人机验证可弹出

### 管理后台

- 登录正常
- 文章发布/删除正常
- 联系消息页面可查看列表

### 后端

- `/api/system/routes` 正常
- 发布/删除文章后主站可同步
- 联系和评论接口校验 Turnstile 正常
