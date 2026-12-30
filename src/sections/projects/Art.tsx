// The drawn front of every project card. Shared look: flat shapes, a darker right side, light from the left.
const tree = (x: number, y: number, s: number, a = '#1c8c77', b = '#0f6b57') => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-3" y="-8" width="6" height="12" fill="#7a3b22" />
    <path d="M0-62 20-26H-20Z" fill={a} />
    <path d="M0-62 20-26H4Z" fill={b} />
    <path d="M0-44 26-6H-26Z" fill={a} />
    <path d="M0-44 26-6H6Z" fill={b} />
  </g>
);

function Educatex() {
  return (
    <>
      <rect width="400" height="330" fill="#ffb52e" />
      <circle cx="200" cy="150" r="128" fill="#ffc95f" />
      <path d="M0 262h400v68H0z" fill="#1c8c77" />
      <path d="M0 262h400v10H0z" fill="#2aa583" />
      <ellipse cx="206" cy="292" rx="150" ry="13" fill="#0d3b36" opacity=".35" />
      {/* books */}
      <g transform="rotate(-1.5 200 270)">
        <rect x="76" y="240" width="248" height="50" rx="9" fill="#2b3fd6" />
        <rect x="98" y="248" width="232" height="34" rx="4" fill="#fffaf0" />
        <path d="M98 259h232M98 270h232" stroke="#dccfb4" strokeWidth="3" />
        <rect x="76" y="278" width="248" height="12" rx="6" fill="#1d2c9e" />
      </g>
      <g transform="rotate(2 200 220)">
        <rect x="98" y="198" width="212" height="44" rx="9" fill="#fff0d2" />
        <rect x="92" y="205" width="200" height="30" rx="4" fill="#fffaf0" />
        <path d="M92 215h200M92 225h200" stroke="#dccfb4" strokeWidth="3" />
        <rect x="98" y="232" width="212" height="10" rx="5" fill="#e9cf9c" />
        <rect x="292" y="198" width="18" height="44" rx="8" fill="#d2351a" />
      </g>
      <g transform="rotate(-3 200 180)">
        <rect x="104" y="156" width="192" height="42" rx="9" fill="#d2351a" />
        <rect x="124" y="163" width="178" height="28" rx="4" fill="#fffaf0" />
        <path d="M124 172h178M124 182h178" stroke="#dccfb4" strokeWidth="3" />
        <rect x="104" y="188" width="192" height="10" rx="5" fill="#a62612" />
      </g>
      {/* cap */}
      <path d="M146 108v34c0 14 24 24 54 24s54-10 54-24v-34z" fill="#0d3b36" />
      <path d="M200 166c30 0 54-10 54-24v-34h-34z" fill="#082723" />
      <path d="M200 48 318 96 200 146 82 96Z" fill="#17554d" />
      <path d="M82 96 200 146 318 96v8L200 155 82 104Z" fill="#0a2f2b" />
      <path d="M200 96 288 112v44" fill="none" stroke="#d2351a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M288 148l12 34h-24z" fill="#d2351a" />
      <circle cx="288" cy="150" r="8" fill="#d2351a" />
      <ellipse cx="200" cy="95" rx="11" ry="6" fill="#d2351a" />
      {/* quiz answer tiles */}
      <g transform="rotate(-12 50 120)">
        <rect x="22" y="94" width="58" height="58" rx="14" fill="#fffaf0" />
        <path d="M37 124l10 11 19-23" fill="none" stroke="#1c8c77" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="rotate(10 346 200)">
        <rect x="324" y="166" width="54" height="54" rx="14" fill="#2b3fd6" />
        <path d="M344 180v26l20-13z" fill="#fffaf0" />
      </g>
    </>
  );
}

