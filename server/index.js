import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const GAME_END_HOUR = 18;
const GAME_END_MINUTE = 0;

function getTimeUntil6PM() {
  const now = new Date();
  const target = new Date(now);
  target.setHours(GAME_END_HOUR, GAME_END_MINUTE, 0, 0);
  
  if (now > target) {
    target.setDate(target.getDate() + 1);
  }
  
  return target.getTime() - now.getTime();
}

const gameState = {
  isActive: true,
  timeRemaining: getTimeUntil6PM(),
  players: new Map(),
  wires: generateWires(),
  bombDefused: false,
  gameOver: false,
  explosionReason: null,
  currentPlayer: null,
  hints: generateHints()
};

function generateWires() {
  const colors = ['red', 'blue', 'green', 'yellow', 'white', 'purple'];
  const wires = [];
  for (let i = 0; i < 6; i++) {
    wires.push({
      id: i,
      color: colors[i % colors.length],
      cut: false,
      isCorrect: i === 0 || i === 2 || i === 4
    });
  }
  return wires;
}

function generateHints() {
  const hints = [
    "红线是安全的，但只有偶数位是安全的...",
    "蓝线很危险！奇数位必定爆炸！",
    "绿线是诱饵，切错就完蛋！",
    "黄线...要看红线的颜色...",
    "白线是生路，但只在水线之后",
    "紫线是陷阱！永远不要先切它！"
  ];
  return hints;
}

io.on('connection', (socket) => {
  console.log('玩家加入:', socket.id);
  
  gameState.players.set(socket.id, {
    id: socket.id,
    score: 0,
    isAlive: true
  });

  socket.emit('gameState', {
    timeRemaining: gameState.timeRemaining,
    wires: gameState.wires,
    isActive: gameState.isActive,
    bombDefused: gameState.bombDefused,
    gameOver: gameState.gameOver,
    explosionReason: gameState.explosionReason,
    hints: gameState.hints
  });

  socket.on('cutWire', (wireId) => {
    if (gameState.gameOver || gameState.bombDefused) return;
    
    const wire = gameState.wires.find(w => w.id === wireId);
    if (!wire || wire.cut) return;

    wire.cut = true;
    console.log(`玩家 ${socket.id} 切断了 ${wire.color} 线`);

    if (wire.isCorrect) {
      const remainingWires = gameState.wires.filter(w => !w.isCorrect && !w.cut);
      if (remainingWires.length === 0) {
        gameState.bombDefused = true;
        gameState.gameOver = true;
        io.emit('bombDefused', {
          timeRemaining: gameState.timeRemaining,
          message: '🎉 恭喜你成功拆除了炸弹！'
        });
      } else {
        io.emit('wireCut', {
          wireId,
          correct: true,
          remaining: remainingWires.length,
          message: '✓ 正确的线路！继续...'
        });
      }
    } else {
      gameState.gameOver = true;
      gameState.explosionReason = `💥 BOOM! 你切断了错误的 ${wire.color} 线！`;
      io.emit('explosion', {
        wireId,
        reason: gameState.explosionReason,
        correctWires: gameState.wires.filter(w => w.isCorrect).map(w => w.id)
      });
    }
  });

  socket.on('useHint', () => {
    if (gameState.hints.length > 0) {
      const hint = gameState.hints.shift();
      socket.emit('hint', hint);
    }
  });

  socket.on('disconnect', () => {
    gameState.players.delete(socket.id);
    console.log('玩家离开:', socket.id);
  });
});

setInterval(() => {
  if (gameState.isActive && !gameState.gameOver) {
    gameState.timeRemaining -= 1000;
    
    if (gameState.timeRemaining <= 0) {
      gameState.gameOver = true;
      gameState.explosionReason = '💥 时间到！炸弹爆炸了！';
      io.emit('explosion', {
        reason: gameState.explosionReason,
        correctWires: gameState.wires.filter(w => w.isCorrect).map(w => w.id)
      });
    }
    
    io.emit('timeUpdate', gameState.timeRemaining);
  }
}, 1000);

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🔥 炸弹服务器运行在端口 ${PORT}`);
  console.log(`⏰ 倒计时到下午6点: ${Math.floor(gameState.timeRemaining / 1000 / 60)} 分钟`);
});
