// 围棋游戏的核心逻辑类

// 棋盘大小常量
export const BOARD_SIZE = 19; // 标准围棋棋盘是19x19
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

// 视野半径常量
export const VISION_RADIUS = 2;

// 方向常量（上下左右）
const DIRECTIONS = [
  [-1, 0], [1, 0], [0, -1], [0, 1]
];

export class GoGame {
  constructor() {
    this.board = this.createEmptyBoard();
    this.currentPlayer = BLACK;
    this.capturedStones = { [BLACK]: 0, [WHITE]: 0 };
    this.moveHistory = [];
    this.koPosition = null; // 劫争位置
    
    // 迷雾相关
    this.blackVision = this.createEmptyBoard(); // 黑方视野
    this.whiteVision = this.createEmptyBoard(); // 白方视野
    
    this.initializeVision();
  }
  
  createEmptyBoard() {
    return Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
  }
  
  // 初始化视野 - 游戏开始时没有棋子，所以视野为空
  initializeVision() {
    this.blackVision = this.createEmptyBoard();
    this.whiteVision = this.createEmptyBoard();
  }
  
  // 检查位置是否在棋盘内
  isValidPosition(row, col) {
    return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
  }
  
  // 检查位置是否为空
  isEmpty(row, col) {
    return this.isValidPosition(row, col) && this.board[row][col] === EMPTY;
  }
  
  // 获取指定位置的相邻位置
  getNeighbors(row, col) {
    return DIRECTIONS
      .map(([dr, dc]) => [row + dr, col + dc])
      .filter(([r, c]) => this.isValidPosition(r, c));
  }
  
  // 获取连通的同色棋子群
  getGroup(row, col, visited = new Set()) {
    const key = `${row},${col}`;
    if (visited.has(key) || !this.isValidPosition(row, col)) {
      return [];
    }
    
    const color = this.board[row][col];
    if (color === EMPTY) {
      return [];
    }
    
    visited.add(key);
    const group = [[row, col]];
    
    for (const [nr, nc] of this.getNeighbors(row, col)) {
      if (this.board[nr][nc] === color) {
        group.push(...this.getGroup(nr, nc, visited));
      }
    }
    
    return group;
  }
  
  // 检查棋子群是否有气（自由度）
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
  
  // 移除棋子群（被吃掉的棋子）
  removeGroup(group) {
    for (const [row, col] of group) {
      this.board[row][col] = EMPTY;
    }
    return group.length; // 返回被吃掉的棋子数量
  }
  
  // 检查并移除没有气的对方棋子
  captureStones(row, col) {
    const currentColor = this.board[row][col];
    const opponentColor = currentColor === BLACK ? WHITE : BLACK;
    let capturedCount = 0;
    
    // 检查四个方向的对方棋子
    for (const [nr, nc] of this.getNeighbors(row, col)) {
      if (this.board[nr][nc] === opponentColor) {
        const group = this.getGroup(nr, nc);
        if (!this.hasLiberties(group)) {
          capturedCount += this.removeGroup(group);
        }
      }
    }
    
    return capturedCount;
  }
  
  // 检查是否为自杀手（落子后自己的棋子群没有气）
  isSuicideMove(row, col, color) {
    // 临时放置棋子
    this.board[row][col] = color;
    
    // 检查是否能吃掉对方棋子
    const opponentColor = color === BLACK ? WHITE : BLACK;
    let canCapture = false;
    
    for (const [nr, nc] of this.getNeighbors(row, col)) {
      if (this.board[nr][nc] === opponentColor) {
        const group = this.getGroup(nr, nc);
        if (!this.hasLiberties(group)) {
          canCapture = true;
          break;
        }
      }
    }
    
    // 如果能吃掉对方棋子，就不是自杀手
    if (canCapture) {
      this.board[row][col] = EMPTY; // 恢复
      return false;
    }
    
    // 检查自己的棋子群是否有气
    const myGroup = this.getGroup(row, col);
    const hasLiberty = this.hasLiberties(myGroup);
    
    this.board[row][col] = EMPTY; // 恢复
    return !hasLiberty;
  }
  
