import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import Bomb from './components/Bomb';
import Explosion from './components/Explosion';
import Victory from './components/Victory';

const socket = io('http://localhost:3001', {
  transports: ['websocket', 'polling']
});

function App() {
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [wires, setWires] = useState([]);
  const [gameState, setGameState] = useState('waiting');
  const [message, setMessage] = useState({ text: '连接中...', type: 'info' });
  const [hints, setHints] = useState([]);
  const [correctWires, setCorrectWires] = useState([]);
  const audioRef = useRef(null);
  const tickAudioRef = useRef(null);
  const explosionAudioRef = useRef(null);
  const victoryAudioRef = useRef(null);

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const getTimerClass = () => {
    const minutes = timeRemaining / 1000 / 60;
    if (minutes <= 0.5) return 'timer critical';
    if (minutes <= 1) return 'timer urgent';
    return 'timer';
  };

  useEffect(() => {
    const playTickSound = () => {
      if (tickAudioRef.current) {
        tickAudioRef.current.currentTime = 0;
        tickAudioRef.current.play().catch(() => {});
      }
    };

    const minutes = timeRemaining / 1000 / 60;
    if (minutes <= 1 && minutes > 0 && gameState === 'playing') {
      playTickSound();
    }
  }, [timeRemaining, gameState]);

  useEffect(() => {
    socket.on('connect', () => {
      setMessage({ text: '⚡ 已连接！准备拆弹！', type: 'info' });
    });

    socket.on('gameState', (state) => {
      setTimeRemaining(state.timeRemaining);
      setWires(state.wires);
      setHints(state.hints);
      
      if (state.bombDefused) {
        setGameState('victory');
      } else if (state.gameOver) {
        setGameState('exploded');
        if (state.explosionReason) {
          setMessage({ text: state.explosionReason, type: 'danger' });
        }
      } else {
        setGameState('playing');
      }
    });

    socket.on('timeUpdate', (time) => {
      setTimeRemaining(time);
    });

    socket.on('wireCut', (data) => {
      setWires(prev => prev.map(w => 
        w.id === data.wireId ? { ...w, cut: true } : w
      ));
      setMessage({ text: data.message, type: 'success' });
      
      if (tickAudioRef.current) {
        tickAudioRef.current.pause();
        tickAudioRef.current.currentTime = 0;
      }
    });

    socket.on('explosion', (data) => {
      setGameState('exploded');
      setCorrectWires(data.correctWires || []);
      setMessage({ text: data.reason, type: 'danger' });
      
      if (explosionAudioRef.current) {
        explosionAudioRef.current.play().catch(() => {});
      }
    });

    socket.on('bombDefused', (data) => {
      setGameState('victory');
      setMessage({ text: data.message, type: 'success' });
      
      if (victoryAudioRef.current) {
        victoryAudioRef.current.play().catch(() => {});
      }
    });

    socket.on('hint', (hint) => {
      setMessage({ text: `💡 提示: ${hint}`, type: 'warning' });
    });

    return () => {
      socket.off('connect');
      socket.off('gameState');
      socket.off('timeUpdate');
      socket.off('wireCut');
      socket.off('explosion');
      socket.off('bombDefused');
      socket.off('hint');
    };
  }, []);

  const handleCutWire = (wireId) => {
    if (gameState !== 'playing') return;
    const wire = wires.find(w => w.id === wireId);
    if (wire && !wire.cut) {
      socket.emit('cutWire', wireId);
    }
  };

  const handleUseHint = () => {
    if (gameState === 'playing') {
      socket.emit('useHint');
    }
  };

  const getProgressPercent = () => {
    const maxTime = 8 * 60 * 60 * 1000;
    return Math.max(0, (timeRemaining / maxTime) * 100);
  };

  if (gameState === 'exploded') {
    return (
      <>
        <audio ref={explosionAudioRef} src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=" preload="auto" />
        <Explosion 
          message={message.text} 
          onRestart={() => window.location.reload()}
          correctWires={correctWires}
          wires={wires}
        />
      </>
    );
  }

  if (gameState === 'victory') {
    return (
      <>
        <audio ref={victoryAudioRef} preload="auto" />
        <Victory message={message.text} onRestart={() => window.location.reload()} />
      </>
    );
  }

  return (
    <div className="game-container">
      <audio ref={tickAudioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=" type="audio/wav" />
      </audio>

      <header className="header">
        <h1 className="title">💣 拆弹计时器</h1>
        <p className="subtitle">下午6点大挑战</p>
      </header>

      <div className="timer-container">
        <div className="timer-label">剩余时间</div>
        <div className={getTimerClass()}>
          {formatTime(timeRemaining)}
        </div>
        <div className="countdown-bar">
          <div 
            className={`countdown-fill ${timeRemaining / 1000 / 60 <= 0.5 ? 'critical' : timeRemaining / 1000 / 60 <= 1 ? 'urgent' : ''}`}
            style={{ width: `${getProgressPercent()}%` }}
          />
        </div>
      </div>

      <Bomb 
        wires={wires} 
        onCutWire={handleCutWire}
        disabled={gameState !== 'playing'}
      />

      <div className={`message-box ${message.type}`}>
        {message.text}
      </div>

      <div className="hint-section">
        <button 
          className="hint-btn" 
          onClick={handleUseHint}
          disabled={gameState !== 'playing' || hints.length === 0}
        >
          🔓 使用提示 ({hints.length}次机会)
        </button>
      </div>

      <footer className="footer">
        <div className="game-info">
          <div className="info-item">
            <div className="info-label">剩余电线</div>
            <div className="info-value">{wires.filter(w => !w.isCorrect && !w.cut).length}</div>
          </div>
          <div className="info-item">
            <div className="info-label">游戏状态</div>
            <div className="info-value">{gameState === 'playing' ? '⏱️ 进行中' : '🔄 准备中'}</div>
          </div>
          <div className="info-item">
            <div className="info-label">目标</div>
            <div className="info-value">18:00</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
