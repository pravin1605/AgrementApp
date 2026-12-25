export const Building = () => <svg viewBox="0 0 500 500" fill="none" stroke="#111827" strokeWidth="6" aria-hidden="true">
  <path d="M175 100V62H325V100M235 62l15-22 15 22M92 100H408M110 100h280v340H110zM110 170h280M110 240h280M110 310h280M110 380h280M70 440h360M222 440v-48h56v48"/>
  {[120,188,258,328].map(y => [134,194,274,334].map(x => <rect key={x + "-" + y} x={x} y={y} width="32" height="38" strokeWidth="3.5"/>))}
</svg>;

export const Logo = () => <svg width="72" height="72" viewBox="0 0 80 80">
  <rect x="2" y="2" width="76" height="76" rx="14" fill="#1e1b4b"/>
  <path d="M16 30L40 12l24 18" fill="none" stroke="#fbbf24" strokeWidth="4"/><path d="M22 32v20h36V32M33 52V40h14v12" fill="none" stroke="#fff" strokeWidth="3"/>
  <text x="40" y="68" textAnchor="middle" fontFamily="Georgia" fontSize="14" fontWeight="700" fill="#fbbf24">SR</text>
</svg>;

export const Stamp = () => <svg className="rc-stamp" viewBox="0 0 200 200" fill="#1F3FAE">
  <path id="stTop" d="M32 100a68 68 0 0 1 136 0" fill="none"/><path id="stBot" d="M21 100a79 79 0 0 0 158 0" fill="none"/>
  <g fill="none" stroke="#1F3FAE" strokeWidth="3"><circle cx="100" cy="100" r="94"/><circle cx="100" cy="100" r="57"/><path d="M71 112V62h58v50M62 113h76M66 60h68M71 78h58M71 95h58M93 112v-12h14v12"/></g>
  <text fontFamily="Georgia" fontWeight="700" fontSize="15.5" textAnchor="middle"><textPath href="#stTop" startOffset="50%">S R ENTERPRISES</textPath></text>
  <text fontFamily="Arial" fontWeight="700" fontSize="9.5" textAnchor="middle"><textPath href="#stBot" startOffset="50%">SALE • RENT • PURCHASE • PLOT</textPath></text>
  <text x="100" y="141" textAnchor="middle" fontFamily="Georgia" fontWeight="700" fontSize="21">SR</text>
</svg>;
