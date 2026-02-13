function Explosion({ message, onRestart, correctWires, wires }) {
  return (
    <div className="explosion-overlay">
      <div className="explosion-text">💥 BOOM! 💥</div>
      <div className="explosion-reason">{message}</div>
      
      <div style={{ 
        marginTop: '30px', 
        padding: '20px', 
        background: 'rgba(0,0,0,0.5)', 
        borderRadius: '10px',
        maxWidth: '400px'
      }}>
        <div style={{ color: '#fff', marginBottom: '15px', fontSize: '1.2rem' }}>
          正确答案:
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {wires.map((wire) => (
            <div
              key={wire.id}
              style={{
                padding: '10px',
                background: correctWires.includes(wire.id) ? 'rgba(0,255,65,0.3)' : 'rgba(255,0,0,0.3)',
                borderRadius: '5px',
                border: `2px solid ${correctWires.includes(wire.id) ? '#00ff41' : '#ff0000'}`,
                color: '#fff',
                textAlign: 'center',
                fontWeight: 'bold'
              }}
            >
              {wire.color.toUpperCase()} 线 - {correctWires.includes(wire.id) ? '✓ 正确' : '✗ 错误'}
            </div>
          ))}
        </div>
      </div>

      <button className="restart-btn" onClick={onRestart}>
        🔄 再来一次
      </button>
    </div>
  );
}

export default Explosion;
