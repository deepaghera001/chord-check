const NAMES = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
const isBlack = (key: number) => [1, 3, 6, 8, 10].includes(key % 12);

interface Props { lit: number[]; onToggle?: (key: number) => void; octaves?: number; label?: string }

export default function Piano({ lit, onToggle, octaves = 2, label = 'Piano' }: Props) {
  const keys = Array.from({ length: octaves * 12 }, (_, key) => key);
  const whites = octaves * 7;
  let seen = 0;
  const placed = keys.map((key) => ({ key, black: isBlack(key), left: isBlack(key) ? seen : seen++ }));
  const box = (black: boolean, left: number) => black
    ? { left: `${((left - 0.31) / whites) * 100}%`, width: `${(0.62 / whites) * 100}%` }
    : { left: `${(left / whites) * 100}%`, width: `${100 / whites}%` };

  return (
    <div className={onToggle ? 'piano' : 'piano piano-small'} role={onToggle ? 'group' : 'img'} aria-label={label}>
      {placed.map(({ key, black, left }) => {
        const className = `key ${black ? 'black' : 'white'}${lit.includes(key) ? ' lit' : ''}`;
        return onToggle
          ? <button key={key} type="button" className={className} style={box(black, left)} aria-pressed={lit.includes(key)}
              aria-label={`${NAMES[key % 12]} ${Math.floor(key / 12) + 4}`} onClick={() => onToggle(key)} />
          : <span key={key} className={className} style={box(black, left)} />;
      })}
    </div>
  );
}
