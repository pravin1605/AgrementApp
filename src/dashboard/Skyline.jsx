// Own drawing (works offline, no copyright problem).
export default function Skyline() {
  const towers = [[10,70,"#14b8a6"],[62,30,"#ffc845"],[114,54,"#ff6b4a"],[166,82,"#5eead4"]];
  return <svg className="skyline" viewBox="0 0 230 140" aria-hidden="true">
    <circle cx="192" cy="30" r="18" fill="#ffc845" opacity=".9"/>
    {towers.map(([x, y, c]) => <g key={x}><rect x={x} y={y} width="46" height={140 - y} rx="6" fill={c}/>
      {Array.from({ length: Math.floor((120 - y) / 18) }, (_, i) => <g key={i} fill="#fff" opacity=".85"><rect x={x + 9} y={y + 10 + i * 18} width="10" height="9" rx="2"/><rect x={x + 27} y={y + 10 + i * 18} width="10" height="9" rx="2"/></g>)}</g>)}
    <rect x="0" y="134" width="230" height="6" rx="3" fill="#fff" opacity=".4"/>
  </svg>;
}