function Swiftlines() {
  return (
    <>
      <rect width="400" height="330" fill="#9adbe6" />
      <circle cx="306" cy="86" r="44" fill="#ffb52e" />
      <g fill="#fffaf0">
        <path d="M40 92a20 20 0 0 1 22-20 28 28 0 0 1 52 2 18 18 0 0 1 16 18z" />
        <path d="M206 58a13 13 0 0 1 15-13 18 18 0 0 1 33 2 12 12 0 0 1 9 11z" />
      </g>
      {/* two cities */}
      <g>
        <path d="M0 122h40v110H0z" fill="#2b3fd6" />
        <path d="M40 160h36v72H40z" fill="#1d2c9e" />
        <path d="M322 132h38v100h-38z" fill="#d2351a" />
        <path d="M360 104h40v128h-40z" fill="#a62612" />
        <path d="M298 172h24v60h-24z" fill="#ffb52e" />
        <g fill="#fff0d2">
          {[136, 156, 176].map((y) => <path key={y} d={`M8 ${y}h9v10H8zM24 ${y}h9v10h-9z`} />)}
          {[174, 192].map((y) => <path key={y} d={`M47 ${y}h8v9h-8zM61 ${y}h8v9h-8z`} />)}
          {[146, 166].map((y) => <path key={y} d={`M330 ${y}h8v10h-8zM345 ${y}h8v10h-8z`} />)}
          {[118, 138, 158].map((y) => <path key={y} d={`M368 ${y}h9v10h-9zM384 ${y}h9v10h-9z`} />)}
        </g>
      </g>
      <path d="M0 214q110-46 210-18t190 0v134H0z" fill="#1c8c77" />
      {tree(100, 214, 0.8)}
      {tree(268, 204, 0.62, '#2aa583', '#148068')}
      <path d="M0 252h400v60H0z" fill="#24393a" />
      <path d="M0 248h400v6H0zM0 310h400v6H0z" fill="#fff0d2" />
      <path d="M10 284h40M90 284h40M170 284h40M250 284h40M330 284h40" stroke="#fff0d2" strokeWidth="5" />
      {/* bus */}
      <ellipse cx="204" cy="290" rx="124" ry="10" fill="#0f1f20" opacity=".6" />
      <rect x="86" y="146" width="236" height="128" rx="24" fill="#ffb52e" />
      <path d="M86 226h236v24a24 24 0 0 1-24 24H110a24 24 0 0 1-24-24z" fill="#e89a12" />
      <rect x="104" y="140" width="190" height="12" rx="6" fill="#fff0d2" />
      <path d="M86 222h236v12H86z" fill="#d2351a" />
      {[104, 150, 196].map((x) => (
        <g key={x}>
          <rect x={x} y="170" width="38" height="40" rx="8" fill="#0d3b36" />
          <path d={`M${x + 6} 203l20-28h7l-20 28z`} fill="#2f6f68" />
        </g>
      ))}
      <path d="M246 178a8 8 0 0 1 8-8h52a16 16 0 0 1 16 16v28h-68a8 8 0 0 1-8-8z" fill="#0d3b36" />
      <path d="M272 206l26-32h9l-26 32z" fill="#2f6f68" />
      <rect x="306" y="240" width="18" height="13" rx="6" fill="#fffaf0" />
      {[136, 268].map((x) => (
        <g key={x}>
          <circle cx={x} cy="272" r="23" fill="#1c1a22" />
          <circle cx={x} cy="272" r="11" fill="#fff0d2" />
          <circle cx={x} cy="272" r="4" fill="#1c1a22" />
        </g>
      ))}
    </>
  );
}

