# 部署

## Cloudflare Pages

### 配置步骤

1. 登录 Cloudflare 控制台
2. 创建新的 Pages 项目
3. 连接 GitHub 仓库
4. 配置构建命令：

```
pnpm install && pnpm build
```

5. 配置环境变量：

| 变量名 | 值 |
|--------|-----|
| `NODE_VERSION` | 20 |
| `PNPM_VERSION` | 8 |

6. 部署分支选择 `main` 或 `master`

### 高级配置

在项目根目录创建 `_routes.json` 文件：

```json
{
  "version": 1,
  "include": ["/*"],
  "exclude": ["/admin/*"]
}
```

## Vercel

### 配置步骤

1. 登录 Vercel 控制台
2. 导入 GitHub 仓库
3. 配置构建命令：

```
pnpm install && pnpm build
```

4. 配置输出目录为 `dist`

### 环境变量

在 Vercel 控制台添加必要的环境变量。

## Netlify

### 配置步骤

1. 登录 Netlify 控制台
2. 连接 GitHub 仓库
3. 配置构建命令：

```
pnpm install && pnpm build
```

4. 配置发布目录为 `dist`

### 重写规则

创建 `_redirects` 文件：

```
/*    /index.html   200
```

## GitHub Pages

### 配置步骤

1. 创建 `.github/workflows/deploy.yml`
2. 配置 GitHub Actions：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install -g pnpm
      - run: pnpm install
      - run: pnpm build
      - uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

## 服务器部署

在服务器上运行 `pnpm build`，使用 Nginx 发布生成的 `dist/` 目录。生产构建会过滤草稿。

### Nginx 配置

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/mizuki/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|webp)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 从 PM2 开发服务迁移

如果之前使用 PM2 运行 `pnpm dev`，切换到上述 Nginx 配置后，执行 `pm2 delete mizuki` 停止并移除旧进程，并更新已保存的 PM2 进程列表，避免重启后恢复旧服务。

`pnpm start` 和 `pnpm preview` 都用于在本地预览已构建的 `dist/`。开发服务 `pnpm dev` 会展示草稿，默认仅监听 `127.0.0.1:3000`。远程查看草稿时，请使用 SSH 隧道或具有身份验证的私有访问方式。

## Docker 部署

### Dockerfile

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm
RUN pnpm install

COPY . .
RUN pnpm build

EXPOSE 4321

CMD ["pnpm", "preview", "--host", "0.0.0.0"]
```

### 运行命令

```bash
docker build -t mizuki .
docker run -p 4321:4321 mizuki
```

## 环境变量

### 必需变量

| 变量 | 说明 | 示例 |
|------|------|------|
| `PUBLIC_BASE_URL` | 网站基础 URL | `https://example.com` |

### 可选变量

| 变量 | 说明 |
|------|------|
| `PUBLIC_GA_ID` | Google Analytics ID |
| `PUBLIC_GTM_ID` | Google Tag Manager ID |
| `CONTENT_REPO` | 内容仓库地址 |
| `CONTENT_BRANCH` | 内容分支 |
