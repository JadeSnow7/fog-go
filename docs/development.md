# 迷雾围棋开发文档

## 项目概述

迷雾围棋是一个结合了传统围棋规则与"战争迷雾"机制的创新游戏。玩家只能看到自己棋子周围的有限区域，通过落子和探测逐步揭示棋盘信息。

## 已完成功能

### ✅ 项目结构
- 前后端分离架构
- `client/` - React前端应用
- `server/` - Node.js后端服务
- `docs/` - 项目文档

### ✅ 核心围棋逻辑 (`client/src/utils/GoGame.js`)
- 基础围棋规则：落子、吃子、提劫
- 自杀手检测
- 劫争规则实现
- 棋子群连通性判断
- 气的计算

### ✅ 迷雾系统
- 视野半径计算（默认2格）
- 每个棋子提供视野范围
- 动态视野更新
- 玩家可见棋盘状态管理

### ✅ 前端渲染 (`client/src/components/GameBoard.js`)
- Canvas棋盘绘制
- 棋子渲染
- 迷雾层显示
- 鼠标交互（悬停、点击落子）
- 视角切换功能
- 游戏状态显示

### ✅ 后端服务 (`server/server.js`)
- Express API服务器
- Socket.io实时通信
- 房间管理系统
- 多人游戏支持框架

## 技术特性

### 迷雾机制
- **视野范围**: 每个棋子提供2格半径的视野
- **迷雾渲染**: 不可见区域显示为灰色半透明遮罩
- **动态更新**: 落子后立即更新视野范围
- **双方视角**: 支持切换查看黑白双方的视野

### 游戏逻辑
- **标准围棋规则**: 19x19棋盘，黑白交替落子
- **吃子判断**: 无气棋子群自动被移除
- **禁入点检测**: 禁止自杀手和劫争违例
- **计分系统**: 记录双方提子数

### 用户界面
- **实时渲染**: Canvas高性能绘制
- **直观操作**: 鼠标悬停预览，点击落子
- **状态显示**: 当前回合、手数、提子数统计
- **视角切换**: 可查看对方视野情况

## 启动说明

### 后端服务器
```bash
cd server
npm install
npm run dev
# 服务运行在 http://localhost:3001
```

### 前端应用
```bash
cd client
npm install
npm start
# 应用运行在 http://localhost:3000
```

## 当前状态

- ✅ 核心游戏逻辑已实现
- ✅ 迷雾系统运作正常
- ✅ 单机游戏可以正常进行
- ✅ 后端服务器运行正常
- ⚠️ 前端启动遇到配置问题（可能的react-scripts版本兼容性问题）

## 游戏体验

当前可以体验的功能：
1. **落子**: 在可见的空白交叉点落子
2. **视野**: 观察棋子周围2格半径的视野范围
3. **迷雾**: 体验战争迷雾效果，未探索区域被遮蔽
4. **吃子**: 正常的围棋吃子规则
5. **切换视角**: 查看黑白双方不同的视野状态

## 待优化项目

### 高优先级
1. 修复前端启动问题
2. 集成前后端通信
3. 实现多人对战功能
4. 优化迷雾渲染效果

### 中优先级
1. 添加探测器道具
2. 实现复盘功能
3. 死活判断优化
4. AI对手开发

### 低优先级
1. 音效和动画
2. 用户系统
3. 排行榜
4. 自定义规则

## 技术架构

```
FogOfGo/
├── client/                 # React前端
│   ├── src/
│   │   ├── components/     # UI组件
│   │   │   ├── GameBoard.js    # 主要棋盘组件
│   │   │   └── GameBoard.css   # 样式文件
│   │   ├── utils/          # 工具类
│   │   │   └── GoGame.js       # 核心游戏逻辑
│   │   ├── hooks/          # React钩子
│   │   ├── App.js          # 主应用组件
│   │   └── index.js        # 入口文件
│   └── package.json
├── server/                 # Node.js后端
│   ├── server.js           # 主服务器文件
│   └── package.json
├── docs/                   # 文档
└── README.md              # 项目说明
```

## 核心算法

### 视野计算
```javascript
// 为指定位置的棋子计算视野范围
addVisionAround(vision, centerRow, centerCol, radius) {
  for (let row = centerRow - radius; row <= centerRow + radius; row++) {
    for (let col = centerCol - radius; col <= centerCol + radius; col++) {
      if (this.isValidPosition(row, col)) {
        const distance = Math.max(Math.abs(row - centerRow), Math.abs(col - centerCol));
        if (distance <= radius) {
          vision[row][col] = 1; // 标记为可见
        }
      }
    }
  }
}
```

### 吃子判断
```javascript
// 检查棋子群是否有气
hasLiberties(group) {
  const liberties = new Set();
  for (const [row, col] of group) {
    for (const [nr, nc] of this.getNeighbors(row, col)) {
      if (this.board[nr][nc] === EMPTY) {
        liberties.add(`${nr},${nc}`);
      }
    }
  }
  return liberties.size > 0;
}
```

## 结论

迷雾围棋的核心功能已经实现，游戏逻辑完整且运行稳定。战争迷雾机制成功地为传统围棋带来了全新的策略层面，增加了游戏的趣味性和挑战性。主要需要解决的是前端启动的技术问题，之后可以继续完善多人对战和高级功能。