function Feedback() {
  const letter = (x: number, y: number, r: number, s: number, seal: string) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <rect x="-48" y="-32" width="96" height="66" rx="8" fill="#0d3b36" opacity=".22" transform="translate(6 8)" />
      <rect x="-48" y="-32" width="96" height="64" rx="8" fill="#fffaf0" />
      <path d="M-48-24a8 8 0 0 1 8-8h80a8 8 0 0 1 8 8L4 8a8 8 0 0 1-8 0z" fill="#f1dcb1" />
      <circle cy="6" r="10" fill={seal} />
    </g>
  );
  return (
    <>
      <rect width="400" height="330" fill="#fff0d2" />
      <path d="M0 0h400v120Q200 210 0 120z" fill="#ffd98f" />
      <path d="M0 262q200-40 400 0v68H0z" fill="#1c8c77" />
      {tree(40, 276, 0.95)}
      {tree(368, 270, 0.75, '#2aa583', '#148068')}
      <path d="M92 196C60 130 110 74 176 60" fill="none" stroke="#0d3b36" strokeWidth="4" strokeDasharray="3 13" strokeLinecap="round" />
      {/* pillar box */}
      <ellipse cx="206" cy="304" rx="92" ry="11" fill="#0d3b36" opacity=".4" />
      <rect x="132" y="278" width="136" height="26" rx="8" fill="#1c1a22" />
      <rect x="142" y="122" width="116" height="160" fill="#d2351a" />
      <path d="M222 122h36v160h-36z" fill="#a62612" />
      <path d="M156 122h12v160h-12z" fill="#e8674b" />
      <path d="M136 104c0-30 28-48 64-48s64 18 64 48z" fill="#d2351a" />
      <path d="M226 62c23 7 38 22 38 42h-30c0-18-2-31-8-42z" fill="#a62612" />
      <rect x="128" y="100" width="144" height="24" rx="8" fill="#d2351a" />
      <path d="M228 100h36a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-36z" fill="#a62612" />
      <g transform="rotate(-6 200 130)">
        <rect x="164" y="98" width="72" height="54" rx="6" fill="#fffaf0" />
        <path d="M176 114h48M176 126h34" stroke="#2b3fd6" strokeWidth="6" strokeLinecap="round" />
      </g>
      <rect x="152" y="142" width="96" height="16" rx="8" fill="#1c1a22" />
      <path d="M158 158h84v8a6 6 0 0 1-6 6h-72a6 6 0 0 1-6-6z" fill="#bd2d15" />
      <rect x="164" y="186" width="72" height="66" rx="10" fill="#fff0d2" />
      <path d="M182 220l13 14 24-30" fill="none" stroke="#1c8c77" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      {letter(76, 218, -14, 0.92, '#d2351a')}
      {letter(322, 172, 12, 1.05, '#2b3fd6')}
      {letter(312, 62, -10, 0.72, '#ffb52e')}
      {/* speech bubble */}
      <path d="M44 48h70a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14H84l-20 20v-20H44a14 14 0 0 1-14-14V62a14 14 0 0 1 14-14z" fill="#2b3fd6" />
      <path d="M52 68h54M52 86h34" stroke="#fffaf0" strokeWidth="8" strokeLinecap="round" />
    </>
  );
}

function Quizior() {
  const q = 'M136 112c0-40 30-64 68-64s66 25 66 60c0 30-18 42-36 54-16 11-24 20-24 40';
  return (
    <>
      <rect width="400" height="330" fill="#2b3fd6" />
      <path d="M200 270 40 0h110zM200 270 250 0h110z" fill="#3c50e6" />
      <path d="M0 262h400v68H0z" fill="#1c8c77" />
      <path d="M0 262h400v10H0z" fill="#2aa583" />
      <ellipse cx="200" cy="302" rx="156" ry="13" fill="#0d3b36" opacity=".35" />
      {/* podium */}
      <rect x="58" y="258" width="284" height="42" rx="12" fill="#fff0d2" />
      <path d="M58 282h284v6a12 12 0 0 1-12 12H70a12 12 0 0 1-12-12z" fill="#e9cf9c" />
      {/* question mark */}
      <g transform="translate(-34 -2)">
        <path d={q} transform="translate(9 7)" fill="none" stroke="#101f86" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="219" cy="247" r="24" fill="#101f86" />
        <path d={q} fill="none" stroke="#e89a12" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
        <path d={q} transform="translate(-4 -4)" fill="none" stroke="#ffb52e" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M134 98c5-24 24-40 50-44" fill="none" stroke="#ffd98f" strokeWidth="9" strokeLinecap="round" />
        <circle cx="210" cy="240" r="24" fill="#e89a12" />
        <circle cx="207" cy="237" r="19" fill="#ffb52e" />
      </g>
      {/* buzzer */}
      <path d="M236 240h92v14a12 12 0 0 1-12 12h-68a12 12 0 0 1-12-12z" fill="#0d3b36" />
      <ellipse cx="282" cy="240" rx="46" ry="12" fill="#17554d" />
      <path d="M248 238c0-26 14-42 34-42s34 16 34 42c0 5-15 9-34 9s-34-4-34-9z" fill="#d2351a" />
      <path d="M290 197c16 3 26 18 26 41 0 4-10 8-24 9 6-14 6-34-2-50z" fill="#a62612" />
      <path d="M260 224c2-9 6-14 13-17" fill="none" stroke="#f08a70" strokeWidth="6" strokeLinecap="round" />
      <path d="M282 178v-20M248 186l-10-15M316 186l10-15" stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" />
      {/* answer tiles */}
      <g transform="rotate(-10 58 120)">
        <rect x="28" y="94" width="58" height="58" rx="14" fill="#fffaf0" />
        <path d="M44 124l10 11 18-23" fill="none" stroke="#1c8c77" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="rotate(10 336 88)">
        <rect x="308" y="58" width="58" height="58" rx="14" fill="#d2351a" />
        <path d="M326 76l22 22M348 76l-22 22" stroke="#fffaf0" strokeWidth="8" strokeLinecap="round" />
      </g>
    </>
  );
}

