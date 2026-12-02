import React from 'react';
import type { CustomMecha } from '../types/world';
import type { ComputedMechaStats } from '../utils/mechaLogic';
import {
  BACKPACK_BY_ID,
  CORE_BY_ID,
  FRAME_BY_ID,
  HEAD_BY_ID,
  OFFHAND_BY_ID,
  WEAPON_BY_ID,
} from '../data/mechaCatalog';

interface MechaBlueprintSvgProps {
  mecha: CustomMecha;
  stats: ComputedMechaStats;
  blueprintMode: boolean;
  showCallouts: boolean;
}

export const MechaBlueprintSvg: React.FC<MechaBlueprintSvgProps> = ({
  mecha,
  stats,
  blueprintMode,
  showCallouts,
}) => {
  const pri = blueprintMode ? '#0b182e' : mecha.primaryColor;
  const sec = blueprintMode ? '#132a4c' : mecha.secondaryColor;
  const glow = mecha.energyColor;
  const strokeMain = blueprintMode ? glow : '#0f172a';
  const strokeSub = blueprintMode ? `${glow}88` : 'rgba(255,255,255,0.22)';
  const sw = blueprintMode ? 1.5 : 1.8;

  const isHeavy = mecha.frameId === 'paladin';
  const isSlim = mecha.frameId === 'phantom';
  const isSniper = mecha.frameId === 'sniper';
  const isSeraph = mecha.frameId === 'seraph';
  const isCommand = mecha.frameId === 'command';

  // Frame-specific geometry scalars
  const shoulderW = isHeavy ? 58 : isSlim ? 34 : isSeraph ? 48 : 44;
  const torsoW = isHeavy ? 96 : isSlim ? 68 : 82;
  const legSpread = isHeavy ? 36 : isSlim ? 26 : 31;
  const legW = isHeavy ? 36 : isSlim ? 22 : 28;

  const cx = 370;
  const headY = 98;
  const torsoTop = 132;

  const frameName = FRAME_BY_ID[mecha.frameId]?.name || '';
  const headName = HEAD_BY_ID[mecha.headId]?.name || '';
  const backpackName = BACKPACK_BY_ID[mecha.backpackId]?.name || '';
  const weaponName = WEAPON_BY_ID[mecha.rightWeaponId]?.name || '';
  const offhandName = OFFHAND_BY_ID[mecha.leftOffhandId]?.name || '';
  const coreName = CORE_BY_ID[mecha.coreId]?.name || '';

  return (
    <svg
      data-testid="mecha-blueprint-svg"
      viewBox="0 0 740 500"
      className="w-full h-auto max-h-[54vh] select-none"
      role="img"
      aria-label={`Bản vẽ thiết kế cơ giáp ${mecha.name}`}
    >
      <defs>
        <pattern id="mecha-grid-minor" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" strokeOpacity="0.65" />
        </pattern>
        <pattern id="mecha-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="url(#mecha-grid-minor)" />
          <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#334155" strokeWidth="1" strokeOpacity="0.7" />
        </pattern>
        <radialGradient id="mecha-energy-halo" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor={glow} stopOpacity={blueprintMode ? '0.18' : '0.24'} />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mecha-pedestal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={glow} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#060912" stopOpacity="0" />
        </linearGradient>
        <filter id="mecha-glow-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Hangar Technical Backdrop */}
      <rect width="740" height="500" rx="12" fill={blueprintMode ? '#050c1b' : '#070c18'} />
      <rect width="740" height="500" rx="12" fill="url(#mecha-grid-major)" opacity={blueprintMode ? 0.95 : 0.45} />
      <circle cx={cx} cy="245" r="210" fill="url(#mecha-energy-halo)" />

      {/* Height Calibration Scale Ruler (Far Left Edge, isolated from callouts) */}
      <g opacity="0.78" fontFamily="monospace" fontSize="9" fill="#64748b">
        <line x1="54" y1="74" x2="54" y2="446" stroke="#334155" strokeWidth="1" />
        <line x1="48" y1="74" x2="60" y2="74" stroke={glow} strokeWidth="1.2" />
        <line x1="50" y1="260" x2="58" y2="260" stroke="#475569" strokeWidth="1" />
        <line x1="48" y1="446" x2="60" y2="446" stroke={glow} strokeWidth="1.2" />
        <text x="44" y="77" textAnchor="end" fill="#94a3b8">{stats.heightMeters}m</text>
        <text x="44" y="263" textAnchor="end">{(stats.heightMeters / 2).toFixed(1)}m</text>
        <text x="44" y="449" textAnchor="end" fill="#94a3b8">0.0m</text>
      </g>

      {/* Hangar Circular Floor Platform */}
      <g>
        <ellipse cx={cx} cy="450" rx="166" ry="20" fill="url(#mecha-pedestal)" stroke={glow} strokeOpacity="0.4" strokeWidth="1.2" />
        <ellipse cx={cx} cy="450" rx="116" ry="12" fill="none" stroke={glow} strokeOpacity="0.25" strokeDasharray="6 4" strokeWidth="1" />
        <text x={cx} y="483" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#64748b" letterSpacing="0.14em">
          {mecha.codeName || 'IMP-000'} · {frameName.toUpperCase()} · {stats.massTons} TẤN
        </text>
      </g>

      {/* ==================== 1. BACKPACK / WINGS (BEHIND TORSO) ==================== */}
      <g>
        {mecha.backpackId === 'twin-ion' && (
          <g>
            <path
              d={`M ${cx - 56} 142 L ${cx - 94} 112 L ${cx - 108} 196 L ${cx - 64} 206 Z`}
              fill={sec}
              stroke={strokeMain}
              strokeWidth={sw}
            />
            <path
              d={`M ${cx + 56} 142 L ${cx + 94} 112 L ${cx + 108} 196 L ${cx + 64} 206 Z`}
              fill={sec}
              stroke={strokeMain}
              strokeWidth={sw}
            />
            {/* Ion plasma jets */}
            <polygon points={`${cx - 100},198 ${cx - 72},204 ${cx - 88},248`} fill={glow} opacity="0.72" filter="url(#mecha-glow-soft)" />
            <polygon points={`${cx + 100},198 ${cx + 72},204 ${cx + 88},248`} fill={glow} opacity="0.72" filter="url(#mecha-glow-soft)" />
          </g>
        )}

        {mecha.backpackId === 'seraph-wings' && (
          <g>
            {[-1, 1].map((dir) => (
              <g key={dir}>
                {/* 3 Sweeping luminous wing blades per side */}
                <path
                  d={`M ${cx + dir * 40} 152 L ${cx + dir * 188} 76 L ${cx + dir * 164} 124 L ${cx + dir * 56} 170 Z`}
                  fill={glow}
                  fillOpacity={blueprintMode ? '0.2' : '0.32'}
                  stroke={glow}
                  strokeWidth="1.6"
                  filter="url(#mecha-glow-soft)"
                />
                <path
                  d={`M ${cx + dir * 44} 166 L ${cx + dir * 204} 144 L ${cx + dir * 172} 182 L ${cx + dir * 52} 184 Z`}
                  fill={glow}
                  fillOpacity={blueprintMode ? '0.16' : '0.26'}
                  stroke={glow}
                  strokeWidth="1.4"
                />
                <path
                  d={`M ${cx + dir * 42} 182 L ${cx + dir * 168} 214 L ${cx + dir * 140} 238 L ${cx + dir * 48} 196 Z`}
                  fill={sec}
                  stroke={strokeMain}
                  strokeWidth={sw}
                />
                {/* Wing armored spine */}
                <path
                  d={`M ${cx + dir * 38} 148 L ${cx + dir * 116} 104 L ${cx + dir * 102} 128 L ${cx + dir * 46} 166 Z`}
                  fill={pri}
                  stroke={strokeMain}
                  strokeWidth={sw}
                />
              </g>
            ))}
          </g>
        )}

        {mecha.backpackId === 'heavy-reactor' && (
          <g>
            <rect x={cx - 94} y="122" width="46" height="92" rx="8" fill={sec} stroke={strokeMain} strokeWidth={sw} />
            <rect x={cx + 48} y="122" width="46" height="92" rx="8" fill={sec} stroke={strokeMain} strokeWidth={sw} />
            <circle cx={cx - 71} cy="156" r="13" fill="#091124" stroke={glow} strokeWidth="2" />
            <circle cx={cx + 71} cy="156" r="13" fill="#091124" stroke={glow} strokeWidth="2" />
            <line x1={cx - 84} y1="194" x2={cx - 58} y2="194" stroke={glow} strokeWidth="2.5" />
            <line x1={cx + 58} y1="194" x2={cx + 84} y2="194" stroke={glow} strokeWidth="2.5" />
          </g>
        )}

        {mecha.backpackId === 'stealth-fins' && (
          <g>
            {[-1, 1].map((dir) => (
              <g key={dir}>
                <polygon
                  points={`${cx + dir * 36},144 ${cx + dir * 158},110 ${cx + dir * 132},144 ${cx + dir * 176},184 ${cx + dir * 50},184`}
                  fill={sec}
                  stroke={strokeMain}
                  strokeWidth={sw}
                />
                <line
                  x1={cx + dir * 56}
                  y1="146"
                  x2={cx + dir * 144}
                  y2="122"
                  stroke={glow}
                  strokeWidth="1.6"
                  opacity="0.85"
                />
              </g>
            ))}
          </g>
        )}

        {mecha.backpackId === 'rail-pods' && (
          <g>
            {[-1, 1].map((dir) => {
              const px = dir === -1 ? cx - 102 : cx + 56;
              return (
                <g key={dir}>
                  <rect x={px} y="102" width="46" height="58" rx="6" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  {[0, 1, 2].map((r) =>
                    [0, 1].map((c) => (
                      <circle
                        key={`${r}-${c}`}
                        cx={px + 14 + c * 18}
                        cy={116 + r * 15}
                        r="4.5"
                        fill="#0b1326"
                        stroke={glow}
                        strokeWidth="1.3"
                      />
                    ))
                  )}
                </g>
              );
            })}
          </g>
        )}
      </g>

      {/* ==================== 2. LEGS & LOWER CHASSIS ==================== */}
      <g>
        {/* Pelvis / Skirt Armor */}
        <polygon
          points={`${cx - torsoW * 0.44},246 ${cx + torsoW * 0.44},246 ${cx + torsoW * 0.56},284 ${cx},298 ${cx - torsoW * 0.56},284`}
          fill={sec}
          stroke={strokeMain}
          strokeWidth={sw}
        />
        <polygon
          points={`${cx - 14},250 ${cx + 14},250 ${cx + 10},294 ${cx - 10},294`}
          fill={pri}
          stroke={strokeMain}
          strokeWidth={sw}
        />

        {/* Left & Right Legs */}
        {[-1, 1].map((dir) => {
          const hipX = cx + dir * legSpread;
          const footX = cx + dir * (legSpread + 18);
          return (
            <g key={dir}>
              {/* Thigh */}
              <polygon
                points={`${hipX - legW * 0.5},278 ${hipX + legW * 0.5},278 ${hipX + dir * 8 + legW * 0.45},354 ${hipX + dir * 8 - legW * 0.45},354`}
                fill={pri}
                stroke={strokeMain}
                strokeWidth={sw}
              />
              {/* Knee Armor Guard */}
              <polygon
                points={`${hipX + dir * 8 - legW * 0.52},346 ${hipX + dir * 8 + legW * 0.52},346 ${hipX + dir * 10 + legW * 0.35},374 ${hipX + dir * 10 - legW * 0.35},374`}
                fill={sec}
                stroke={strokeMain}
                strokeWidth={sw}
              />
              <line
                x1={hipX + dir * 8 - 6}
                y1="358"
                x2={hipX + dir * 8 + 6}
                y2="358"
                stroke={glow}
                strokeWidth="2"
              />
              {/* Shin & Thruster Greave */}
              <polygon
                points={`${hipX + dir * 10 - legW * 0.46},368 ${hipX + dir * 10 + legW * 0.46},368 ${footX + legW * 0.62},434 ${footX - legW * 0.54},434`}
                fill={pri}
                stroke={strokeMain}
                strokeWidth={sw}
              />
              {/* Foot Stabilizer */}
              <polygon
                points={`${footX - legW * 0.62},432 ${footX + legW * 0.72},432 ${footX + legW * 0.88},450 ${footX - legW * 0.72},450`}
                fill={sec}
                stroke={strokeMain}
                strokeWidth={sw}
              />
            </g>
          );
        })}
      </g>

      {/* ==================== 3. TORSO, SHOULDERS & NEURAL CORE ==================== */}
      <g>
        {/* Waist Piston Core */}
        <rect x={cx - torsoW * 0.3} y="216" width={torsoW * 0.6} height="34" rx="5" fill="#111827" stroke={strokeMain} strokeWidth={sw} />
        <line x1={cx - 12} y1="220" x2={cx - 12} y2="246" stroke={strokeSub} strokeWidth="2" />
        <line x1={cx + 12} y1="220" x2={cx + 12} y2="246" stroke={strokeSub} strokeWidth="2" />

        {/* Main Armored Chest */}
        <polygon
          points={`${cx - torsoW * 0.62},${torsoTop + 8} ${cx + torsoW * 0.62},${torsoTop + 8} ${cx + torsoW * 0.48},224 ${cx - torsoW * 0.48},224`}
          fill={pri}
          stroke={strokeMain}
          strokeWidth={sw}
        />
        {/* Chest Vents & Collar */}
        <polygon
          points={`${cx - torsoW * 0.46},${torsoTop + 14} ${cx + torsoW * 0.46},${torsoTop + 14} ${cx + torsoW * 0.34},196 ${cx - torsoW * 0.34},196`}
          fill={sec}
          stroke={strokeSub}
          strokeWidth="1.2"
        />
        {/* Command Halo Ring for Command / Seraph frames */}
        {(isCommand || isSeraph) && (
          <circle
            cx={cx}
            cy={headY + 12}
            r="46"
            fill="none"
            stroke={glow}
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray={isSeraph ? '10 4' : '4 4'}
          />
        )}

        {/* Glowing Chest Neural Core */}
        <g filter="url(#mecha-glow-soft)">
          {mecha.coreId === 'spatial-singularity' || mecha.coreId === 'astral-relic' ? (
            <polygon
              points={`${cx},158 ${cx + 15},176 ${cx},194 ${cx - 15},176`}
              fill={glow}
              stroke="#ffffff"
              strokeWidth="1.2"
            />
          ) : (
            <circle cx={cx} cy="176" r="13" fill="#091124" stroke={glow} strokeWidth="3" />
          )}
          <circle cx={cx} cy="176" r="5" fill="#ffffff" opacity="0.9" />
        </g>

        {/* Left & Right Pauldrons (Shoulders) */}
        {[-1, 1].map((dir) => {
          const sx = cx + dir * (torsoW * 0.56);
          const extraSniper = isSniper && dir === 1 ? 14 : 0;
          return (
            <g key={dir}>
              <polygon
                points={`${sx},${torsoTop + 4} ${sx + dir * (shoulderW + extraSniper)},${torsoTop - (isHeavy ? 14 : 4)} ${sx + dir * (shoulderW + 8)},${torsoTop + 48} ${sx + dir * 4},${torsoTop + 44}`}
                fill={pri}
                stroke={strokeMain}
                strokeWidth={sw}
              />
              <line
                x1={sx + dir * 10}
                y1={torsoTop + 14}
                x2={sx + dir * (shoulderW - 4)}
                y2={torsoTop + 22}
                stroke={glow}
                strokeWidth="2"
                opacity="0.85"
              />
            </g>
          );
        })}
      </g>

      {/* ==================== 4. ARMS, RIGHT WEAPON & LEFT OFFHAND ==================== */}
      {/* Viewer's Left = Mecha Right Arm (Primary Weapon) */}
      <g>
        {(() => {
          const armX = cx - torsoW * 0.62 - 22;
          return (
            <>
              <rect x={armX - 11} y="182" width="22" height="46" rx="5" fill={sec} stroke={strokeMain} strokeWidth={sw} />
              <rect x={armX - 13} y="224" width="26" height="52" rx="6" fill={pri} stroke={strokeMain} strokeWidth={sw} />

              {mecha.rightWeaponId === 'plasma-blade' && (
                <g>
                  <rect x={armX - 6} y="270" width="12" height="24" rx="2" fill={sec} stroke={strokeMain} strokeWidth="1.5" />
                  <polygon
                    points={`${armX - 8},294 ${armX + 8},294 ${armX + 3},426 ${armX - 5},438`}
                    fill={glow}
                    fillOpacity="0.82"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    filter="url(#mecha-glow-soft)"
                  />
                </g>
              )}

              {mecha.rightWeaponId === 'kinetic-lance' && (
                <g>
                  <polygon
                    points={`${armX - 16},264 ${armX + 16},264 ${armX + 10},318 ${armX - 10},318`}
                    fill={sec}
                    stroke={strokeMain}
                    strokeWidth={sw}
                  />
                  <polygon
                    points={`${armX - 11},318 ${armX + 11},318 ${armX},448`}
                    fill={pri}
                    stroke={strokeMain}
                    strokeWidth={sw}
                  />
                  <line x1={armX} y1="274" x2={armX} y2="438" stroke={glow} strokeWidth="2.4" filter="url(#mecha-glow-soft)" />
                </g>
              )}

              {mecha.rightWeaponId === 'rail-rifle' && (
                <g>
                  <rect x={armX - 12} y="266" width="24" height="66" rx="4" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  <rect x={armX - 8} y="332" width="5" height="92" fill={pri} stroke={strokeMain} strokeWidth="1.3" />
                  <rect x={armX + 3} y="332" width="5" height="92" fill={pri} stroke={strokeMain} strokeWidth="1.3" />
                  <line x1={armX} y1="332" x2={armX} y2="424" stroke={glow} strokeWidth="2.5" filter="url(#mecha-glow-soft)" />
                </g>
              )}

              {mecha.rightWeaponId === 'twin-fangs' && (
                <g>
                  <rect x={armX - 14} y="272" width="28" height="22" rx="4" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  {[-10, 0, 10].map((dx) => (
                    <polygon
                      key={dx}
                      points={`${armX + dx - 3},294 ${armX + dx + 3},294 ${armX + dx - 2},356`}
                      fill={pri}
                      stroke={glow}
                      strokeWidth="1.3"
                    />
                  ))}
                </g>
              )}

              {mecha.rightWeaponId === 'heavy-cannon' && (
                <g>
                  <rect x={armX - 20} y="256" width="40" height="86" rx="6" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  <rect x={armX - 13} y="342" width="26" height="54" rx="3" fill={pri} stroke={strokeMain} strokeWidth={sw} />
                  <circle cx={armX} cy="396" r="10" fill={glow} opacity="0.85" filter="url(#mecha-glow-soft)" />
                </g>
              )}

              {mecha.rightWeaponId === 'scepter-link' && (
                <g>
                  <rect x={armX - 4} y="156" width="8" height="260" rx="3" fill={sec} stroke={strokeMain} strokeWidth="1.4" />
                  <circle cx={armX} cy="144" r="18" fill="none" stroke={glow} strokeWidth="2.4" filter="url(#mecha-glow-soft)" />
                  <polygon points={`${armX},130 ${armX + 10},144 ${armX},158 ${armX - 10},144`} fill={glow} />
                </g>
              )}
            </>
          );
        })()}
      </g>

      {/* Viewer's Right = Mecha Left Arm (Offhand / Shield) */}
      <g>
        {(() => {
          const armX = cx + torsoW * 0.62 + 22;
          return (
            <>
              <rect x={armX - 11} y="182" width="22" height="46" rx="5" fill={sec} stroke={strokeMain} strokeWidth={sw} />
              <rect x={armX - 13} y="224" width="26" height="52" rx="6" fill={pri} stroke={strokeMain} strokeWidth={sw} />

              {mecha.leftOffhandId === 'aegis-shield' && (
                <g>
                  <polygon
                    points={`${armX - 24},224 ${armX + 28},238 ${armX + 34},334 ${armX + 2},378 ${armX - 28},334`}
                    fill={sec}
                    stroke={strokeMain}
                    strokeWidth={sw}
                  />
                  <polygon
                    points={`${armX - 14},242 ${armX + 18},252 ${armX + 22},324 ${armX + 2},356 ${armX - 18},324`}
                    fill={glow}
                    fillOpacity="0.22"
                    stroke={glow}
                    strokeWidth="1.8"
                    filter="url(#mecha-glow-soft)"
                  />
                </g>
              )}

              {mecha.leftOffhandId === 'buckler-claw' && (
                <g>
                  <polygon
                    points={`${armX - 18},236 ${armX + 22},248 ${armX + 24},318 ${armX + 2},344 ${armX - 18},312`}
                    fill={sec}
                    stroke={strokeMain}
                    strokeWidth={sw}
                  />
                  <polygon points={`${armX - 8},338 ${armX + 2},344 ${armX - 4},378`} fill={pri} stroke={glow} strokeWidth="1.4" />
                  <polygon points={`${armX + 8},334 ${armX + 18},326 ${armX + 18},372`} fill={pri} stroke={glow} strokeWidth="1.4" />
                </g>
              )}

              {mecha.leftOffhandId === 'beam-dagger' && (
                <g>
                  <rect x={armX - 5} y="272" width="10" height="18" rx="2" fill={sec} stroke={strokeMain} strokeWidth="1.4" />
                  <polygon
                    points={`${armX - 6},290 ${armX + 6},290 ${armX},366`}
                    fill={glow}
                    fillOpacity="0.86"
                    stroke="#ffffff"
                    strokeWidth="1"
                    filter="url(#mecha-glow-soft)"
                  />
                </g>
              )}

              {mecha.leftOffhandId === 'drone-bay' && (
                <g>
                  <rect x={armX - 18} y="236" width="36" height="58" rx="6" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  {/* 2 Floating scout drones */}
                  {[
                    { dx: armX + 46, dy: 214 },
                    { dx: armX + 52, dy: 274 },
                  ].map((d, i) => (
                    <g key={i}>
                      <line x1={armX + 18} y1={256} x2={d.dx} y2={d.dy} stroke={glow} strokeDasharray="3 3" strokeOpacity="0.55" />
                      <polygon
                        points={`${d.dx},${d.dy - 9} ${d.dx + 12},${d.dy} ${d.dx},${d.dy + 9} ${d.dx - 12},${d.dy}`}
                        fill={pri}
                        stroke={glow}
                        strokeWidth="1.5"
                      />
                      <circle cx={d.dx} cy={d.dy} r="3" fill={glow} />
                    </g>
                  ))}
                </g>
              )}

              {mecha.leftOffhandId === 'stabilizer-pod' && (
                <g>
                  <rect x={armX - 16} y="230" width="32" height="72" rx="6" fill={sec} stroke={strokeMain} strokeWidth={sw} />
                  <line x1={armX - 8} y1="244" x2={armX + 8} y2="244" stroke={glow} strokeWidth="2" />
                  <line x1={armX - 8} y1="262" x2={armX + 8} y2="262" stroke={glow} strokeWidth="2" />
                  <line x1={armX - 8} y1="280" x2={armX + 8} y2="280" stroke={glow} strokeWidth="2" />
                </g>
              )}

              {mecha.leftOffhandId === 'gauntlet-amp' && (
                <g>
                  <rect x={armX - 17} y="234" width="34" height="58" rx="10" fill={sec} stroke={glow} strokeWidth="1.8" />
                  <circle cx={armX} cy="264" r="10" fill={glow} opacity="0.7" filter="url(#mecha-glow-soft)" />
                </g>
              )}
            </>
          );
        })()}
      </g>

      {/* ==================== 5. HEAD & SENSOR UNIT ==================== */}
      <g>
        {/* Neck joint */}
        <rect x={cx - 10} y="122" width="20" height="14" fill="#0f172a" stroke={strokeSub} strokeWidth="1" />
        {/* Head Helmet */}
        <polygon
          points={`${cx - 18},${headY - 10} ${cx + 18},${headY - 10} ${cx + 22},${headY + 14} ${cx + 12},${headY + 28} ${cx - 12},${headY + 28} ${cx - 22},${headY + 14}`}
          fill={pri}
          stroke={strokeMain}
          strokeWidth={sw}
        />

        {mecha.headId === 'visor-tactical' && (
          <polygon
            points={`${cx - 16},${headY + 4} ${cx + 16},${headY + 4} ${cx + 12},${headY + 14} ${cx - 12},${headY + 14}`}
            fill={glow}
            filter="url(#mecha-glow-soft)"
          />
        )}

        {mecha.headId === 'crown-imperial' && (
          <>
            <polygon
              points={`${cx - 20},${headY - 10} ${cx - 10},${headY - 28} ${cx},${headY - 16} ${cx + 10},${headY - 28} ${cx + 20},${headY - 10}`}
              fill={sec}
              stroke={glow}
              strokeWidth="1.4"
            />
            <rect x={cx - 14} y={headY + 6} width="28" height="7" rx="2" fill={glow} filter="url(#mecha-glow-soft)" />
          </>
        )}

        {mecha.headId === 'stealth-mono' && (
          <>
            <rect x={cx - 16} y={headY + 5} width="32" height="9" rx="4" fill="#060912" stroke={strokeSub} strokeWidth="1" />
            <circle cx={cx} cy={headY + 9.5} r="4.5" fill={glow} filter="url(#mecha-glow-soft)" />
          </>
        )}

        {mecha.headId === 'horn-valkyrie' && (
          <>
            <polygon
              points={`${cx},${headY - 8} ${cx - 34},${headY - 26} ${cx - 14},${headY - 2}`}
              fill={glow}
              stroke={strokeMain}
              strokeWidth="1"
            />
            <polygon
              points={`${cx},${headY - 8} ${cx + 34},${headY - 26} ${cx + 14},${headY - 2}`}
              fill={glow}
              stroke={strokeMain}
              strokeWidth="1"
            />
            <polygon
              points={`${cx - 15},${headY + 5} ${cx + 15},${headY + 5} ${cx + 11},${headY + 13} ${cx - 11},${headY + 13}`}
              fill={glow}
              filter="url(#mecha-glow-soft)"
            />
          </>
        )}

        {mecha.headId === 'dome-recon' && (
          <>
            <ellipse cx={cx} cy={headY - 12} rx="22" ry="8" fill={sec} stroke={glow} strokeWidth="1.4" />
            <circle cx={cx - 8} cy={headY + 9} r="3.2" fill={glow} />
            <circle cx={cx} cy={headY + 9} r="3.2" fill={glow} />
            <circle cx={cx + 8} cy={headY + 9} r="3.2" fill={glow} />
          </>
        )}
      </g>

      {/* ==================== 6. TECHNICAL CALLOUT ANNOTATIONS ==================== */}
      {showCallouts && (
        <g fontFamily="sans-serif" fontSize="10" pointerEvents="none">
          {/* Head Callout (Top Right) */}
          <polyline points={`${cx + 22},${headY + 6} 508,42 542,42`} fill="none" stroke={glow} strokeOpacity="0.65" strokeWidth="1" />
          <circle cx={cx + 22} cy={headY + 6} r="3" fill={glow} />
          <rect x="542" y="24" width="186" height="36" rx="5" fill="#060d1c" fillOpacity="0.88" stroke={glow} strokeOpacity="0.34" strokeWidth="0.9" />
          <text x="551" y="38" fill="#94a3b8" fontSize="8" fontFamily="monospace">CẢM BIẾN ĐẦU</text>
          <text x="551" y="52" fill="#f1f5f9" fontWeight="600" fontSize="9.5">{headName}</text>

          {/* Backpack Callout (Upper Left, completely clear of ruler & wings) */}
          <polyline points={`${cx - 72},118 268,42 248,42`} fill="none" stroke={glow} strokeOpacity="0.65" strokeWidth="1" />
          <circle cx={cx - 72} cy="118" r="3" fill={glow} />
          <rect x="68" y="24" width="180" height="36" rx="5" fill="#060d1c" fillOpacity="0.88" stroke={glow} strokeOpacity="0.34" strokeWidth="0.9" />
          <text x="77" y="38" fill="#94a3b8" fontSize="8" fontFamily="monospace">ĐỘNG CƠ &amp; CÁNH ĐẨY</text>
          <text x="77" y="52" fill="#f1f5f9" fontWeight="600" fontSize="9.5">{backpackName}</text>

          {/* Core Callout (Mid-Lower Right, below seraph wing span) */}
          <polyline points={`${cx + 16},176 516,244 542,244`} fill="none" stroke={glow} strokeOpacity="0.65" strokeWidth="1" />
          <circle cx={cx + 16} cy="176" r="3" fill={glow} />
          <rect x="542" y="226" width="186" height="36" rx="5" fill="#060d1c" fillOpacity="0.88" stroke={glow} strokeOpacity="0.34" strokeWidth="0.9" />
          <text x="551" y="240" fill="#94a3b8" fontSize="8" fontFamily="monospace">LÕI NĂNG LƯỢNG</text>
          <text x="551" y="254" fill="#f1f5f9" fontWeight="600" fontSize="9.5">{coreName}</text>

          {/* Right Arm Weapon Callout (Bottom Left) */}
          <polyline points={`${cx - torsoW * 0.62 - 22},328 264,384 248,384`} fill="none" stroke={glow} strokeOpacity="0.65" strokeWidth="1" />
          <circle cx={cx - torsoW * 0.62 - 22} cy="328" r="3" fill={glow} />
          <rect x="68" y="366" width="180" height="36" rx="5" fill="#060d1c" fillOpacity="0.88" stroke={glow} strokeOpacity="0.34" strokeWidth="0.9" />
          <text x="77" y="380" fill="#94a3b8" fontSize="8" fontFamily="monospace">VŨ KHÍ TAY PHẢI</text>
          <text x="77" y="394" fill="#f1f5f9" fontWeight="600" fontSize="9.5">{weaponName}</text>

          {/* Left Arm Offhand Callout (Bottom Right) */}
          <polyline points={`${cx + torsoW * 0.62 + 34},314 516,384 542,384`} fill="none" stroke={glow} strokeOpacity="0.65" strokeWidth="1" />
          <circle cx={cx + torsoW * 0.62 + 34} cy="314" r="3" fill={glow} />
          <rect x="542" y="366" width="186" height="36" rx="5" fill="#060d1c" fillOpacity="0.88" stroke={glow} strokeOpacity="0.34" strokeWidth="0.9" />
          <text x="551" y="380" fill="#94a3b8" fontSize="8" fontFamily="monospace">TRANG BỊ TAY TRÁI</text>
          <text x="551" y="394" fill="#f1f5f9" fontWeight="600" fontSize="9.5">{offhandName}</text>
        </g>
      )}
    </svg>
  );
};

interface MechaRadarChartSvgProps {
  stats: ComputedMechaStats;
  accentColor: string;
}

const RADAR_AXES: { key: keyof Pick<ComputedMechaStats, 'armor' | 'firepower' | 'mobility' | 'sync' | 'thermal' | 'output'>; label: string }[] = [
  { key: 'firepower', label: 'HỎA LỰC' },
  { key: 'mobility', label: 'CƠ ĐỘNG' },
  { key: 'sync', label: 'ĐỒNG BỘ' },
  { key: 'output', label: 'CÔNG SUẤT' },
  { key: 'thermal', label: 'TẢN NHIỆT' },
  { key: 'armor', label: 'GIÁP' },
];

export const MechaRadarChartSvg: React.FC<MechaRadarChartSvgProps> = ({
  stats,
  accentColor,
}) => {
  const cx = 130;
  const cy = 104;
  const maxR = 60;

  const pointAt = (idx: number, fraction: number) => {
    const angle = (Math.PI * 2 * idx) / RADAR_AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * fraction,
      y: cy + Math.sin(angle) * maxR * fraction,
    };
  };

  const dataPolygon = RADAR_AXES.map((axis, idx) => {
    const p = pointAt(idx, stats[axis.key] / 100);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg
      viewBox="0 0 260 208"
      className="w-48 h-36 shrink-0 select-none"
      role="img"
      aria-label="Biểu đồ radar 6 chỉ số cơ giáp"
    >
      {/* Concentric Grid Polygons */}
      {[0.33, 0.66, 1].map((ring) => (
        <polygon
          key={ring}
          points={RADAR_AXES.map((_, idx) => {
            const p = pointAt(idx, ring);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ')}
          fill="none"
          stroke="#1e293b"
          strokeWidth="1"
        />
      ))}

      {/* Axis Spokes & Labels */}
      {RADAR_AXES.map((axis, idx) => {
        const outer = pointAt(idx, 1);
        const lbl = pointAt(idx, 1.24);
        const isRight = idx === 1 || idx === 2;
        const isLeft = idx === 4 || idx === 5;
        const anchor = isRight ? 'start' : isLeft ? 'end' : 'middle';
        const dx = isRight ? 4 : isLeft ? -4 : 0;
        const dy = idx === 0 ? -4 : idx === 3 ? 10 : 3;
        return (
          <g key={axis.key}>
            <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#1e293b" strokeWidth="1" />
            <text
              x={lbl.x + dx}
              y={lbl.y + dy}
              textAnchor={anchor}
              fontSize="9"
              fontFamily="monospace"
              fill="#94a3b8"
            >
              {axis.label}
            </text>
          </g>
        );
      })}

      {/* Live Stat Polygon */}
      <polygon
        points={dataPolygon}
        fill={accentColor}
        fillOpacity="0.2"
        stroke={accentColor}
        strokeWidth="2"
      />
      {RADAR_AXES.map((axis, idx) => {
        const p = pointAt(idx, stats[axis.key] / 100);
        return <circle key={axis.key} cx={p.x} cy={p.y} r="3" fill={accentColor} />;
      })}
    </svg>
  );
};