  // 检查是否违反劫争规则
  isKoViolation(row, col) {
    return this.koPosition && this.koPosition.row === row && this.koPosition.col === col;
  }
  
  // 计算视野范围
  calculateVision(player) {
    const vision = this.createEmptyBoard();
    
    // 遍历棋盘，找到该玩家的所有棋子
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (this.board[row][col] === player) {
          // 为每个棋子计算视野范围
          this.addVisionAround(vision, row, col, VISION_RADIUS);
        }
      }
    }
    
    return vision;
  }
  
  // 在指定位置周围添加视野
  addVisionAround(vision, centerRow, centerCol, radius) {
    for (let row = centerRow - radius; row <= centerRow + radius; row++) {
      for (let col = centerCol - radius; col <= centerCol + radius; col++) {
        if (this.isValidPosition(row, col)) {
          // 计算距离
          const distance = Math.max(Math.abs(row - centerRow), Math.abs(col - centerCol));
          if (distance <= radius) {
            vision[row][col] = 1; // 标记为可见
          }
        }
      }
    }
  }
  
  // 更新视野
  updateVision() {
    this.blackVision = this.calculateVision(BLACK);
    this.whiteVision = this.calculateVision(WHITE);
  }
  
  // 检查玩家是否能看到指定位置
  canPlayerSee(player, row, col) {
    const vision = player === BLACK ? this.blackVision : this.whiteVision;
    return this.isValidPosition(row, col) && vision[row][col] === 1;
  }
  
  // 获取玩家可见的棋盘状态
  getVisibleBoard(player) {
    const visibleBoard = this.createEmptyBoard();
    const vision = player === BLACK ? this.blackVision : this.whiteVision;
    
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (vision[row][col] === 1) {
          visibleBoard[row][col] = this.board[row][col];
        } else {
          visibleBoard[row][col] = -1; // -1 表示迷雾中，不可见
        }
      }
    }
    
    return visibleBoard;
  }
  
  // 落子
  makeMove(row, col) {
    // 检查基本合法性
    if (!this.isEmpty(row, col)) {
      return { success: false, error: '此位置已有棋子' };
    }
    
    // 检查是否为自杀手
    if (this.isSuicideMove(row, col, this.currentPlayer)) {
      return { success: false, error: '不能下自杀手' };
    }
    
    // 检查劫争
    if (this.isKoViolation(row, col)) {
      return { success: false, error: '违反劫争规则' };
    }
    
    // 执行落子
    this.board[row][col] = this.currentPlayer;
    
    // 吃子
    const capturedCount = this.captureStones(row, col);
    this.capturedStones[this.currentPlayer] += capturedCount;
    
    // 记录移动
    const move = {
      row,
      col,
      player: this.currentPlayer,
      capturedCount,
      boardState: this.board.map(row => [...row]) // 深拷贝棋盘状态
    };
    this.moveHistory.push(move);
    
    // 更新劫争位置
    if (capturedCount === 1 && this.moveHistory.length >= 2) {
      // 简化的劫争检测 - 实际实现需要更复杂的逻辑
      this.koPosition = null;
    }
    
    // 更新视野
    this.updateVision();
    
    // 切换玩家
    this.currentPlayer = this.currentPlayer === BLACK ? WHITE : BLACK;
    
    return { 
      success: true, 
      capturedCount,
      newVision: this.currentPlayer === BLACK ? this.blackVision : this.whiteVision
    };
  }
  
  // 获取游戏状态
  getGameState(forPlayer = null) {
    return {
      board: forPlayer ? this.getVisibleBoard(forPlayer) : this.board,
      currentPlayer: this.currentPlayer,
      capturedStones: this.capturedStones,
      moveCount: this.moveHistory.length,
      vision: forPlayer ? (forPlayer === BLACK ? this.blackVision : this.whiteVision) : null
    };
  }
  
  // 重置游戏
  reset() {
    this.board = this.createEmptyBoard();
    this.currentPlayer = BLACK;
    this.capturedStones = { [BLACK]: 0, [WHITE]: 0 };
    this.moveHistory = [];
    this.koPosition = null;
    this.initializeVision();
  }
}