function Excursion() {
  return (
    <>
      <rect width="400" height="330" fill="#ff9d5c" />
      <circle cx="216" cy="150" r="96" fill="#ffb878" />
      <circle cx="216" cy="150" r="62" fill="#ffd98f" />
      <path d="M0 176 70 118l62 58zM290 176l58-44 52 34v10z" fill="#d2684a" />
      <path d="M70 118l62 58H78zM348 132l52 34v10h-44z" fill="#b9523a" />
      <path d="M0 174h400v80H0z" fill="#2f9fbd" />
      <path d="M170 190h92M186 206h60M200 222h32" stroke="#ffd98f" strokeWidth="6" strokeLinecap="round" />
      <path d="M0 246q120-34 230-16t170-8v108H0z" fill="#f3cf8a" />
      <path d="M0 290q160-26 400 2v38H0z" fill="#1c8c77" />
      {/* bunting for the events */}
      <path d="M0 26q200 62 400 6" fill="none" stroke="#7a3b22" strokeWidth="4" />
      {[[34, 35, '#2b3fd6'], [92, 47, '#fffaf0'], [150, 54, '#1c8c77'], [208, 56, '#d2351a'], [266, 52, '#fffaf0'], [324, 44, '#2b3fd6'], [376, 36, '#1c8c77']].map(([x, y, c]) => (
        <path key={x} d={`M${+x - 17} ${+y - 2}h34l-17 34z`} fill={String(c)} />
      ))}
      {/* tent */}
      <ellipse cx="262" cy="290" rx="112" ry="11" fill="#0d3b36" opacity=".3" />
      <path d="M262 134 352 288H172z" fill="#d2351a" />
      <path d="M262 134 352 288h-62z" fill="#a62612" />
      <path d="M262 134 240 288h-32zM262 134l54 154h-26z" fill="#fff0d2" />
      <path d="M262 182l28 106h-54z" fill="#0d3b36" />
      <path d="M262 182l-4 106h-22z" fill="#17554d" />
      <path d="M262 138v-30" stroke="#7a3b22" strokeWidth="6" strokeLinecap="round" />
      <path d="M264 100l34 11-34 12z" fill="#ffb52e" />
      {/* palm */}
      <ellipse cx="92" cy="292" rx="46" ry="8" fill="#0d3b36" opacity=".3" />
      <path d="M78 292c12-54 10-98-6-146h20c18 50 22 96 18 146z" fill="#8d4a2c" />
      <path d="M92 146c18 50 22 96 18 146H98c4-50 0-98-16-146z" fill="#7a3b22" />
      <path d="M85 178l15-4M91 206l14-3M94 234l14-2M94 262l15-1" stroke="#5f2b17" strokeWidth="4" strokeLinecap="round" />
      <path d="M82 146C64 112 34 108 8 128c28-4 48 2 74 18z" fill="#148068" />
      <path d="M82 146c-34-12-58 4-68 38 22-22 40-28 68-38z" fill="#0f6b57" />
      <path d="M82 146c18-34 48-38 74-18-28-4-48 2-74 18z" fill="#2aa583" />
      <path d="M82 146c34-12 58 4 68 38-22-22-40-28-68-38z" fill="#148068" />
      <path d="M82 146c-12-34-2-56 24-66-10 22-12 40-24 66z" fill="#1c8c77" />
      <circle cx="75" cy="152" r="9" fill="#7a3b22" />
      <circle cx="93" cy="154" r="9" fill="#8d4a2c" />
    </>
  );
}

