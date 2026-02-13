function Bomb({ wires, onCutWire, disabled }) {
  const getWireColorClass = (color) => {
    return `wire ${color}`;
  };

  return (
    <div className="bomb-container">
      <div className="wires-section">
        <div className="wires-title">✂️ 选择要切断的电线</div>
        <div className="wires-container">
          {wires.map((wire) => (
            <div
              key={wire.id}
              className={`${getWireColorClass(wire.color)} ${wire.cut ? 'cut' : ''} ${disabled ? 'disabled' : ''}`}
              onClick={() => !wire.cut && !disabled && onCutWire(wire.id)}
              data-color={wire.color}
            >
              <span className="wire-label">{wire.color}</span>
              <span className="wire-status">
                {wire.cut ? '✂️' : '🔗'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Bomb;
