import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GoGame, BOARD_SIZE, BLACK, WHITE, EMPTY } from '../utils/GoGame';
import './GameBoard.css';

const GameBoard = () => {
  const canvasRef = useRef(null);
  const [game] = useState(() => new GoGame());
  const [gameState, setGameState] = useState(game.getGameState(BLACK)); // 默认显示黑方视角
  const [currentViewPlayer, setCurrentViewPlayer] = useState(BLACK);
  const [hoveredPos, setHoveredPos] = useState(null);

  // 画布尺寸常量
  const CANVAS_SIZE = 600;
  const MARGIN = 30;
  const CELL_SIZE = (CANVAS_SIZE - 2 * MARGIN) / (BOARD_SIZE - 1);

  // 绘制棋盘
  const drawBoard = useCallback((ctx) => {
    // 清空画布
    ctx.fillStyle = '#D4A574';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 绘制网格线
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;

    for (let i = 0; i < BOARD_SIZE; i++) {
      const pos = MARGIN + i * CELL_SIZE;
      
      // 横线
      ctx.beginPath();
      ctx.moveTo(MARGIN, pos);
      ctx.lineTo(CANVAS_SIZE - MARGIN, pos);
      ctx.stroke();

      // 竖线
      ctx.beginPath();
      ctx.moveTo(pos, MARGIN);
      ctx.lineTo(pos, CANVAS_SIZE - MARGIN);
      ctx.stroke();
    }

    // 绘制星位点
    const starPoints = [
      [3, 3], [3, 9], [3, 15],
      [9, 3], [9, 9], [9, 15],
      [15, 3], [15, 9], [15, 15]
    ];

    ctx.fillStyle = '#000';
    starPoints.forEach(([row, col]) => {
      const x = MARGIN + col * CELL_SIZE;
      const y = MARGIN + row * CELL_SIZE;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
    });
  }, []);

  // 绘制迷雾层
  const drawFog = useCallback((ctx, vision) => {
    ctx.fillStyle = 'rgba(50, 50, 50, 0.8)';
    
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (vision[row][col] === 0) {
          const x = MARGIN + col * CELL_SIZE - CELL_SIZE / 2;
          const y = MARGIN + row * CELL_SIZE - CELL_SIZE / 2;
          ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);
        }
      }
    }
  }, []);

  // 绘制棋子
  const drawStones = useCallback((ctx, board, vision) => {
    const stoneRadius = CELL_SIZE * 0.4;

    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const stone = board[row][col];
        
        // 跳过空位置和不可见位置
        if (stone === EMPTY || stone === -1) continue;
        if (vision && vision[row][col] === 0) continue;

        const x = MARGIN + col * CELL_SIZE;
        const y = MARGIN + row * CELL_SIZE;

        ctx.beginPath();
        ctx.arc(x, y, stoneRadius, 0, 2 * Math.PI);

        if (stone === BLACK) {
          ctx.fillStyle = '#000';
          ctx.fill();
          ctx.strokeStyle = '#333';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (stone === WHITE) {
          ctx.fillStyle = '#fff';
          ctx.fill();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  }, []);

  // 绘制悬停提示
  const drawHover = useCallback((ctx, row, col, canPlace) => {
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return;

    const x = MARGIN + col * CELL_SIZE;
    const y = MARGIN + row * CELL_SIZE;
    const radius = CELL_SIZE * 0.3;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    
    if (canPlace) {
      ctx.fillStyle = gameState.currentPlayer === BLACK ? 
        'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.5)';
      ctx.fill();
      ctx.strokeStyle = gameState.currentPlayer === BLACK ? '#000' : '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }, [gameState.currentPlayer]);

  // 重新绘制画布
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    // 绘制棋盘
    drawBoard(ctx);
    
    // 绘制棋子
    const visibleBoard = game.getVisibleBoard(currentViewPlayer);
    const vision = currentViewPlayer === BLACK ? gameState.vision : game.whiteVision;
    drawStones(ctx, visibleBoard, vision);
    
    // 绘制迷雾
    if (vision) {
      drawFog(ctx, vision);
    }
    
    // 绘制悬停效果
    if (hoveredPos) {
      const canPlace = game.canPlayerSee(currentViewPlayer, hoveredPos.row, hoveredPos.col) &&
                       game.isEmpty(hoveredPos.row, hoveredPos.col);
      drawHover(ctx, hoveredPos.row, hoveredPos.col, canPlace);
    }
  }, [game, gameState, currentViewPlayer, hoveredPos, drawBoard, drawStones, drawFog, drawHover]);

  // 获取鼠标位置对应的棋盘坐标
  const getGridPosition = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const col = Math.round((x - MARGIN) / CELL_SIZE);
    const row = Math.round((y - MARGIN) / CELL_SIZE);

    if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
      return { row, col };
    }
    return null;
  }, []);

  // 处理鼠标移动
  const handleMouseMove = useCallback((event) => {
    const pos = getGridPosition(event.clientX, event.clientY);
    setHoveredPos(pos);
  }, [getGridPosition]);

  // 处理鼠标离开
  const handleMouseLeave = useCallback(() => {
    setHoveredPos(null);
  }, []);

  // 处理点击落子
  const handleClick = useCallback((event) => {
    const pos = getGridPosition(event.clientX, event.clientY);
    if (!pos) return;

    const { row, col } = pos;
    
    // 检查是否能看到该位置
    if (!game.canPlayerSee(currentViewPlayer, row, col)) {
      alert('无法在迷雾中落子！');
      return;
    }

    // 尝试落子
    const result = game.makeMove(row, col);
    if (result.success) {
      setGameState(game.getGameState(currentViewPlayer));
    } else {
      alert(result.error);
    }
  }, [game, currentViewPlayer, getGridPosition]);

  // 切换视角
  const switchView = useCallback(() => {
    const newPlayer = currentViewPlayer === BLACK ? WHITE : BLACK;
    setCurrentViewPlayer(newPlayer);
    setGameState(game.getGameState(newPlayer));
  }, [game, currentViewPlayer]);

  // 重置游戏
  const resetGame = useCallback(() => {
    game.reset();
    setGameState(game.getGameState(currentViewPlayer));
  }, [game, currentViewPlayer]);

  // 监听游戏状态变化，重新绘制画布
  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  // 获取当前玩家名称
  const getCurrentPlayerName = () => {
    return gameState.currentPlayer === BLACK ? '黑方' : '白方';
  };

  // 获取视角名称
  const getViewPlayerName = () => {
    return currentViewPlayer === BLACK ? '黑方' : '白方';
  };

  return (
    <div className="game-board-container">
      <div className="game-info">
        <div className="game-status">
          <h3>当前回合: {getCurrentPlayerName()}</h3>
          <p>手数: {gameState.moveCount}</p>
          <p>当前视角: {getViewPlayerName()}</p>
        </div>
        
        <div className="captured-stones">
          <div>
            <span>黑方提子: {gameState.capturedStones[BLACK]}</span>
          </div>
          <div>
            <span>白方提子: {gameState.capturedStones[WHITE]}</span>
          </div>
        </div>
        
        <div className="game-controls">
          <button onClick={switchView} className="switch-view-btn">
            切换视角
          </button>
          <button onClick={resetGame} className="reset-btn">
            重新开始
          </button>
        </div>
      </div>
      
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="game-canvas"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      />
      
      <div className="game-instructions">
        <h4>游戏说明</h4>
        <ul>
          <li>只能在可见的空白交叉点落子</li>
          <li>每个棋子提供2格半径的视野</li>
          <li>灰色区域为迷雾，无法看到棋子</li>
          <li>可以切换视角查看对方的视野</li>
          <li>遵循传统围棋规则：禁止自杀手和劫争</li>
        </ul>
      </div>
    </div>
  );
};

export default GameBoard;