function Gamevault() {
  const pad = 'M112 130h176c40 0 58 30 66 78 6 40-4 66-28 66-20 0-32-14-48-40H122c-16 26-28 40-48 40-24 0-34-26-28-66 8-48 26-78 66-78z';
  return (
    <>
      <rect width="400" height="330" fill="#0d3b36" />
      <circle cx="200" cy="170" r="140" fill="#17554d" />
      <path d="M0 278h400v52H0z" fill="#1c8c77" />
      <path d="M0 278h400v9H0z" fill="#2aa583" />
      {/* game boxes on a shelf */}
      <path d="M22 104h356v12H22z" fill="#7a3b22" />
      <path d="M22 112h356v5H22z" fill="#5f2b17" />
      <g>
        <rect x="38" y="34" width="50" height="70" rx="6" fill="#d2351a" />
        <path d="M52 86l11-20 11 20z" fill="#fff0d2" />
        <rect x="96" y="44" width="44" height="60" rx="6" fill="#ffb52e" />
        <circle cx="118" cy="74" r="11" fill="#0d3b36" />
        <rect x="260" y="40" width="48" height="64" rx="6" fill="#9ed6c4" />
        <path d="M284 56l6 11 12 2-9 9 2 12-11-6-11 6 2-12-9-9 12-2z" fill="#2b3fd6" />
        <rect x="316" y="30" width="46" height="74" rx="6" fill="#fff0d2" />
        <path d="M330 60h18v18h-18z" fill="#d2351a" />
      </g>
      {/* search */}
      <circle cx="196" cy="66" r="23" fill="#17554d" stroke="#fff0d2" strokeWidth="9" />
      <path d="M213 83l17 17" stroke="#fff0d2" strokeWidth="11" strokeLinecap="round" />
      {/* controller */}
      <ellipse cx="200" cy="298" rx="150" ry="12" fill="#0d3b36" opacity=".45" />
      <rect x="92" y="136" width="62" height="24" rx="12" fill="#1c1a22" />
      <rect x="246" y="136" width="62" height="24" rx="12" fill="#1c1a22" />
      <g transform="translate(0 16)">
        <path d={pad} fill="#1d2c9e" transform="translate(0 9)" />
        <path d={pad} fill="#2b3fd6" />
        <path d="M112 139h176" stroke="#6474f0" strokeWidth="7" strokeLinecap="round" />
        <path d="M94 166h18v-18h22v18h18v22h-18v18h-22v-18H94z" fill="#fff0d2" transform="translate(-8 0)" />
        <circle cx="284" cy="158" r="12" fill="#ffb52e" />
        <circle cx="284" cy="200" r="12" fill="#fff0d2" />
        <circle cx="263" cy="179" r="12" fill="#9ed6c4" />
        <circle cx="305" cy="179" r="12" fill="#d2351a" />
        <rect x="178" y="152" width="44" height="13" rx="6.5" fill="#ffb52e" />
        {[162, 238].map((x) => (
          <g key={x}>
            <circle cx={x} cy="214" r="23" fill="#1c1a22" />
            <circle cx={x} cy="210" r="16" fill="#4a4656" />
          </g>
        ))}
      </g>
    </>
  );
}

