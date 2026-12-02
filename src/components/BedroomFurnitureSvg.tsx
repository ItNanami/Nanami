import React from 'react';

interface BedroomFurnitureSvgProps {
  catalogId: string;
  color: string;
  w: number; // catalog unrotated tile width
  h: number; // catalog unrotated tile height
  tilePx: number;
}

/**
 * Handcrafted top-down architectural & stylized sci-fi interior vector art for every catalog item.
 * Drawn in unrotated local coordinates (0..w*tilePx, 0..h*tilePx) so parent rotation transforms cleanly.
 */
export const BedroomFurnitureSvg: React.FC<BedroomFurnitureSvgProps> = ({
  catalogId,
  color,
  w,
  h,
  tilePx,
}) => {
  const pxW = w * tilePx;
  const pxH = h * tilePx;
  const pad = Math.max(2, tilePx * 0.08);
  const iw = pxW - pad * 2;
  const ih = pxH - pad * 2;

  switch (catalogId) {
    case 'bed-single':
      return (
        <g>
          {/* Bed frame */}
          <rect x={pad} y={pad} width={iw} height={ih} rx={6} fill="#1e293b" stroke="#475569" strokeWidth={1.6} />
          {/* Headboard */}
          <rect x={pad} y={pad} width={iw} height={tilePx * 0.22} rx={4} fill="#334155" />
          {/* Mattress & sheet */}
          <rect x={pad + 3} y={pad + tilePx * 0.22} width={iw - 6} height={ih - tilePx * 0.28} rx={4} fill="#e2e8f0" fillOpacity={0.92} />
          {/* Pillow */}
          <rect x={pad + iw * 0.16} y={pad + tilePx * 0.28} width={iw * 0.68} height={tilePx * 0.48} rx={7} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
          {/* Blanket / duvet */}
          <rect x={pad + 3} y={pad + ih * 0.36} width={iw - 6} height={ih * 0.61} rx={4} fill={color} fillOpacity={0.85} />
          {/* Folded top edge of duvet */}
          <rect x={pad + 3} y={pad + ih * 0.36} width={iw - 6} height={tilePx * 0.26} rx={2} fill="#ffffff" fillOpacity={0.28} />
        </g>
      );

    case 'bed-king':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={7} fill="#27201a" stroke="#f5c542" strokeOpacity={0.65} strokeWidth={1.8} />
          <rect x={pad} y={pad} width={iw} height={tilePx * 0.24} rx={5} fill="#3b2f24" />
          <rect x={pad + 4} y={pad + tilePx * 0.24} width={iw - 8} height={ih - tilePx * 0.3} rx={5} fill="#f1f5f9" fillOpacity={0.92} />
          {/* Dual royal pillows */}
          <rect x={pad + iw * 0.09} y={pad + tilePx * 0.3} width={iw * 0.38} height={tilePx * 0.48} rx={7} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} />
          <rect x={pad + iw * 0.53} y={pad + tilePx * 0.3} width={iw * 0.38} height={tilePx * 0.48} rx={7} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} />
          {/* Plush quilt + decorative gold runner */}
          <rect x={pad + 4} y={pad + ih * 0.36} width={iw - 8} height={ih * 0.61} rx={5} fill={color} fillOpacity={0.84} />
          <rect x={pad + 4} y={pad + ih * 0.72} width={iw - 8} height={tilePx * 0.32} fill="#0f172a" fillOpacity={0.35} />
          <line x1={pad + 8} y1={pad + ih * 0.72} x2={pad + iw - 8} y2={pad + ih * 0.72} stroke="#fde68a" strokeOpacity={0.65} strokeWidth={1.2} />
        </g>
      );

    case 'bed-canopy':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={8} fill="#26182c" stroke={color} strokeOpacity={0.75} strokeWidth={1.8} />
          <rect x={pad + 5} y={pad + 5} width={iw - 10} height={ih - 10} rx={6} fill="#fdf2f8" fillOpacity={0.92} />
          {/* Twin fluffy pillows */}
          <rect x={pad + iw * 0.11} y={pad + tilePx * 0.26} width={iw * 0.36} height={tilePx * 0.46} rx={8} fill="#ffffff" stroke={color} strokeOpacity={0.4} />
          <rect x={pad + iw * 0.53} y={pad + tilePx * 0.26} width={iw * 0.36} height={tilePx * 0.46} rx={8} fill="#ffffff" stroke={color} strokeOpacity={0.4} />
          {/* Soft draped blanket */}
          <rect x={pad + 5} y={pad + ih * 0.35} width={iw - 10} height={ih * 0.6} rx={6} fill={color} fillOpacity={0.78} />
          {/* Sheer canopy veil corners & 4 posts */}
          <path d={`M ${pad} ${pad} L ${pad + 18} ${pad} Q ${pad + 10} ${pad + 10} ${pad} ${pad + 18} Z`} fill="#ffffff" fillOpacity={0.45} />
          <path d={`M ${pad + iw} ${pad} L ${pad + iw - 18} ${pad} Q ${pad + iw - 10} ${pad + 10} ${pad + iw} ${pad + 18} Z`} fill="#ffffff" fillOpacity={0.45} />
          <path d={`M ${pad} ${pad + ih} L ${pad + 18} ${pad + ih} Q ${pad + 10} ${pad + ih - 10} ${pad} ${pad + ih - 18} Z`} fill="#ffffff" fillOpacity={0.45} />
          <path d={`M ${pad + iw} ${pad + ih} L ${pad + iw - 18} ${pad + ih} Q ${pad + iw - 10} ${pad + ih - 10} ${pad + iw} ${pad + ih - 18} Z`} fill="#ffffff" fillOpacity={0.45} />
          {[
            [pad + 3, pad + 3],
            [pad + iw - 3, pad + 3],
            [pad + 3, pad + ih - 3],
            [pad + iw - 3, pad + ih - 3],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={3.5} fill="#fde68a" stroke="#1e293b" strokeWidth={1} />
          ))}
        </g>
      );

    case 'bed-capsule':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={iw * 0.44} fill="#0b1829" stroke={color} strokeWidth={2} />
          <rect x={pad + 6} y={pad + 8} width={iw - 12} height={ih - 16} rx={(iw - 12) * 0.42} fill={color} fillOpacity={0.22} stroke={color} strokeOpacity={0.6} strokeWidth={1.2} />
          {/* Headrest & bio-scan lines */}
          <rect x={pad + iw * 0.24} y={pad + tilePx * 0.3} width={iw * 0.52} height={tilePx * 0.34} rx={6} fill="#e2e8f0" fillOpacity={0.85} />
          <line x1={pad + 10} y1={pad + ih * 0.48} x2={pad + iw - 10} y2={pad + ih * 0.48} stroke={color} strokeWidth={1.5} strokeDasharray="4 3" />
          <line x1={pad + 10} y1={pad + ih * 0.66} x2={pad + iw - 10} y2={pad + ih * 0.66} stroke={color} strokeOpacity={0.55} strokeWidth={1.2} />
          <circle cx={pxW / 2} cy={pad + ih - 10} r={3.2} fill={color} />
        </g>
      );

    case 'desk-holo':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={5} fill="#141e33" stroke="#475569" strokeWidth={1.5} />
          {/* Triple angled holo monitors */}
          <line x1={pad + iw * 0.08} y1={pad + ih * 0.34} x2={pad + iw * 0.31} y2={pad + ih * 0.2} stroke={color} strokeWidth={3} strokeLinecap="round" />
          <line x1={pad + iw * 0.35} y1={pad + ih * 0.2} x2={pad + iw * 0.65} y2={pad + ih * 0.2} stroke={color} strokeWidth={3.2} strokeLinecap="round" />
          <line x1={pad + iw * 0.69} y1={pad + ih * 0.2} x2={pad + iw * 0.92} y2={pad + ih * 0.34} stroke={color} strokeWidth={3} strokeLinecap="round" />
          {/* Glowing holo-keyboard pad */}
          <rect x={pad + iw * 0.34} y={pad + ih * 0.48} width={iw * 0.32} height={ih * 0.34} rx={3} fill={color} fillOpacity={0.35} stroke={color} strokeOpacity={0.75} strokeWidth={1} />
          <circle cx={pad + iw * 0.78} cy={pad + ih * 0.62} r={3} fill={color} fillOpacity={0.7} />
        </g>
      );

    case 'desk-study':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill={color} fillOpacity={0.82} stroke="#f5d0a9" strokeOpacity={0.45} strokeWidth={1.4} />
          {/* Open notebook */}
          <rect x={pad + iw * 0.32} y={pad + ih * 0.22} width={iw * 0.34} height={ih * 0.56} rx={2} fill="#f8fafc" />
          <line x1={pad + iw * 0.49} y1={pad + ih * 0.22} x2={pad + iw * 0.49} y2={pad + ih * 0.78} stroke="#94a3b8" strokeWidth={1} />
          {/* Warm desk lamp */}
          <circle cx={pad + iw * 0.16} cy={pad + ih * 0.36} r={tilePx * 0.17} fill="#fde68a" stroke="#92400e" strokeWidth={1.2} />
          {/* Tea cup */}
          <circle cx={pad + iw * 0.82} cy={pad + ih * 0.55} r={tilePx * 0.11} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
        </g>
      );

    case 'vanity-mirror':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={5} fill="#27192d" stroke={color} strokeOpacity={0.7} strokeWidth={1.4} />
          {/* Illuminated mirror strip */}
          <rect x={pad + iw * 0.15} y={pad + 2} width={iw * 0.7} height={tilePx * 0.14} rx={3} fill="#fef3c7" stroke={color} strokeWidth={1} />
          {/* Perfume flacons */}
          <circle cx={pad + iw * 0.22} cy={pad + ih * 0.6} r={tilePx * 0.1} fill={color} />
          <circle cx={pad + iw * 0.36} cy={pad + ih * 0.64} r={tilePx * 0.08} fill="#fde68a" />
          <rect x={pad + iw * 0.56} y={pad + ih * 0.44} width={iw * 0.28} height={ih * 0.36} rx={3} fill="#f8fafc" fillOpacity={0.85} />
        </g>
      );

    case 'chair-ergo':
      return (
        <g>
          {/* Chair wheels / star base */}
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.42} fill="#1e293b" stroke="#475569" strokeWidth={1.2} />
          {/* Seat cushion */}
          <rect x={pad + iw * 0.16} y={pad + ih * 0.18} width={iw * 0.68} height={ih * 0.58} rx={6} fill={color} fillOpacity={0.85} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1} />
          {/* Backrest */}
          <rect x={pad + iw * 0.14} y={pad + ih * 0.66} width={iw * 0.72} height={ih * 0.22} rx={4} fill="#0f172a" stroke={color} strokeWidth={1.4} />
        </g>
      );

    case 'wardrobe-glass':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#162033" stroke={color} strokeOpacity={0.75} strokeWidth={1.6} />
          {/* Glass sliding panel dividers + interior hangers */}
          <line x1={pad + iw / 3} y1={pad} x2={pad + iw / 3} y2={pad + ih} stroke={color} strokeOpacity={0.45} strokeWidth={1.2} />
          <line x1={pad + (iw * 2) / 3} y1={pad} x2={pad + (iw * 2) / 3} y2={pad + ih} stroke={color} strokeOpacity={0.45} strokeWidth={1.2} />
          <line x1={pad + 8} y1={pxH / 2} x2={pad + iw - 8} y2={pxH / 2} stroke="#94a3b8" strokeOpacity={0.65} strokeWidth={1.6} strokeDasharray="6 4" />
        </g>
      );

    case 'bookshelf':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={3} fill={color} fillOpacity={0.86} stroke="#1e293b" strokeWidth={1.4} />
          {/* Book spines seen from top */}
          {[0.12, 0.22, 0.34, 0.48, 0.58, 0.72, 0.83].map((pos, idx) => (
            <rect
              key={idx}
              x={pad + iw * pos}
              y={pad + ih * 0.18}
              width={iw * 0.08}
              height={ih * 0.64}
              rx={1}
              fill={['#38bdf8', '#f5c542', '#f472b6', '#e2e8f0', '#34d399', '#fb923c', '#818cf8'][idx]}
              fillOpacity={0.85}
            />
          ))}
        </g>
      );

    case 'nightstand':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={4} fill={color} fillOpacity={0.85} stroke="#e2e8f0" strokeOpacity={0.35} strokeWidth={1.2} />
          {/* Small warm night lamp */}
          <circle cx={pxW * 0.5} cy={pxH * 0.46} r={iw * 0.2} fill="#fde68a" stroke="#92400e" strokeWidth={1} />
          <rect x={pad + iw * 0.24} y={pad + ih * 0.74} width={iw * 0.52} height={3} rx={1.5} fill="#0f172a" fillOpacity={0.5} />
        </g>
      );

    case 'mecha-rack':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#0b172a" stroke={color} strokeWidth={1.6} />
          {/* Three illuminated display pedestals with miniature mecha crests */}
          {[0.22, 0.5, 0.78].map((pos, idx) => (
            <g key={idx}>
              <circle cx={pad + iw * pos} cy={pxH / 2} r={ih * 0.3} fill={color} fillOpacity={0.22} stroke={color} strokeOpacity={0.75} strokeWidth={1} />
              <polygon
                points={`${pad + iw * pos},${pxH / 2 - 5} ${pad + iw * pos + 5},${pxH / 2 + 4} ${pad + iw * pos - 5},${pxH / 2 + 4}`}
                fill="#e2e8f0"
              />
            </g>
          ))}
        </g>
      );

    case 'sofa-lounge':
      return (
        <g>
          {/* Backrest */}
          <rect x={pad} y={pad} width={iw} height={ih * 0.32} rx={5} fill={color} stroke="#0f172a" strokeOpacity={0.4} strokeWidth={1.2} />
          {/* Left & Right armrests */}
          <rect x={pad} y={pad} width={iw * 0.12} height={ih} rx={4} fill={color} />
          <rect x={pad + iw * 0.88} y={pad} width={iw * 0.12} height={ih} rx={4} fill={color} />
          {/* 3 plush seat cushions */}
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={pad + iw * (0.13 + i * 0.25)}
              y={pad + ih * 0.28}
              width={iw * 0.24}
              height={ih * 0.68}
              rx={5}
              fill={color}
              fillOpacity={0.78}
              stroke="#ffffff"
              strokeOpacity={0.35}
              strokeWidth={1}
            />
          ))}
        </g>
      );

    case 'armchair':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={10} fill={color} fillOpacity={0.88} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.2} />
          <rect x={pad + 7} y={pad + 9} width={iw - 14} height={ih - 14} rx={6} fill="#0f172a" fillOpacity={0.24} />
        </g>
      );

    case 'coffee-table':
      return (
        <g>
          <rect x={pad + 2} y={pad + 3} width={iw - 4} height={ih - 6} rx={6} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.6} />
          {/* Teapot & cups */}
          <circle cx={pad + iw * 0.34} cy={pxH / 2} r={ih * 0.22} fill="#f8fafc" stroke={color} strokeWidth={1.1} />
          <circle cx={pad + iw * 0.66} cy={pxH * 0.42} r={ih * 0.12} fill="#fde68a" />
          <circle cx={pad + iw * 0.72} cy={pxH * 0.66} r={ih * 0.12} fill="#f9a8d4" />
        </g>
      );

    case 'rug-round':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) / 2} fill={color} fillOpacity={0.28} stroke={color} strokeOpacity={0.75} strokeWidth={2} />
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.36} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={1.4} strokeDasharray="5 4" />
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.16} fill={color} fillOpacity={0.35} />
        </g>
      );

    case 'rug-rect':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={8} fill={color} fillOpacity={0.25} stroke={color} strokeOpacity={0.72} strokeWidth={1.8} />
          <rect x={pad + 7} y={pad + 7} width={iw - 14} height={ih - 14} rx={5} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray="6 4" />
        </g>
      );

    case 'mini-bar':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#1e2436" stroke={color} strokeWidth={1.5} />
          {/* Espresso / tea brewer & chilled drink shelf */}
          <rect x={pad + 6} y={pad + 5} width={iw * 0.36} height={ih - 10} rx={3} fill={color} fillOpacity={0.45} />
          <circle cx={pad + iw * 0.62} cy={pxH * 0.5} r={ih * 0.22} fill="#fde68a" fillOpacity={0.85} />
          <circle cx={pad + iw * 0.82} cy={pxH * 0.5} r={ih * 0.18} fill="#67e8f9" fillOpacity={0.85} />
        </g>
      );

    case 'bathtub-spa':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={12} fill="#1e293b" stroke={color} strokeWidth={2} />
          <rect x={pad + 8} y={pad + 8} width={iw - 16} height={ih - 16} rx={10} fill={color} fillOpacity={0.38} stroke="#e0f2fe" strokeOpacity={0.65} strokeWidth={1.2} />
          {/* Water ripples & rose petals */}
          <ellipse cx={pxW * 0.44} cy={pxH * 0.5} rx={iw * 0.16} ry={ih * 0.18} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.2} />
          <circle cx={pxW * 0.68} cy={pxH * 0.42} r={3.5} fill="#f9a8d4" />
          <circle cx={pxW * 0.62} cy={pxH * 0.62} r={3} fill="#fbcfe8" />
          {/* Faucet */}
          <rect x={pad + iw - 14} y={pxH / 2 - 4} width={9} height={8} rx={2} fill="#cbd5e1" />
        </g>
      );

    case 'lamp-floor':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.52} fill={color} fillOpacity={0.22} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.32} fill={color} fillOpacity={0.85} stroke="#ffffff" strokeWidth={1.2} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.12} fill="#ffffff" />
        </g>
      );

    case 'plant-sakura':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.36} fill="#3f2732" stroke="#9d174d" strokeWidth={1.2} />
          {[
            [-0.18, -0.14],
            [0.18, -0.12],
            [0, -0.22],
            [-0.14, 0.16],
            [0.16, 0.15],
            [0, 0.02],
          ].map(([dx, dy], idx) => (
            <circle key={idx} cx={pxW / 2 + dx * iw} cy={pxH / 2 + dy * ih} r={iw * 0.16} fill={idx % 2 === 0 ? color : '#fbcfe8'} fillOpacity={0.92} />
          ))}
        </g>
      );

    case 'plant-fern':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.3} fill="#1e293b" stroke="#475569" strokeWidth={1.2} />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx={pxW / 2}
              cy={pxH / 2 - iw * 0.22}
              rx={iw * 0.11}
              ry={iw * 0.24}
              fill={color}
              fillOpacity={0.85}
              transform={`rotate(${deg} ${pxW / 2} ${pxH / 2})`}
            />
          ))}
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.11} fill="#a7f3d0" />
        </g>
      );

    case 'holo-projector':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.48} fill={color} fillOpacity={0.18} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.34} fill="#0c172b" stroke={color} strokeWidth={1.6} strokeDasharray="4 2" />
          <ellipse cx={pxW / 2} cy={pxH / 2} rx={iw * 0.28} ry={iw * 0.12} fill="none" stroke={color} strokeWidth={1.3} transform={`rotate(-28 ${pxW / 2} ${pxH / 2})`} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.12} fill={color} />
        </g>
      );

    case 'music-deck':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#161426" stroke={color} strokeWidth={1.5} />
          {/* Turntable vinyl + speaker */}
          <circle cx={pad + iw * 0.28} cy={pxH / 2} r={ih * 0.32} fill="#0f172a" stroke="#e2e8f0" strokeOpacity={0.6} strokeWidth={1.2} />
          <circle cx={pad + iw * 0.28} cy={pxH / 2} r={ih * 0.1} fill={color} />
          <circle cx={pad + iw * 0.74} cy={pxH / 2} r={ih * 0.28} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.2} />
        </g>
      );

    case 'pheromone-purifier':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={8} fill="#0c2026" stroke={color} strokeWidth={1.8} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.28} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.3} />
          <path
            d={`M ${pxW / 2 - 5} ${pxH / 2} L ${pxW / 2 + 5} ${pxH / 2} M ${pxW / 2} ${pxH / 2 - 5} L ${pxW / 2} ${pxH / 2 + 5}`}
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </g>
      );

    case 'med-suppressor':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={5} fill="#1e1522" stroke={color} strokeWidth={1.6} />
          {/* Medical cross emblem */}
          <rect x={pxW / 2 - 2.5} y={pxH / 2 - 7} width={5} height={14} rx={1.5} fill={color} />
          <rect x={pxW / 2 - 7} y={pxH / 2 - 2.5} width={14} height={5} rx={1.5} fill={color} />
        </g>
      );

    case 'weapon-rack':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#1b141c" stroke={color} strokeOpacity={0.75} strokeWidth={1.5} />
          {/* Twin glowing plasma blades mounted horizontally */}
          <line x1={pad + 10} y1={pxH * 0.36} x2={pad + iw - 10} y2={pxH * 0.36} stroke={color} strokeWidth={3} strokeLinecap="round" />
          <line x1={pad + 10} y1={pxH * 0.66} x2={pad + iw - 14} y2={pxH * 0.66} stroke="#cbd5e1" strokeWidth={2.5} strokeLinecap="round" />
          <rect x={pad + 10} y={pxH * 0.3} width={8} height={ih * 0.44} rx={2} fill="#334155" />
        </g>
      );

    case 'plush-nest':
      return (
        <g>
          {/* Soft circular blanket nest */}
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.45} fill={color} fillOpacity={0.42} stroke={color} strokeWidth={2} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.34} fill="#fdf2f8" fillOpacity={0.28} />
          {/* Cozy pillows around rim */}
          <ellipse cx={pxW * 0.34} cy={pxH * 0.34} rx={iw * 0.16} ry={ih * 0.11} fill="#ffffff" fillOpacity={0.85} transform={`rotate(-30 ${pxW * 0.34} ${pxH * 0.34})`} />
          <ellipse cx={pxW * 0.66} cy={pxH * 0.36} rx={iw * 0.15} ry={ih * 0.11} fill="#fde68a" fillOpacity={0.85} transform={`rotate(28 ${pxW * 0.66} ${pxH * 0.36})`} />
          {/* Cute bear head plushie in the middle */}
          <circle cx={pxW * 0.44} cy={pxH * 0.52} r={iw * 0.06} fill="#d97706" />
          <circle cx={pxW * 0.56} cy={pxH * 0.52} r={iw * 0.06} fill="#d97706" />
          <circle cx={pxW * 0.5} cy={pxH * 0.6} r={iw * 0.11} fill="#f59e0b" stroke="#92400e" strokeWidth={1} />
        </g>
      );

    case 'bed-bunk':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={5} fill="#1e293b" stroke={color} strokeWidth={1.6} />
          <rect x={pad + 4} y={pad + 6} width={iw - 8} height={ih - 12} rx={4} fill={color} fillOpacity={0.78} />
          <rect x={pad + iw * 0.18} y={pad + tilePx * 0.24} width={iw * 0.64} height={tilePx * 0.42} rx={6} fill="#f8fafc" />
          {/* Side ladder rungs */}
          {[0.58, 0.7, 0.82].map((ry, idx) => (
            <line key={idx} x1={pad + iw - 10} y1={pad + ih * ry} x2={pad + iw} y2={pad + ih * ry} stroke="#fde68a" strokeWidth={2} />
          ))}
        </g>
      );

    case 'bed-futon':
      return (
        <g>
          {/* Tatami mat border */}
          <rect x={pad} y={pad} width={iw} height={ih} rx={3} fill="#786b49" stroke="#a39264" strokeWidth={1.5} />
          {/* Soft floor futon & quilted blanket */}
          <rect x={pad + 5} y={pad + 6} width={iw - 10} height={ih - 12} rx={6} fill="#f8fafc" />
          <rect x={pad + iw * 0.2} y={pad + tilePx * 0.22} width={iw * 0.6} height={tilePx * 0.42} rx={7} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} />
          <rect x={pad + 5} y={pad + ih * 0.36} width={iw - 10} height={ih * 0.58} rx={6} fill={color} fillOpacity={0.85} />
        </g>
      );

    case 'desk-kotatsu':
      return (
        <g>
          {/* Quilt skirt */}
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={10} fill={color} fillOpacity={0.75} stroke="#fde68a" strokeOpacity={0.5} strokeWidth={1.4} />
          {/* Warm wooden tabletop */}
          <rect x={pad + iw * 0.16} y={pad + ih * 0.16} width={iw * 0.68} height={ih * 0.68} rx={5} fill="#78350f" stroke="#d97706" strokeWidth={1.4} />
          {/* Tangerine bowl & tea */}
          <circle cx={pxW * 0.46} cy={pxH * 0.48} r={iw * 0.12} fill="#fb923c" stroke="#fef3c7" strokeWidth={1} />
          <circle cx={pxW * 0.62} cy={pxH * 0.56} r={iw * 0.07} fill="#a7f3d0" />
        </g>
      );

    case 'piano-synth':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih * 0.66} rx={4} fill="#0f172a" stroke={color} strokeWidth={1.5} />
          {/* Ivory & ebony keyboard strip */}
          <rect x={pad + 5} y={pad + ih * 0.42} width={iw - 10} height={ih * 0.2} rx={1.5} fill="#f8fafc" />
          {[0.18, 0.28, 0.44, 0.54, 0.64, 0.8].map((kx, idx) => (
            <rect key={idx} x={pad + iw * kx} y={pad + ih * 0.42} width={2.5} height={ih * 0.12} fill="#0f172a" />
          ))}
          {/* Piano bench */}
          <rect x={pad + iw * 0.28} y={pad + ih * 0.74} width={iw * 0.44} height={ih * 0.22} rx={3} fill={color} fillOpacity={0.8} />
        </g>
      );

    case 'dresser-chest':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill={color} fillOpacity={0.88} stroke="#fde68a" strokeOpacity={0.5} strokeWidth={1.4} />
          <line x1={pad + 4} y1={pad + ih * 0.78} x2={pad + iw - 4} y2={pad + ih * 0.78} stroke="#0f172a" strokeOpacity={0.55} strokeWidth={1.4} />
          <circle cx={pad + iw * 0.3} cy={pad + ih * 0.88} r={2} fill="#fde68a" />
          <circle cx={pad + iw * 0.7} cy={pad + ih * 0.88} r={2} fill="#fde68a" />
          <rect x={pad + iw * 0.2} y={pad + ih * 0.25} width={iw * 0.28} height={ih * 0.34} rx={2} fill="#f8fafc" fillOpacity={0.8} />
          <circle cx={pad + iw * 0.72} cy={pad + ih * 0.42} r={ih * 0.18} fill="#f472b6" />
        </g>
      );

    case 'display-safe':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={5} fill="#0f172a" stroke={color} strokeWidth={1.8} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.24} fill="none" stroke={color} strokeWidth={1.5} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.09} fill="#fde68a" />
        </g>
      );

    case 'shoe-coat-rack':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill={color} fillOpacity={0.82} stroke="#cbd5e1" strokeOpacity={0.45} strokeWidth={1.3} />
          <circle cx={pad + iw * 0.24} cy={pxH / 2} r={ih * 0.26} fill="#38bdf8" fillOpacity={0.7} />
          <rect x={pad + iw * 0.52} y={pad + ih * 0.24} width={iw * 0.16} height={ih * 0.52} rx={3} fill="#1e293b" />
          <rect x={pad + iw * 0.72} y={pad + ih * 0.24} width={iw * 0.16} height={ih * 0.52} rx={3} fill="#e2e8f0" />
        </g>
      );

    case 'beanbag-gamer':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.44} fill={color} fillOpacity={0.88} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.3} />
          <ellipse cx={pxW / 2} cy={pxH * 0.56} rx={iw * 0.26} ry={ih * 0.2} fill="#0f172a" fillOpacity={0.28} />
          <circle cx={pxW / 2} cy={pxH * 0.34} r={iw * 0.12} fill="#fde68a" fillOpacity={0.9} />
        </g>
      );

    case 'hanging-chair':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.44} fill="none" stroke="#cbd5e1" strokeWidth={1.6} />
          <circle cx={pxW / 2} cy={pxH * 0.54} r={iw * 0.34} fill={color} fillOpacity={0.85} stroke="#92400e" strokeOpacity={0.5} strokeWidth={1.3} />
          <circle cx={pxW / 2} cy={pxH * 0.22} r={2.5} fill="#e2e8f0" />
        </g>
      );

    case 'tea-cart':
      return (
        <g>
          <rect x={pad + 3} y={pad + 4} width={iw - 6} height={ih - 8} rx={6} fill="#1e293b" stroke={color} strokeWidth={1.6} />
          <circle cx={pxW * 0.4} cy={pxH * 0.46} r={iw * 0.16} fill="#f8fafc" />
          <circle cx={pxW * 0.65} cy={pxH * 0.56} r={iw * 0.13} fill="#f472b6" />
        </g>
      );

    case 'aquarium-bio':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={5} fill="#082f49" stroke={color} strokeWidth={1.8} />
          <rect x={pad + 4} y={pad + 4} width={iw - 8} height={ih - 8} rx={3} fill={color} fillOpacity={0.28} />
          <ellipse cx={pad + iw * 0.32} cy={pxH * 0.46} rx={5} ry={2.5} fill="#fb923c" />
          <ellipse cx={pad + iw * 0.68} cy={pxH * 0.58} rx={4.5} ry={2.2} fill="#fde68a" />
          <circle cx={pad + iw * 0.5} cy={pxH * 0.4} r={3} fill="#34d399" />
        </g>
      );

    case 'fireplace-holo':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#1e293b" stroke="#cbd5e1" strokeOpacity={0.55} strokeWidth={1.5} />
          <rect x={pad + iw * 0.2} y={pad + ih * 0.24} width={iw * 0.6} height={ih * 0.52} rx={4} fill="#090d16" />
          <ellipse cx={pxW / 2} cy={pxH * 0.52} rx={iw * 0.22} ry={ih * 0.16} fill={color} />
          <ellipse cx={pxW / 2} cy={pxH * 0.52} rx={iw * 0.1} ry={ih * 0.09} fill="#fef08a" />
        </g>
      );

    case 'telescope-star':
      return (
        <g>
          <line x1={pxW / 2} y1={pxH / 2} x2={pad + 4} y2={pad + ih - 4} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={pxW / 2} y1={pxH / 2} x2={pad + iw - 4} y2={pad + ih - 4} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={pxW / 2} y1={pxH / 2} x2={pxW / 2} y2={pad + 4} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={pxW * 0.32} y1={pxH * 0.68} x2={pxW * 0.72} y2={pxH * 0.24} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
          <circle cx={pxW * 0.72} cy={pxH * 0.24} r={3} fill="#bae6fd" />
        </g>
      );

    case 'cat-drone-pod':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.42} fill={color} fillOpacity={0.38} stroke={color} strokeWidth={1.6} />
          {/* Curled cyber-cat head + ears */}
          <circle cx={pxW / 2} cy={pxH * 0.54} r={iw * 0.2} fill="#f8fafc" />
          <polygon points={`${pxW * 0.35},${pxH * 0.42} ${pxW * 0.41},${pxH * 0.26} ${pxW * 0.47},${pxH * 0.39}`} fill={color} />
          <polygon points={`${pxW * 0.65},${pxH * 0.42} ${pxW * 0.59},${pxH * 0.26} ${pxW * 0.53},${pxH * 0.39}`} fill={color} />
        </g>
      );

    case 'bed-round-royal':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.46} fill="#1e293b" stroke="#eab308" strokeWidth={2} />
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.39} fill="#eef2f8" />
          <path
            d={`M ${pxW * 0.14} ${pxH * 0.5} A ${iw * 0.36} ${ih * 0.36} 0 0 0 ${pxW * 0.86} ${pxH * 0.5} Z`}
            fill={color}
            fillOpacity={0.86}
          />
          <rect x={pxW * 0.34} y={pxH * 0.24} width={iw * 0.32} height={ih * 0.16} rx={4} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
          <circle cx={pxW * 0.5} cy={pxH * 0.44} r={iw * 0.09} fill="#fde68a" />
        </g>
      );

    case 'bed-loft-desk':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#1e293b" stroke="#94a3b8" strokeWidth={1.6} />
          <rect x={pad + 4} y={pad + 4} width={iw - 8} height={ih * 0.58} rx={3} fill={color} fillOpacity={0.82} />
          <rect x={pad + 7} y={pad + 6} width={iw - 14} height={ih * 0.16} rx={2} fill="#f8fafc" />
          <rect x={pad + 5} y={pad + ih * 0.68} width={iw - 10} height={ih * 0.24} rx={2} fill="#0f172a" stroke="#38bdf8" strokeWidth={1} />
          <line x1={pad + iw - 4} y1={pad + 6} x2={pad + iw - 4} y2={pad + ih - 6} stroke="#eab308" strokeWidth={2.2} />
        </g>
      );

    case 'easel-art':
      return (
        <g>
          <line x1={pxW / 2} y1={pad + 3} x2={pad + 6} y2={pad + ih - 4} stroke="#92400e" strokeWidth={2} />
          <line x1={pxW / 2} y1={pad + 3} x2={pad + iw - 6} y2={pad + ih - 4} stroke="#92400e" strokeWidth={2} />
          <rect x={pad + 5} y={pad + 7} width={iw - 10} height={ih * 0.52} rx={2} fill="#1e1b4b" stroke="#fde68a" strokeWidth={1.3} />
          <circle cx={pxW * 0.56} cy={pad + ih * 0.3} r={iw * 0.14} fill={color} />
          <circle cx={pxW * 0.35} cy={pad + ih * 0.78} r={3} fill="#f472b6" />
          <circle cx={pxW * 0.5} cy={pad + ih * 0.82} r={3} fill="#38bdf8" />
        </g>
      );

    case 'workbench-mecha':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={3} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
          <rect x={pad + 4} y={pad + 4} width={iw * 0.36} height={ih - 8} rx={2} fill="#0f172a" stroke={color} strokeWidth={1.2} />
          <circle cx={pad + iw * 0.22} cy={pxH / 2} r={ih * 0.24} fill="none" stroke={color} strokeWidth={1.4} />
          <rect x={pad + iw * 0.48} y={pad + 5} width={iw * 0.44} height={ih * 0.35} rx={2} fill="#334155" />
          <rect x={pad + iw * 0.52} y={pad + ih * 0.54} width={iw * 0.36} height={ih * 0.3} rx={2} fill={color} fillOpacity={0.65} />
        </g>
      );

    case 'cabinet-curio':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#17253b" stroke="#eab308" strokeWidth={1.6} />
          <rect x={pad + 4} y={pad + 4} width={iw - 8} height={ih - 8} rx={2} fill="#bae6fd" fillOpacity={0.22} stroke="#bae6fd" strokeOpacity={0.6} strokeWidth={1} />
          <circle cx={pad + iw * 0.28} cy={pxH / 2} r={ih * 0.22} fill={color} />
          <rect x={pad + iw * 0.46} y={pxH * 0.32} width={iw * 0.14} height={ih * 0.36} rx={2} fill="#fde68a" />
          <circle cx={pad + iw * 0.76} cy={pxH / 2} r={ih * 0.2} fill="#f472b6" />
        </g>
      );

    case 'mirror-standing':
      return (
        <g>
          <ellipse cx={pxW / 2} cy={pxH / 2} rx={iw * 0.38} ry={ih * 0.22} fill="#1e293b" stroke="#eab308" strokeWidth={1.6} />
          <rect x={pad + 5} y={pxH * 0.36} width={iw - 10} height={ih * 0.26} rx={5} fill="#e0f2fe" stroke={color} strokeWidth={1.8} />
          <line x1={pad + 9} y1={pxH * 0.48} x2={pad + iw - 9} y2={pxH * 0.48} stroke="#ffffff" strokeWidth={1.2} strokeOpacity={0.85} />
        </g>
      );

    case 'chaise-velvet':
      return (
        <g>
          <rect x={pad} y={pad + 3} width={iw} height={ih - 6} rx={9} fill={color} fillOpacity={0.88} stroke="#eab308" strokeWidth={1.5} />
          <rect x={pad + 3} y={pad + 5} width={iw * 0.26} height={ih - 10} rx={6} fill="#0f172a" fillOpacity={0.28} />
          <ellipse cx={pad + iw * 0.28} cy={pxH / 2} rx={iw * 0.08} ry={ih * 0.28} fill="#fef3c7" />
        </g>
      );

    case 'coffee-bar-espresso':
      return (
        <g>
          <rect x={pad} y={pad} width={iw} height={ih} rx={4} fill="#3f2718" stroke="#eab308" strokeWidth={1.5} />
          <rect x={pad + 4} y={pad + 4} width={iw * 0.38} height={ih - 8} rx={3} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
          <circle cx={pad + iw * 0.23} cy={pxH / 2} r={ih * 0.16} fill={color} />
          <circle cx={pad + iw * 0.62} cy={pxH * 0.44} r={ih * 0.15} fill="#f8fafc" />
          <circle cx={pad + iw * 0.8} cy={pxH * 0.58} r={ih * 0.14} fill="#fde68a" />
        </g>
      );

    case 'massage-pod':
      return (
        <g>
          <ellipse cx={pxW / 2} cy={pxH / 2} rx={iw * 0.44} ry={ih * 0.46} fill="#1e293b" stroke={color} strokeWidth={1.8} />
          <ellipse cx={pxW / 2} cy={pxH * 0.54} rx={iw * 0.32} ry={ih * 0.32} fill={color} fillOpacity={0.32} />
          <rect x={pxW * 0.36} y={pxH * 0.26} width={iw * 0.28} height={ih * 0.44} rx={6} fill="#f8fafc" fillOpacity={0.85} />
        </g>
      );

    case 'chandelier-arch':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH * 0.72} r={iw * 0.24} fill="#334155" stroke="#eab308" strokeWidth={1.5} />
          <path d={`M ${pxW / 2} ${pxH * 0.72} Q ${pxW * 0.25} ${pxH * 0.22} ${pxW / 2} ${pxH * 0.32}`} fill="none" stroke="#eab308" strokeWidth={2} />
          <circle cx={pxW / 2} cy={pxH * 0.34} r={iw * 0.2} fill={color} fillOpacity={0.88} stroke="#fef08a" strokeWidth={1.3} />
          <circle cx={pxW / 2} cy={pxH * 0.34} r={iw * 0.08} fill="#ffffff" />
        </g>
      );

    case 'terrarium-dome':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.45} fill="#064e3b" stroke="#bae6fd" strokeWidth={1.8} />
          <circle cx={pxW / 2} cy={pxH / 2} r={Math.min(iw, ih) * 0.35} fill={color} fillOpacity={0.28} />
          <circle cx={pxW * 0.42} cy={pxH * 0.46} r={iw * 0.13} fill="#34d399" />
          <circle cx={pxW * 0.62} cy={pxH * 0.56} r={iw * 0.11} fill="#a7f3d0" />
          <circle cx={pxW * 0.56} cy={pxH * 0.36} r={iw * 0.07} fill="#f472b6" />
        </g>
      );

    case 'arcade-cabinet':
      return (
        <g>
          <rect x={pad + 2} y={pad + 2} width={iw - 4} height={ih - 4} rx={4} fill="#171730" stroke={color} strokeWidth={1.8} />
          <rect x={pad + 6} y={pad + 6} width={iw - 12} height={ih * 0.45} rx={2} fill={color} fillOpacity={0.75} />
          <circle cx={pad + iw * 0.34} cy={pad + ih * 0.74} r={3} fill="#f43f5e" />
          <circle cx={pad + iw * 0.58} cy={pad + ih * 0.72} r={2.2} fill="#38bdf8" />
          <circle cx={pad + iw * 0.72} cy={pad + ih * 0.76} r={2.2} fill="#fde68a" />
        </g>
      );

    case 'aroma-fountain':
      return (
        <g>
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.44} fill="#e2e8f0" stroke="#eab308" strokeWidth={1.6} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.33} fill={color} fillOpacity={0.52} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.16} fill="#ffffff" fillOpacity={0.85} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.07} fill={color} />
        </g>
      );

    case 'vr-combat-pod':
      return (
        <g>
          <polygon
            points={`${pxW * 0.5},${pad} ${pad + iw},${pxH * 0.3} ${pad + iw},${pxH * 0.7} ${pxW * 0.5},${pad + ih} ${pad},${pxH * 0.7} ${pad},${pxH * 0.3}`}
            fill="#0f172a"
            stroke={color}
            strokeWidth={1.8}
          />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.28} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={1.4} />
          <circle cx={pxW / 2} cy={pxH / 2} r={iw * 0.1} fill="#e0f2fe" />
        </g>
      );

    default:
      return (
        <rect x={pad} y={pad} width={iw} height={ih} rx={5} fill={color} fillOpacity={0.75} stroke="#e2e8f0" strokeWidth={1.2} />
      );
  }
};
