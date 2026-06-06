# 📊 成绩拆分计算器

教师成绩小分拆分辅助工具。根据学生总成绩和自定义评分规则，自动生成各小分项的合理分数。

## 功能

- 📋 从 Excel 复制表格粘贴导入学生成绩
- ⚙️ 自定义小分规则（名称、满分、权重比例）
- 🎲 智能生成小分（候选生成 + 多维评分算法）
- ✏️ 支持手动编辑生成的小分
- 📥 导出 Excel (.xlsx) 或复制 TSV 到剪贴板
- 🔒 纯前端，数据不上传服务器

## 统一计算公式

```
总分 = round( Σ( 小分 × 比例 ) )
```

- 普通相加：将所有比例设为 1
- 按比例折算：调整各项比例（如 2、1.5、0.5）

## 本地运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 浏览器打开 http://localhost:5173
```

## 打包

```bash
npm run build
```

打包产物在 `dist/` 目录，为纯静态文件。

## 本地预览打包结果

```bash
npm run preview
```

浏览器打开 http://localhost:4173 查看。

## Vercel 部署

### 方式一：通过 GitHub（推荐）

1. 将项目推送到 GitHub 仓库
2. 登录 [vercel.com](https://vercel.com)（支持 GitHub / GitLab / 邮箱注册）
3. 点击 **New Project** → 导入 GitHub 仓库
4. Vercel 会自动检测 Vite 项目，确认以下配置：

| 配置项 | 值 |
|--------|-----|
| Framework Preset | **Vite** |
| Build Command | `npm run build` |
| Output Directory | `dist` |

5. 点击 **Deploy**，等待完成即可获得公开网址

### 方式二：通过 Vercel CLI

```bash
# 安装 Vercel CLI
npm i -g vercel

# 在项目目录下运行
vercel

# 按提示登录并确认配置即可
```

## Netlify 部署

### 方式一：拖拽部署（最简单）

1. 运行 `npm run build` 生成 `dist` 文件夹
2. 浏览器打开 [app.netlify.com/drop](https://app.netlify.com/drop)
3. 将 `dist` 文件夹拖入页面
4. 自动部署，获得公开网址

### 方式二：通过 Git

1. 将项目推送到 GitHub
2. 登录 [netlify.com](https://netlify.com)
3. 点击 **Add new site** → **Import an existing project**
4. 选择 GitHub 仓库
5. 确认配置：

| 配置项 | 值 |
|--------|-----|
| Build Command | `npm run build` |
| Publish Directory | `dist` |

6. 点击 **Deploy site**

## 技术栈

- React 18 + TypeScript
- Vite 5
- SheetJS (xlsx) — Excel 导出

## 数据隐私说明

> ⚠️ **本工具为纯前端应用。**
>
> Excel 解析、成绩计算、结果导出等所有操作均在**用户浏览器本地**完成。
>
> **本工具不会主动上传学生姓名、学号、成绩或 Excel 文件到任何服务器、API 或第三方服务。**
>
> 唯一使用的外部库 SheetJS (xlsx) 也仅在浏览器本地运行，不发送任何网络请求。
>
> 导出 Excel 和复制 TSV 功能均为本地操作，不经过网络。