function Cubot() {
  return (
    <>
      <rect width="400" height="330" fill="#9ed6c4" />
      <circle cx="196" cy="150" r="130" fill="#b7e3d5" />
      <path d="M0 268h400v62H0z" fill="#1c8c77" />
      <path d="M0 268h400v10H0z" fill="#2aa583" />
      <ellipse cx="190" cy="300" rx="112" ry="12" fill="#0d3b36" opacity=".35" />
      {/* robot shaped like a chat bubble */}
      <path d="M190 74V46" stroke="#0d3b36" strokeWidth="8" strokeLinecap="round" />
      <circle cx="190" cy="38" r="14" fill="#d2351a" />
      <circle cx="186" cy="34" r="4" fill="#f08a70" />
      <rect x="62" y="122" width="34" height="56" rx="14" fill="#a62612" />
      <rect x="284" y="122" width="34" height="56" rx="14" fill="#a62612" />
      <path d="M118 210h70l-62 84c-6 6-14 2-13-6z" fill="#e9cf9c" />
      <rect x="80" y="70" width="220" height="164" rx="44" fill="#e9cf9c" />
      <rect x="80" y="66" width="220" height="156" rx="44" fill="#fffaf0" />
      <rect x="102" y="90" width="176" height="106" rx="28" fill="#0d3b36" />
      <path d="M118 176l64-86h22l-76 102z" fill="#17554d" />
      <path d="M134 146c4-20 28-20 32 0M214 146c4-20 28-20 32 0" fill="none" stroke="#ffb52e" strokeWidth="10" strokeLinecap="round" />
      <path d="M174 162c6 11 26 11 32 0" fill="none" stroke="#ffb52e" strokeWidth="8" strokeLinecap="round" />
      {/* the assignment */}
      <g transform="rotate(-10 60 250)">
        <rect x="22" y="194" width="76" height="96" rx="9" fill="#0d3b36" opacity=".2" transform="translate(6 7)" />
        <rect x="22" y="194" width="76" height="96" rx="9" fill="#fffaf0" />
        <path d="M36 214h48M36 230h34" stroke="#2b3fd6" strokeWidth="7" strokeLinecap="round" />
        <path d="M38 258l11 11 22-26" fill="none" stroke="#1c8c77" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* the alert on the phone */}
      <g transform="rotate(9 330 226)">
        <rect x="288" y="158" width="82" height="138" rx="16" fill="#1c1a22" />
        <rect x="296" y="168" width="66" height="118" rx="9" fill="#2aa583" />
        <path d="M304 180h42a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7h-28l-12 11v-11h-2z" fill="#fffaf0" />
        <path d="M312 196h30" stroke="#1c8c77" strokeWidth="6" strokeLinecap="round" />
        <path d="M312 266c6-5 5-12 5-18a13 13 0 0 1 26 0c0 6-1 13 5 18z" fill="#ffb52e" />
        <circle cx="330" cy="272" r="5" fill="#ffb52e" />
      </g>
      <circle cx="362" cy="152" r="19" fill="#d2351a" />
      <path d="M362 142v11" stroke="#fffaf0" strokeWidth="6" strokeLinecap="round" />
      <circle cx="362" cy="162" r="3.4" fill="#fffaf0" />
    </>
  );
}

