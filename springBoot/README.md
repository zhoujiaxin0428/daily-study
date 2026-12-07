# DreamChaser · Spring Boot + Vue 3 全栈练习

包含后端服务与现代前端工作台两个子项目：

- `dream-chaser/`：Spring Boot 4 + MyBatis-Plus + MySQL + JWT 鉴权 + 乐观锁 / 悲观锁并发更新 + RBAC 管理员权限拦截
- `dream-chaser-frontend/`：Vue 3 + TypeScript + Vite + Pinia + Vue Router + Axios，统一入口按登录角色自动区分普通用户任务工作台（概览 / 全部任务 / 日历）与管理员后台（概览 / 成员管理 / 日历）

## 本地启动

### 1. 后端配置与启动
1. 复制 `dream-chaser/src/main/resources/application.properties.example` 为 `application.properties`，填入本地 MySQL 账号密码与 JWT 密钥。
2. 启动后端（默认监听 `8080`）：
   ```bash
   cd dream-chaser
   mvn spring-boot:run
   ```

### 2. 前端启动
```bash
cd dream-chaser-frontend
npm install
npm run dev
```
访问 `http://127.0.0.1:5173`。
