import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Edit3,
  FileText,
  Info,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Character, Faction, Relationship } from '../types/world';
import { STAGE_LABELS } from '../data/defaultWorld';
import {
  getCasteRingColor,
  getCasteTextClass,
  getFactionById,
  getInitials,
  getRelationshipColor,
  getVisibleCaste,
} from '../utils/worldLogic';
import {
  type CameraTransform,
  type Point2D,
  GRAPH_WORLD_HEIGHT,
  GRAPH_WORLD_WIDTH,
  computeCircularGraphLayout,
  computeFitCamera,
  screenToWorld,
  zoomAroundPoint,
} from '../utils/relationshipGraphLogic';
import { AvatarBadge } from './AvatarBadge';

interface RelationshipViewProps {
  characters: Character[];
  factions: Faction[];
  gmMode: boolean;
  onOpenDossier: (charId: string) => void;
  onOpenCharEditor: (charId: string) => void;
}

interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  rel: Relationship;
  reverseRel?: Relationship;
}

export const RelationshipView: React.FC<RelationshipViewProps> = ({
  characters,
  factions,
  gmMode,
  onOpenDossier,
  onOpenCharEditor,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 960, height: 640 });
  const [typeFilter, setTypeFilter] = useState('');
  const [positions, setPositions] = useState<Record<string, Point2D>>(() =>
    computeCircularGraphLayout(characters.map((c) => c.id))
  );
  const [camera, setCamera] = useState<CameraTransform>({ x: 0, y: 0, zoom: 1 });
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const cameraRef = useRef<CameraTransform>(camera);
  cameraRef.current = camera;

  const positionsRef = useRef<Record<string, Point2D>>(positions);
  positionsRef.current = positions;

  const hasAutoFittedRef = useRef(false);
  const prevViewportRef = useRef({ width: 0, height: 0 });
  const hasCustomDragRef = useRef(false);
  const suppressClickRef = useRef(false);

  // Unified pointer interaction refs (pan canvas, drag node, or 2-finger pinch zoom)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    anchorWorld: Point2D;
  } | null>(null);
  const interactionRef = useRef<
    | {
        mode: 'pan';
        pointerId: number;
        startClientX: number;
        startClientY: number;
        startCamX: number;
        startCamY: number;
        moved: boolean;
      }
    | {
        mode: 'node';
        pointerId: number;
        nodeId: string;
        startClientX: number;
        startClientY: number;
        offsetWorldX: number;
        offsetWorldY: number;
        moved: boolean;
      }
    | null
  >(null);

  const fitCameraToNodes = useCallback(
    (pts: Record<string, Point2D>, vw: number, vh: number) => {
      const padding = vw < 640 ? 68 : 112;
      setCamera(computeFitCamera(pts, vw, vh, padding));
    },
    []
  );

  // Measure canvas container cleanly across mobile orientation changes, resizes, and fullscreen
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = Math.max(260, el.clientWidth);
      const h = Math.max(240, el.clientHeight);
      setViewport((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    document.addEventListener('fullscreenchange', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
      document.removeEventListener('fullscreenchange', updateSize);
    };
  }, []);

  // Sync character node positions in spacious virtual world space
  useEffect(() => {
    setPositions((prev) => {
      const ids = characters.map((c) => c.id);
      const missing = ids.some((id) => !prev[id]);
      const extra = Object.keys(prev).some((id) => !ids.includes(id));
      if (Object.keys(prev).length === 0 || (!hasCustomDragRef.current && (missing || extra))) {
        return computeCircularGraphLayout(ids);
      }
      if (!missing && !extra) return prev;

      const fresh = computeCircularGraphLayout(ids);
      const merged: Record<string, Point2D> = {};
      for (const id of ids) {
        merged[id] = prev[id] || fresh[id];
      }
      return merged;
    });
  }, [characters]);

  // Auto-fit camera on initial mount and whenever viewport aspect/size changes significantly
  useEffect(() => {
    if (viewport.width <= 0 || viewport.height <= 0) return;
    const prev = prevViewportRef.current;
    const majorResize =
      !hasAutoFittedRef.current ||
      Math.abs(prev.width - viewport.width) > 40 ||
      Math.abs(prev.height - viewport.height) > 60;

    if (majorResize) {
      hasAutoFittedRef.current = true;
      prevViewportRef.current = viewport;
      fitCameraToNodes(positionsRef.current, viewport.width, viewport.height);
    }
  }, [viewport, fitCameraToNodes]);

  // Pointer handlers for unified touch + mouse panning, 2-finger pinch zoom, and node dragging
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-rel-ui="true"]')) return;

    const el = containerRef.current;
    if (!el) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Enter 2-finger pinch zoom when a second touch lands
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const rect = el.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      pinchRef.current = {
        startDist: dist,
        startZoom: cameraRef.current.zoom,
        anchorWorld: screenToWorld(midX, midY, cameraRef.current),
      };
      interactionRef.current = null;
      return;
    }

    if (activePointersRef.current.size === 1) {
      interactionRef.current = {
        mode: 'pan',
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCamX: cameraRef.current.x,
        startCamY: cameraRef.current.y,
        moved: false,
      };
    }
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, charId: string) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const el = containerRef.current;
    const pos = positionsRef.current[charId];
    if (!el || !pos) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size >= 2) return;

    const rect = el.getBoundingClientRect();
    const worldPt = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, cameraRef.current);
    interactionRef.current = {
      mode: 'node',
      pointerId: e.pointerId,
      nodeId: charId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      offsetWorldX: worldPt.x - pos.x,
      offsetWorldY: worldPt.y - pos.y,
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch-to-zoom with 2 fingers
    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const rect = el.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const scaleRatio = dist / pinchRef.current.startDist;
      const nextZoom = Math.max(0.35, Math.min(2.4, Number((pinchRef.current.startZoom * scaleRatio).toFixed(3))));
      const anchor = pinchRef.current.anchorWorld;
      setCamera({
        x: Math.round(midX - anchor.x * nextZoom),
        y: Math.round(midY - anchor.y * nextZoom),
        zoom: nextZoom,
      });
      return;
    }

    const active = interactionRef.current;
    if (!active || active.pointerId !== e.pointerId) return;

    const dx = e.clientX - active.startClientX;
    const dy = e.clientY - active.startClientY;
    if (!active.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      active.moved = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic test events
      }
    }

    if (active.mode === 'pan') {
      setCamera((prev) => ({
        ...prev,
        x: Math.round(active.startCamX + dx),
        y: Math.round(active.startCamY + dy),
      }));
    } else if (active.mode === 'node') {
      const rect = el.getBoundingClientRect();
      const worldPt = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, cameraRef.current);
      const nx = Math.round(worldPt.x - active.offsetWorldX);
      const ny = Math.round(worldPt.y - active.offsetWorldY);
      hasCustomDragRef.current = true;
      const targetId = active.nodeId;
      setPositions((prev) => ({ ...prev, [targetId]: { x: nx, y: ny } }));
    }
  };

  const handleStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    const active = interactionRef.current;
    if (active && active.pointerId === e.pointerId) {
      if (active.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 40);
      }
      interactionRef.current = null;
    }

    try {
      if (containerRef.current?.hasPointerCapture(e.pointerId)) {
        containerRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const anchorX = e.clientX - rect.left;
    const anchorY = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setCamera((prev) => zoomAroundPoint(prev, prev.zoom * factor, anchorX, anchorY));
  };

  const handleZoomStep = (factor: number) => {
    setCamera((prev) =>
      zoomAroundPoint(prev, prev.zoom * factor, viewport.width / 2, viewport.height / 2)
    );
  };

  const handleCenterView = () => {
    fitCameraToNodes(positionsRef.current, viewport.width, viewport.height);
  };

  const handleResetLayout = () => {
    hasCustomDragRef.current = false;
    const fresh = computeCircularGraphLayout(characters.map((c) => c.id));
    setPositions(fresh);
    fitCameraToNodes(fresh, viewport.width, viewport.height);
  };

  const selectCharacter = (charId: string) => {
    if (suppressClickRef.current) return;
    setSelectedCharId(charId);
    setSelectedEdgeId(null);
    if (viewport.width < 768) {
      setMobileInspectorOpen(true);
    }
  };

  const selectEdge = (edgeId: string) => {
    if (suppressClickRef.current) return;
    setSelectedEdgeId(edgeId);
    setSelectedCharId(null);
    if (viewport.width < 768) {
      setMobileInspectorOpen(true);
    }
  };

  // Deduplicated visible edges
  const edges = useMemo<GraphEdge[]>(() => {
    const charMap = new Map(characters.map((c) => [c.id, c]));
    const seenPairs = new Map<string, GraphEdge>();

    for (const c of characters) {
      for (const rel of c.relationships || []) {
        if (!charMap.has(rel.targetId)) continue;
        if (!gmMode && rel.type.includes('Bí mật')) continue;
        if (typeFilter && !rel.type.includes(typeFilter)) continue;

        const pairKey = [c.id, rel.targetId].sort().join('--');
        const existing = seenPairs.get(pairKey);
        if (existing) {
          existing.reverseRel = rel;
        } else {
          seenPairs.set(pairKey, {
            id: pairKey,
            sourceId: c.id,
            targetId: rel.targetId,
            rel,
          });
        }
      }
    }
    return Array.from(seenPairs.values());
  }, [characters, gmMode, typeFilter]);

  const worldCenterX = GRAPH_WORLD_WIDTH / 2;
  const worldCenterY = GRAPH_WORLD_HEIGHT / 2;

  // Compute curved Bezier paths and collision-free edge label coordinates in spacious world space
  const edgeGeometries = useMemo(() => {
    const allNodes = characters
      .map((c) => ({ id: c.id, pos: positions[c.id] }))
      .filter((n): n is { id: string; pos: Point2D } => Boolean(n.pos));

    const obstacleRects: { x: number; y: number; w: number; h: number }[] = characters
      .map((c) => {
        const pos = positions[c.id];
        if (!pos) return null;
        const nameplateOffsetY = pos.y < worldCenterY - 12 ? -45 : 44;
        const displayName = c.name.length > 18 ? `${c.name.slice(0, 17)}…` : c.name;
        const nameBoxW = Math.max(114, Math.round(displayName.length * 7.2 + 24));
        return { x: pos.x, y: pos.y + nameplateOffsetY, w: nameBoxW, h: 26 };
      })
      .filter((r): r is { x: number; y: number; w: number; h: number } => Boolean(r));

    return edges.map((edge) => {
      const p1 = positions[edge.sourceId];
      const p2 = positions[edge.targetId];
      if (!p1 || !p2) return null;

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;

      let curveOffset = 0;
      let nearestObstructionDist = Infinity;
      let pushSign = 1;

      for (const node of allNodes) {
        if (node.id === edge.sourceId || node.id === edge.targetId) continue;
        const vx = node.pos.x - p1.x;
        const vy = node.pos.y - p1.y;
        const t = Math.max(0.1, Math.min(0.9, (vx * dx + vy * dy) / (len * len)));
        const projX = p1.x + t * dx;
        const projY = p1.y + t * dy;
        const dist = Math.hypot(node.pos.x - projX, node.pos.y - projY);
        if (dist < 76 && dist < nearestObstructionDist) {
          nearestObstructionDist = dist;
          const side = (node.pos.x - projX) * nx + (node.pos.y - projY) * ny;
          pushSign = side >= 0 ? -1 : 1;
        }
      }

      if (nearestObstructionDist < 76) {
        curveOffset = pushSign * Math.min(128, 96 + (76 - nearestObstructionDist));
      } else {
        const toCenterX = worldCenterX - mx;
        const toCenterY = worldCenterY - my;
        const dot = toCenterX * nx + toCenterY * ny;
        curveOffset = (dot >= 0 ? 1 : -1) * Math.min(42, len * 0.09);
      }

      const cpx = mx + nx * curveOffset;
      const cpy = my + ny * curveOffset;

      let lx = 0.25 * p1.x + 0.5 * cpx + 0.25 * p2.x;
      let ly = 0.25 * p1.y + 0.5 * cpy + 0.25 * p2.y;

      const labelText = `${edge.rel.type.split('/')[0].trim()}${
        edge.rel.stage > 0 ? ` · GĐ${edge.rel.stage}` : ''
      }`;
      const boxW = Math.max(88, Math.round(labelText.length * 6.8 + 24));
      const boxH = 24;

      for (let iter = 0; iter < 10; iter++) {
        let nudged = false;
        for (const node of allNodes) {
          const ndx = lx - node.pos.x;
          const ndy = ly - node.pos.y;
          const dist = Math.hypot(ndx, ndy);
          const minClear = 62;
          if (dist < minClear) {
            const ux = dist > 1 ? ndx / dist : nx;
            const uy = dist > 1 ? ndy / dist : ny;
            lx += ux * (minClear - dist + 10);
            ly += uy * (minClear - dist + 10);
            nudged = true;
          }
        }
        for (const other of obstacleRects) {
          const overlapX = (boxW + other.w) / 2 + 10 - Math.abs(lx - other.x);
          const overlapY = (boxH + other.h) / 2 + 8 - Math.abs(ly - other.y);
          if (overlapX > 0 && overlapY > 0) {
            ly += ly >= other.y ? overlapY : -overlapY;
            nudged = true;
          }
        }
        if (!nudged) break;
      }

      obstacleRects.push({ x: lx, y: ly, w: boxW, h: boxH });

      const pathD = `M ${p1.x} ${p1.y} Q ${Math.round(cpx)} ${Math.round(cpy)} ${p2.x} ${p2.y}`;

      return {
        edge,
        pathD,
        lx: Math.round(lx),
        ly: Math.round(ly),
        boxW,
        boxH,
        labelText,
      };
    });
  }, [edges, characters, positions, worldCenterX, worldCenterY]);

  const selectedChar = useMemo(
    () => characters.find((c) => c.id === selectedCharId) || null,
    [characters, selectedCharId]
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  const renderInspectorBody = () => (
    <>
      {selectedEdge ? (
        (() => {
          const c1 = characters.find((c) => c.id === selectedEdge.sourceId);
          const c2 = characters.find((c) => c.id === selectedEdge.targetId);
          if (!c1 || !c2) return null;
          const color = getRelationshipColor(selectedEdge.rel.type);
          return (
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#10192e] border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold" style={{ color }}>
                    {selectedEdge.rel.type}
                  </span>
                  {selectedEdge.rel.stage > 0 && (
                    <span className="text-[11px] font-mono text-pink-300">
                      {STAGE_LABELS[selectedEdge.rel.stage]}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AvatarBadge character={c1} gmMode={gmMode} size="sm" />
                    <span className="text-xs font-semibold text-slate-100 truncate">{c1.name}</span>
                  </div>
                  <span className="text-slate-500 text-xs">↔</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AvatarBadge character={c2} gmMode={gmMode} size="sm" />
                    <span className="text-xs font-semibold text-slate-100 truncate">{c2.name}</span>
                  </div>
                </div>

                {selectedEdge.rel.bioReaction && (
                  <div className="text-xs text-pink-200 pt-2 border-t border-slate-800/80">
                    <span className="text-slate-400">Phản ứng sinh học: </span>
                    {selectedEdge.rel.bioReaction}
                  </div>
                )}

                {selectedEdge.rel.note && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedEdge.rel.note}
                  </p>
                )}

                {selectedEdge.reverseRel && selectedEdge.reverseRel.note !== selectedEdge.rel.note && (
                  <div className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                    <strong className="text-slate-200">Góc nhìn của {c2.name}: </strong>
                    {selectedEdge.reverseRel.note}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDossier(c1.id)}
                  className="flex-1 px-2.5 py-2 rounded border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 cursor-pointer"
                >
                  Hồ sơ {c1.name.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDossier(c2.id)}
                  className="flex-1 px-2.5 py-2 rounded border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 cursor-pointer"
                >
                  Hồ sơ {c2.name.split(' ')[0]}
                </button>
              </div>
            </div>
          );
        })()
      ) : selectedChar ? (
        (() => {
          const fac = getFactionById(factions, selectedChar.factionId);
          const visCaste = getVisibleCaste(selectedChar, gmMode);
          const visibleRels = (selectedChar.relationships || []).filter(
            (r) => gmMode || !r.type.includes('Bí mật')
          );
          return (
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#10192e] border border-slate-800">
                <div className="flex items-center gap-3">
                  <AvatarBadge character={selectedChar} gmMode={gmMode} size="md" rounded="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-50 truncate">
                      {selectedChar.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      <span className={`font-semibold ${getCasteTextClass(visCaste)}`}>
                        {visCaste}
                      </span>
                      <span className="mx-1 text-slate-600">·</span>
                      <span>
                        {fac.icon} {fac.name}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => onOpenDossier(selectedChar.id)}
                    className="flex-1 px-2.5 py-2 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Xem Hồ sơ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCharEditor(selectedChar.id)}
                    className="px-2.5 py-2 rounded border border-slate-700 text-slate-200 hover:border-cyan-400 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Sửa Quan hệ</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  Các mối liên kết ({visibleRels.length})
                </div>
                {visibleRels.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có liên kết công khai nào.</p>
                ) : (
                  visibleRels.map((r, idx) => {
                    const target = characters.find((x) => x.id === r.targetId);
                    if (!target) return null;
                    return (
                      <div
                        key={`${r.targetId}-${idx}`}
                        className="p-2.5 rounded-lg bg-[#0d1528] border border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <strong className="text-slate-100">{target.name}</strong>
                          <span
                            className="font-medium text-right"
                            style={{ color: getRelationshipColor(r.type) }}
                          >
                            {r.type}
                          </span>
                        </div>
                        {r.stage > 0 && (
                          <div className="text-[11px] text-pink-300">
                            {STAGE_LABELS[r.stage]}
                          </div>
                        )}
                        {r.bioReaction && (
                          <div className="text-[11px] text-slate-400">
                            Phản ứng: {r.bioReaction}
                          </div>
                        )}
                        {r.note && <p className="text-xs text-slate-300">{r.note}</p>}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()
      ) : (
        <p className="text-xs text-slate-400 leading-relaxed">
          Chạm hoặc kéo nền bản đồ để di chuyển, dùng hai ngón tay hoặc nút phóng to/thu nhỏ để xem
          rõ từng nhánh. Nhấn vào nhân vật hoặc đường nối để xem chi tiết quan hệ và phản ứng sinh
          học Pheromone.
        </p>
      )}

      {/* Legend */}
      <div className="mt-auto pt-4 border-t border-slate-800 space-y-2 text-xs">
        <div className="font-semibold text-slate-300">Chú giải Đường nối</div>
        <div className="space-y-1.5 text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#f5c542] inline-block shrink-0" />
            <span>Hôn ước / Liên hôn Chính trị</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#f472b6] inline-block shrink-0" />
            <span>Tình cảm / Đánh dấu Sinh học</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#38bdf8] inline-block shrink-0" />
            <span>Đồng đội / Đồng minh / Cấp trên</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#f43f5e] inline-block shrink-0" />
            <span>Kẻ thù / Cạnh tranh / Bài xích</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t border-dashed border-[#a855f7] inline-block shrink-0" />
            <span>Bí mật / Theo dõi / Trùng tộc (GM)</span>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <main className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden bg-[#060912]">
      {/* Left/Main Interactive Relationship Map Column */}
      <section className="flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
        {/* Dedicated Non-Overlapping Top Control Bar */}
        <div className="shrink-0 bg-[#0b1224] border-b border-slate-800 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
            <span className="hidden lg:inline text-xs font-semibold text-cyan-300 whitespace-nowrap">
              Mạng lưới Quan hệ
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Lọc theo loại mối quan hệ"
              className="min-w-0 flex-1 sm:flex-initial bg-[#070b16] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
            >
              <option value="">Tất cả loại quan hệ ({edges.length})</option>
              <option value="Hôn ước / Liên hôn">Hôn ước / Liên hôn</option>
              <option value="Tình cảm / Tri kỷ">Tình cảm / Tri kỷ</option>
              <option value="Đánh dấu Tạm thời">Đánh dấu Tạm thời</option>
              <option value="Đánh dấu Vĩnh viễn">Đánh dấu Vĩnh viễn</option>
              <option value="Đồng đội / Đồng minh">Đồng đội / Đồng minh</option>
              <option value="Đối thủ / Thù địch">Đối thủ / Thù địch</option>
              <option value="Bí mật / Thao túng">Bí mật / Thao túng</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleResetLayout}
              className="px-2.5 py-1.5 rounded border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Xếp lại sơ đồ vòng tròn và căn giữa"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Xếp lại vòng tròn</span>
              <span className="sm:hidden">Xếp lại</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileInspectorOpen((v) => !v)}
              aria-expanded={mobileInspectorOpen}
              data-testid="rel-mobile-inspector-btn"
              className={`md:hidden px-2.5 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mobileInspectorOpen || selectedChar || selectedEdge
                  ? 'border-cyan-500/70 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-[#070b16] text-slate-200'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Chi tiết</span>
            </button>
          </div>
        </div>

        {/* Full-Height Pan & Zoom SVG Stage */}
        <div
          ref={containerRef}
          data-testid="relationship-canvas"
          data-camera-x={camera.x}
          data-camera-y={camera.y}
          data-camera-zoom={camera.zoom}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerEnd}
          onPointerCancel={handleStagePointerEnd}
          onWheel={handleStageWheel}
          className="flex-1 min-h-0 relative overflow-hidden bg-[radial-gradient(circle_at_center,#0c152d_0%,#060912_78%)] select-none touch-none cursor-grab active:cursor-grabbing"
        >
          <svg
            width={viewport.width}
            height={viewport.height}
            className="block w-full h-full"
            role="img"
            aria-label="Sơ đồ mạng lưới mối quan hệ nhân vật"
          >
            <defs>
              <pattern
                id="rel-grid"
                width={60 * camera.zoom}
                height={60 * camera.zoom}
                patternUnits="userSpaceOnUse"
                x={camera.x % (60 * camera.zoom)}
                y={camera.y % (60 * camera.zoom)}
              >
                <path
                  d={`M ${60 * camera.zoom} 0 L 0 0 0 ${60 * camera.zoom}`}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.05)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width={viewport.width} height={viewport.height} fill="url(#rel-grid)" />

            {/* Camera Transform Group */}
            <g transform={`translate(${camera.x}, ${camera.y}) scale(${camera.zoom})`}>
              {/* Layer 1: Curved Edges */}
              <g>
                {edgeGeometries.map((geom) => {
                  if (!geom) return null;
                  const { edge, pathD } = geom;
                  const color = getRelationshipColor(edge.rel.type);
                  const isSelected = selectedEdgeId === edge.id;
                  const isRelatedToSelectedChar =
                    selectedCharId === edge.sourceId || selectedCharId === edge.targetId;
                  const isSecret = edge.rel.type.includes('Bí mật');

                  return (
                    <g
                      key={edge.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectEdge(edge.id);
                      }}
                      className="cursor-pointer"
                    >
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth="22" />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={color}
                        strokeWidth={isSelected || isRelatedToSelectedChar ? 3.8 : 2.4}
                        strokeDasharray={isSecret ? '7 5' : undefined}
                        strokeOpacity={
                          selectedEdgeId && !isSelected
                            ? 0.25
                            : selectedCharId && !isRelatedToSelectedChar
                            ? 0.25
                            : 0.9
                        }
                      />
                    </g>
                  );
                })}
              </g>

              {/* Layer 2: Edge Labels */}
              <g>
                {edgeGeometries.map((geom) => {
                  if (!geom) return null;
                  const { edge, lx, ly, boxW, boxH, labelText } = geom;
                  const color = getRelationshipColor(edge.rel.type);
                  const isSelected = selectedEdgeId === edge.id;
                  const isRelatedToSelectedChar =
                    selectedCharId === edge.sourceId || selectedCharId === edge.targetId;
                  const dimmed =
                    (selectedEdgeId && !isSelected) ||
                    (selectedCharId && !isRelatedToSelectedChar);

                  return (
                    <g
                      key={`lbl-${edge.id}`}
                      transform={`translate(${lx}, ${ly})`}
                      opacity={dimmed ? 0.3 : 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectEdge(edge.id);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={-boxW / 2}
                        y={-boxH / 2}
                        width={boxW}
                        height={boxH}
                        rx="6"
                        fill="#080e1f"
                        fillOpacity="0.96"
                        stroke={color}
                        strokeOpacity={isSelected ? 1 : 0.72}
                        strokeWidth={isSelected ? 1.8 : 1.1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#f1f5f9"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Layer 3: Character Nodes (Outward Nameplates) */}
              <g>
                {characters.map((c) => {
                  const pos = positions[c.id];
                  if (!pos) return null;
                  const caste = getVisibleCaste(c, gmMode);
                  const ring = getCasteRingColor(caste);
                  const isSelected = selectedCharId === c.id;
                  const nameplateOffsetY = pos.y < worldCenterY - 12 ? -45 : 44;
                  const displayName = c.name.length > 18 ? `${c.name.slice(0, 17)}…` : c.name;
                  const nameBoxW = Math.max(114, Math.round(displayName.length * 7.2 + 24));

                  return (
                    <g
                      key={c.id}
                      data-testid={`rel-node-${c.id}`}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onPointerDown={(e) => handleNodePointerDown(e, c.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectCharacter(c.id);
                      }}
                      className="cursor-grab active:cursor-grabbing"
                    >
                      {isSelected && (
                        <circle
                          r="37"
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2.4"
                          strokeOpacity="0.75"
                        />
                      )}
                      <circle r="29" fill="#0b1328" stroke={ring} strokeWidth="2.8" />
                      {c.avatar ? (
                        <>
                          <clipPath id={`clip-${c.id}`}>
                            <circle r="26" />
                          </clipPath>
                          <image
                            href={c.avatar}
                            x="-26"
                            y="-26"
                            width="52"
                            height="52"
                            preserveAspectRatio="xMidYMid slice"
                            clipPath={`url(#clip-${c.id})`}
                          />
                        </>
                      ) : (
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={ring}
                          fontSize="13.5"
                          fontWeight="700"
                        >
                          {getInitials(c.name)}
                        </text>
                      )}

                      <g transform={`translate(0, ${nameplateOffsetY})`}>
                        <rect
                          x={-nameBoxW / 2}
                          y="-13"
                          width={nameBoxW}
                          height="26"
                          rx="6"
                          fill="#080e1f"
                          fillOpacity="0.96"
                          stroke={isSelected ? '#38bdf8' : '#1e293b'}
                          strokeWidth={isSelected ? 1.4 : 1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#f8fafc"
                          fontSize="11.5"
                          fontWeight="600"
                        >
                          {displayName}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          {/* Bottom-Left Camera Controls (Pan/Zoom/Recenter) */}
          <div
            data-rel-ui="true"
            className="absolute bottom-3 left-3 z-10 flex items-center gap-1 bg-[#0b1224]/95 border border-slate-700/80 rounded-lg p-1 shadow-lg"
          >
            <button
              type="button"
              onClick={() => handleZoomStep(1.22)}
              aria-label="Phóng to sơ đồ quan hệ"
              className="w-8 h-8 rounded flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(0.82)}
              aria-label="Thu nhỏ sơ đồ quan hệ"
              className="w-8 h-8 rounded flex items-center justify-center text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-1.5 text-[11px] font-mono tabular-nums text-slate-400">
              {Math.round(camera.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleCenterView}
              aria-label="Căn giữa sơ đồ quan hệ"
              className="px-2.5 h-8 rounded flex items-center gap-1 text-xs text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors cursor-pointer border-l border-slate-800 ml-0.5"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Căn giữa</span>
            </button>
          </div>

          {/* Mobile Slide-Up Bottom Sheet Inspector */}
          {mobileInspectorOpen && (
            <div
              data-rel-ui="true"
              className="md:hidden absolute inset-0 z-20 flex flex-col justify-end bg-slate-950/60"
              onClick={() => setMobileInspectorOpen(false)}
            >
              <div
                data-testid="rel-mobile-sheet"
                className="bg-[#0b1224] border-t border-slate-700 rounded-t-2xl max-h-[64vh] flex flex-col overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <span className="text-xs font-semibold text-cyan-300">
                    Chi tiết Liên kết &amp; Phân tích
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileInspectorOpen(false)}
                    aria-label="Đóng bảng chi tiết quan hệ"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 overflow-y-auto flex flex-col gap-4">
                  {renderInspectorBody()}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Desktop Right Relationship Inspector Sidebar */}
      <aside className="hidden md:flex md:w-80 lg:w-96 shrink-0 bg-[#0b1224] border-l border-slate-800 p-4 overflow-y-auto flex-col gap-4">
        <div className="text-xs font-semibold text-cyan-300">Chi tiết Liên kết &amp; Phân tích</div>
        {renderInspectorBody()}
      </aside>
    </main>
  );
};