function Wardrobe() {
  const star = (x: number, y: number, r: number, c: string) => (
    <path d={`M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z`} fill={c} />
  );
  const hook = (x: number) => <path d={`M${x} 92V80c0-5 9-6 9-14a9 9 0 0 0-18 0`} fill="none" stroke="#1c1a22" strokeWidth="5" strokeLinecap="round" />;
  return (
    <>
      <rect width="400" height="330" fill="#e8674b" />
      <path d="M56 330V130C56 52 120 8 200 8s144 44 144 122v200z" fill="#f08a70" />
      <path d="M0 272h400v58H0z" fill="#0d3b36" />
      <path d="M0 272h400v9H0z" fill="#17554d" />
      <ellipse cx="200" cy="300" rx="160" ry="14" fill="#fff0d2" />
      {/* rail */}
      <path d="M52 62v236M348 62v236" stroke="#1c1a22" strokeWidth="11" strokeLinecap="round" />
      <path d="M44 62h312" stroke="#1c1a22" strokeWidth="11" strokeLinecap="round" />
      <path d="M34 298h38M328 298h38" stroke="#1c1a22" strokeWidth="13" strokeLinecap="round" />
      <circle cx="52" cy="56" r="11" fill="#ffb52e" />
      <circle cx="348" cy="56" r="11" fill="#ffb52e" />
      {hook(112)}{hook(204)}{hook(292)}
      {/* shirt */}
      <path d="M96 90h32l28 18 10 44-22 6-6-20v72H86v-72l-6 20-22-6 10-44z" fill="#fffaf0" />
      <path d="M128 90l28 18 10 44-22 6-6-20v72h-18c8-40 8-80-2-118z" fill="#e9cf9c" />
      <path d="M96 90l16 18 16-18" fill="none" stroke="#1c8c77" strokeWidth="6" strokeLinejoin="round" />
      <path d="M86 156h52M86 176h52" stroke="#1c8c77" strokeWidth="8" />
      {/* dress */}
      <path d="M184 90l8 14q12 10 24 0l8-14 10 36-10 28 32 104q-52 18-104 0l32-104-10-28z" fill="#ffb52e" />
      <path d="M216 104l8-14 10 36-10 28 32 104q-16 6-34 8c6-52 4-110-6-162z" fill="#e89a12" />
      <path d="M184 154h40" stroke="#d2351a" strokeWidth="9" strokeLinecap="round" />
      {/* coat */}
      <path d="M274 90h36l24 20 6 78-20 4-4-30 6 84h-60l6-84-4 30-20-4 6-78z" fill="#2b3fd6" />
      <path d="M310 90l24 20 6 78-20 4-4-30 6 84h-30V130z" fill="#1d2c9e" />
      <path d="M274 90l18 44 18-44" fill="#fff0d2" />
      <circle cx="284" cy="164" r="4.5" fill="#ffb52e" />
      <circle cx="284" cy="190" r="4.5" fill="#ffb52e" />
      <circle cx="284" cy="216" r="4.5" fill="#ffb52e" />
      {/* the assistant's suggestion */}
      {star(156, 34, 21, '#fffaf0')}
      {star(250, 30, 14, '#ffb52e')}
      {star(236, 226, 17, '#fffaf0')}
      {/* shoes */}
      <path d="M92 270h20l16 14q14 2 14 14H92zM252 270h20l16 14q14 2 14 14h-50z" fill="#d2351a" transform="translate(-4 0)" />
      <path d="M88 293h50v6H88zM248 293h50v6h-50z" fill="#fffaf0" />
    </>
  );
}

const art: Record<string, () => React.JSX.Element> = { educatex: Educatex, quizior: Quizior, swiftlines: Swiftlines, excursion: Excursion, gamevault: Gamevault, cubot: Cubot, wardrobe: Wardrobe, feedback: Feedback };

export function Picture({ id, className }: { id: string; className?: string }) {
  const Art = art[id] ?? Educatex;
  return (
    <svg className={className} viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Art />
    </svg>
  );
}

/** Shown in place of the planet when 3D is not available. */
export function StillPlanet({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 640 760" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <circle cx="320" cy="500" r="246" fill="#1c8c77" />
      <circle cx="320" cy="500" r="206" fill="none" stroke="#fff0d2" strokeWidth="52" />
      <circle cx="320" cy="500" r="206" fill="none" stroke="#24393a" strokeWidth="44" />
      <circle cx="320" cy="500" r="206" fill="none" stroke="#fff0d2" strokeWidth="4" strokeDasharray="22 22" />
      <ellipse cx="320" cy="520" rx="74" ry="56" fill="#5cc3dc" />
      {[-66, -44, 44, 66, 100, -100].map((r) => <g key={r} transform={`rotate(${r} 320 500)`}>{tree(320, 256, 1.1)}</g>)}
      <g transform="translate(250 200)">
        <rect width="140" height="76" rx="16" fill="#ffb52e" />
        <path d="M0 48h140v8H0z" fill="#d2351a" />
        <path d="M14 16h24v22H14zM46 16h24v22H46zM78 16h24v22H78zM110 16h24v22h-24z" fill="#0d3b36" />
        <circle cx="34" cy="78" r="14" fill="#1c1a22" />
        <circle cx="106" cy="78" r="14" fill="#1c1a22" />
      </g>
    </svg>
  );
}
