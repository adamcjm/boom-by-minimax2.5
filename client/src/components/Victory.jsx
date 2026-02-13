function Victory({ message, onRestart }) {
  return (
    <div className="victory-overlay">
      <div style={{ fontSize: '5rem', marginBottom: '20px' }}>🎉</div>
      <div className="victory-text">拆弹成功!</div>
      <div style={{ 
        fontSize: '1.5rem', 
        color: '#fff', 
        marginTop: '20px',
        textAlign: 'center',
        maxWidth: '500px'
      }}>
        {message}
      </div>
      <div style={{ 
        marginTop: '30px', 
        padding: '20px', 
        background: 'rgba(0,0,0,0.3)', 
        borderRadius: '10px',
        textAlign: 'center'
      }}>
        <div style={{ color: '#fff', fontSize: '1.2rem' }}>
          ⏱️ 恭喜你在倒计时结束前成功拆除了炸弹！<br/>
          🏆 你就是拆弹专家！
        </div>
      </div>
      <button className="restart-btn" onClick={onRestart} style={{ background: 'linear-gradient(145deg, #00ff41, #00cc33)' }}>
        🎮 再玩一次
      </button>
    </div>
  );
}

export default Victory;
