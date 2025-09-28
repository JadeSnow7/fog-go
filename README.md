# 迷雾围棋 (Fog of Go)

一个创新的围棋游戏，结合了传统围棋规则与"战争迷雾"机制，为玩家带来全新的策略体验。

## 游戏特色

- **战争迷雾机制**: 玩家只能看到自己棋子周围的有限区域
- **策略探测**: 通过落子和探测器逐步揭示棋盘信息
- **视野系统**: 每个棋子提供视野半径，增加策略深度
- **传统围棋规则**: 保持围棋的核心玩法和计分方式

## 项目结构

```
FogOfGo/
├── client/          # 前端React应用
├── server/          # 后端Node.js服务
├── docs/           # 项目文档
└── README.md       # 项目说明
```

## 开发计划

1. 实现基础围棋逻辑
2. 创建棋盘渲染组件
3. 实现迷雾系统
4. 添加多人对战功能
5. 优化用户体验

## 技术栈

- **前端**: React + Canvas/SVG
- **后端**: Node.js + Express + Socket.io
- **数据库**: MongoDB (可选)

## 快速开始

### 前端开发
```bash
cd client
npm install
npm start
```

### 后端开发
```bash
cd server
npm install
npm run dev
```

## 许可证

MIT License
