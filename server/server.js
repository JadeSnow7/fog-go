const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

// 游戏房间管理
const gameRooms = new Map();

// API路由
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: '迷雾围棋服务器运行正常' });
});

app.get('/api/rooms', (req, res) => {
  const rooms = Array.from(gameRooms.values()).map(room => ({
    id: room.id,
    name: room.name,
    players: room.players.length,
    maxPlayers: 2,
    status: room.status
  }));
  res.json(rooms);
});

// Socket.IO 连接处理
io.on('connection', (socket) => {
  console.log('用户连接:', socket.id);

  // 创建游戏房间
  socket.on('createRoom', (data) => {
    const roomId = uuidv4();
    const room = {
      id: roomId,
      name: data.roomName || `房间 ${roomId.substring(0, 6)}`,
      players: [{ id: socket.id, name: data.playerName || '玩家1', color: 'black' }],
      spectators: [],
      status: 'waiting', // waiting, playing, finished
      game: null,
      createdAt: new Date()
    };
    
    gameRooms.set(roomId, room);
    socket.join(roomId);
    socket.roomId = roomId;
    
    socket.emit('roomCreated', { roomId, room });
    console.log(`房间创建: ${roomId} by ${socket.id}`);
  });

  // 加入游戏房间
  socket.on('joinRoom', (data) => {
    const { roomId, playerName } = data;
    const room = gameRooms.get(roomId);
    
    if (!room) {
      socket.emit('error', { message: '房间不存在' });
      return;
    }
    
    if (room.players.length >= 2) {
      // 作为观众加入
      room.spectators.push({ id: socket.id, name: playerName || '观众' });
      socket.join(roomId);
      socket.roomId = roomId;
      socket.emit('joinedAsSpectator', { room });
    } else {
      // 作为玩家加入
      const color = room.players.length === 0 ? 'black' : 'white';
      room.players.push({ id: socket.id, name: playerName || `玩家${room.players.length + 1}`, color });
      socket.join(roomId);
      socket.roomId = roomId;
      
      if (room.players.length === 2) {
        room.status = 'ready';
      }
      
      io.to(roomId).emit('playerJoined', { room });
      console.log(`玩家加入房间: ${socket.id} -> ${roomId}`);
    }
  });

  // 开始游戏
  socket.on('startGame', () => {
    const roomId = socket.roomId;
    const room = gameRooms.get(roomId);
    
    if (!room || room.players.length < 2) {
      socket.emit('error', { message: '需要两名玩家才能开始游戏' });
      return;
    }
    
    // 初始化游戏状态
    room.game = {
      board: Array(19).fill(null).map(() => Array(19).fill(0)),
      currentPlayer: 1, // 1 = 黑子, 2 = 白子
      moveHistory: [],
      capturedStones: { 1: 0, 2: 0 },
      blackVision: Array(19).fill(null).map(() => Array(19).fill(0)),
      whiteVision: Array(19).fill(null).map(() => Array(19).fill(0))
    };
    
    room.status = 'playing';
    
    io.to(roomId).emit('gameStarted', { 
      room,
      gameState: room.game 
    });
    
    console.log(`游戏开始: ${roomId}`);
  });

  // 落子
  socket.on('makeMove', (data) => {
    const { row, col } = data;
    const roomId = socket.roomId;
    const room = gameRooms.get(roomId);
    
    if (!room || !room.game) {
      socket.emit('error', { message: '游戏未开始' });
      return;
    }
    
    const player = room.players.find(p => p.id === socket.id);
    if (!player) {
      socket.emit('error', { message: '您不是此游戏的玩家' });
      return;
    }
    
    const playerColor = player.color === 'black' ? 1 : 2;
    if (room.game.currentPlayer !== playerColor) {
      socket.emit('error', { message: '不是您的回合' });
      return;
    }
    
    // 检查位置是否为空
    if (room.game.board[row][col] !== 0) {
      socket.emit('error', { message: '此位置已有棋子' });
      return;
    }
    
    // 执行落子（这里需要实现完整的围棋规则，暂时简化）
    room.game.board[row][col] = playerColor;
    room.game.moveHistory.push({ row, col, player: playerColor, timestamp: new Date() });
    
    // 更新视野（简化版本）
    updateVision(room.game, row, col, playerColor);
    
    // 切换玩家
    room.game.currentPlayer = playerColor === 1 ? 2 : 1;
    
    // 广播游戏状态更新
    io.to(roomId).emit('gameStateUpdate', {
      move: { row, col, player: playerColor },
      gameState: room.game
    });
    
    console.log(`落子: ${socket.id} at (${row}, ${col})`);
  });

  // 断开连接
  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
    
    const roomId = socket.roomId;
    if (roomId) {
      const room = gameRooms.get(roomId);
      if (room) {
        // 移除玩家
        room.players = room.players.filter(p => p.id !== socket.id);
        room.spectators = room.spectators.filter(s => s.id !== socket.id);
        
        // 如果房间空了，删除房间
        if (room.players.length === 0 && room.spectators.length === 0) {
          gameRooms.delete(roomId);
          console.log(`房间删除: ${roomId}`);
        } else {
          // 通知其他玩家
          io.to(roomId).emit('playerLeft', { playerId: socket.id, room });
        }
      }
    }
  });
});

// 简化的视野更新函数
function updateVision(game, row, col, player) {
  const vision = player === 1 ? game.blackVision : game.whiteVision;
  const radius = 2;
  
  for (let r = Math.max(0, row - radius); r <= Math.min(18, row + radius); r++) {
    for (let c = Math.max(0, col - radius); c <= Math.min(18, col + radius); c++) {
      const distance = Math.max(Math.abs(r - row), Math.abs(c - col));
      if (distance <= radius) {
        vision[r][c] = 1;
      }
    }
  }
}

server.listen(PORT, () => {
  console.log(`迷雾围棋服务器启动在端口 ${PORT}`);
  console.log(`访问 http://localhost:${PORT} 查看状态`);
});
