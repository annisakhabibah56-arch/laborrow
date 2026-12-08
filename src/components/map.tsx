'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Minus,
  Plus,
  MapPin,
  Search,
  Compass,
  CheckCircle2,
  AlertCircle,
  Navigation,
  CalendarClock,
  UserCheck,
  Package,
  DoorOpen,
  Route,
  Wrench,
  ArrowLeftRight,
  MousePointerClick,
} from 'lucide-react';
import {
  bfsShortestPath,
  dijkstraShortestPath,
  findNearestAvailableLab,
  resolveLabNodeId,
  resolveTargetNodeId,
  type Lab,
} from '@/lib/map-data';
import { createDefaultSchoolGraph } from '@/lib/data-structures';
import { DataForm } from './ui';

export type MapLoanTrack = {
  id: string;
  code: string;
  status: string;
  itemName: string;
  itemCode: string;
  itemImage: string;
  quantity: number;
  fromLabCode: string;
  fromLabName: string;
  targetRoom: string;
  borrowerName: string;
  purpose: string;
  returnAt: string;
};

export type MapScheduleTrack = {
  id: string;
  labId: string;
  labCode: string;
  labName: string;
  className: string;
  teacherName: string;
  subjectName: string;
  timeRange: string;
  liveState: 'pending' | 'ongoing' | 'upcoming' | 'completed';
};

type GraphVertexNode = { id: string; x: number; y: number; label?: string; category?: string };

const EXACT_BLUEPRINT_POS: Record<string, { x: number; y: number; w: number; h: number }> = {
  'KOM-4': { x: 49.0, y: 25.0, w: 66, h: 66 },
  'KOM-3': { x: 57.5, y: 25.0, w: 66, h: 66 },
  'KOM-2': { x: 74.5, y: 25.0, w: 66, h: 66 },
  'KOM-1': { x: 83.0, y: 25.0, w: 66, h: 66 },
  BIO: { x: 15.5, y: 82.0, w: 194, h: 66 },
  FIS: { x: 34.0, y: 82.0, w: 78, h: 66 },
  KIM: { x: 34.0, y: 89.2, w: 78, h: 66 },
};

const CLASSROOM_COORDS: Record<string, { x: number; y: number; label: string }> = {
  XIIMIPA1: { x: 392, y: 343, label: 'XII MIPA 1' },
  XIIMIPA2: { x: 460, y: 343, label: 'XII MIPA 2' },
  XIIMIPA3: { x: 596, y: 343, label: 'XII MIPA 3' },
  XIIMIPA4: { x: 664, y: 343, label: 'XII MIPA 4' },
  XIIMIPA5: { x: 668, y: 429, label: 'XII MIPA 5' },
  XIIMIPA6: { x: 668, y: 495, label: 'XII MIPA 6' },
  XIIMIPA7: { x: 668, y: 561, label: 'XII MIPA 7' },
  XIIMIPA8: { x: 668, y: 627, label: 'XII MIPA 8' },
  XIIMIPA9: { x: 574, y: 711, label: 'XII MIPA 9' },
  XIIIPS1: { x: 668, y: 791, label: 'XII IPS 1' },
  XIIIPS2: { x: 668, y: 857, label: 'XII IPS 2' },
  XIIIPS3: { x: 668, y: 923, label: 'XII IPS 3' },
  X1: { x: 738, y: 619, label: 'X - 1' },
  X2: { x: 738, y: 553, label: 'X - 2' },
  X3: { x: 738, y: 487, label: 'X - 3' },
  X4: { x: 738, y: 421, label: 'X - 4' },
  X5: { x: 309, y: 656, label: 'X - 5' },
  X6: { x: 309, y: 587, label: 'X - 6' },
  X7: { x: 309, y: 518, label: 'X - 7' },
  X8: { x: 309, y: 450, label: 'X - 8' },
  X9: { x: 309, y: 380, label: 'X - 9' },
  X10: { x: 398, y: 451, label: 'X - 10' },
  X11: { x: 486, y: 451, label: 'X - 11' },
  X12: { x: 574, y: 451, label: 'X - 12' },
  XI1: { x: 398, y: 805, label: 'XI - 1' },
  XI2: { x: 486, y: 805, label: 'XI - 2' },
  XI3: { x: 574, y: 805, label: 'XI - 3' },
  XI4: { x: 404, y: 909, label: 'XI - 4' },
  XI5: { x: 492, y: 909, label: 'XI - 5' },
  XI6: { x: 580, y: 909, label: 'XI - 6' },
  XI7: { x: 738, y: 783, label: 'XI - 7' },
  XI8: { x: 738, y: 849, label: 'XI - 8' },
  XI9: { x: 738, y: 915, label: 'XI - 9' },
  XI10: { x: 574, y: 970, label: 'XI - 10' },
  XI11: { x: 486, y: 970, label: 'XI - 11' },
  XI12: { x: 398, y: 970, label: 'XI - 12' },
};

const MIPA_TOP_ROOMS = new Set(['XIIMIPA1', 'XIIMIPA2', 'XIIMIPA3', 'XIIMIPA4']);
const LABKOM_ROOMS = new Set(['KOM-1', 'KOM-2', 'KOM-3', 'KOM-4', 'KOM1', 'KOM2', 'KOM3', 'KOM4']);

const ROOM_DOOR_ANCHORS: Record<string, { doorX: number; doorY: number; aisleX: number; aisleY: number }> = {
  GERBANG: { doorX: 162, doorY: 279, aisleX: 222, aisleY: 279 },
  gate: { doorX: 162, doorY: 279, aisleX: 222, aisleY: 279 },
  MASJID: { doorX: 185, doorY: 192, aisleX: 222, aisleY: 222 },
  masjid: { doorX: 185, doorY: 192, aisleX: 222, aisleY: 222 },
  AULA: { doorX: 212, doorY: 443, aisleX: 222, aisleY: 443 },
  aula: { doorX: 212, doorY: 443, aisleX: 222, aisleY: 443 },
  SERVER: { doorX: 528, doorY: 245, aisleX: 528, aisleY: 222 },
  server: { doorX: 528, doorY: 245, aisleX: 528, aisleY: 222 },
  PERPUS: { doorX: 350, doorY: 549, aisleX: 350, aisleY: 549 },
  perpus: { doorX: 350, doorY: 549, aisleX: 350, aisleY: 549 },
  KANTIN: { doorX: 322, doorY: 1048, aisleX: 344, aisleY: 1018 },
  kantin: { doorX: 322, doorY: 1048, aisleX: 344, aisleY: 1018 },
  'KOM-4': { doorX: 392, doorY: 245, aisleX: 392, aisleY: 222 },
  KOM4: { doorX: 392, doorY: 245, aisleX: 392, aisleY: 222 },
  lab_kom4: { doorX: 392, doorY: 245, aisleX: 392, aisleY: 222 },
  'KOM-3': { doorX: 460, doorY: 245, aisleX: 460, aisleY: 222 },
  KOM3: { doorX: 460, doorY: 245, aisleX: 460, aisleY: 222 },
  lab_kom3: { doorX: 460, doorY: 245, aisleX: 460, aisleY: 222 },
  'KOM-2': { doorX: 596, doorY: 245, aisleX: 596, aisleY: 222 },
  KOM2: { doorX: 596, doorY: 245, aisleX: 596, aisleY: 222 },
  lab_kom2: { doorX: 596, doorY: 245, aisleX: 596, aisleY: 222 },
  'KOM-1': { doorX: 664, doorY: 245, aisleX: 664, aisleY: 222 },
  KOM1: { doorX: 664, doorY: 245, aisleX: 664, aisleY: 222 },
  lab_kom1: { doorX: 664, doorY: 245, aisleX: 664, aisleY: 222 },
  BIO: { doorX: 124, doorY: 883, aisleX: 124, aisleY: 860 },
  lab_bio: { doorX: 124, doorY: 883, aisleX: 124, aisleY: 860 },
  FIS: { doorX: 272, doorY: 883, aisleX: 272, aisleY: 860 },
  lab_fis: { doorX: 272, doorY: 883, aisleX: 272, aisleY: 860 },
  KIM: { doorX: 313, doorY: 999, aisleX: 344, aisleY: 1018 },
  lab_kim: { doorX: 313, doorY: 999, aisleX: 344, aisleY: 1018 },
  XIIMIPA1: { doorX: 392, doorY: 375, aisleX: 392, aisleY: 395 },
  XIIMIPA2: { doorX: 460, doorY: 375, aisleX: 460, aisleY: 395 },
  XIIMIPA3: { doorX: 596, doorY: 375, aisleX: 596, aisleY: 395 },
  XIIMIPA4: { doorX: 664, doorY: 375, aisleX: 664, aisleY: 395 },
  XIIMIPA5: { doorX: 632, doorY: 429, aisleX: 626, aisleY: 429 },
  XIIMIPA6: { doorX: 632, doorY: 495, aisleX: 626, aisleY: 495 },
  XIIMIPA7: { doorX: 632, doorY: 561, aisleX: 626, aisleY: 561 },
  XIIMIPA8: { doorX: 632, doorY: 627, aisleX: 626, aisleY: 627 },
  XIIIPS1: { doorX: 632, doorY: 791, aisleX: 626, aisleY: 791 },
  XIIIPS2: { doorX: 632, doorY: 857, aisleX: 626, aisleY: 857 },
  XIIIPS3: { doorX: 632, doorY: 923, aisleX: 626, aisleY: 923 },
  X4: { doorX: 700, doorY: 421, aisleX: 626, aisleY: 665 },
  X3: { doorX: 700, doorY: 487, aisleX: 626, aisleY: 665 },
  X2: { doorX: 700, doorY: 553, aisleX: 626, aisleY: 665 },
  X1: { doorX: 700, doorY: 619, aisleX: 626, aisleY: 665 },
  XI7: { doorX: 700, doorY: 783, aisleX: 626, aisleY: 746 },
  XI8: { doorX: 700, doorY: 849, aisleX: 626, aisleY: 746 },
  XI9: { doorX: 700, doorY: 915, aisleX: 626, aisleY: 746 },
  X9: { doorX: 348, doorY: 380, aisleX: 350, aisleY: 380 },
  X8: { doorX: 348, doorY: 450, aisleX: 350, aisleY: 450 },
  X7: { doorX: 348, doorY: 518, aisleX: 350, aisleY: 518 },
  X6: { doorX: 348, doorY: 587, aisleX: 350, aisleY: 587 },
  X5: { doorX: 348, doorY: 656, aisleX: 350, aisleY: 656 },
  X10: { doorX: 398, doorY: 416, aisleX: 398, aisleY: 395 },
  X11: { doorX: 486, doorY: 416, aisleX: 486, aisleY: 395 },
  X12: { doorX: 574, doorY: 416, aisleX: 574, aisleY: 395 },
  XIIMIPA9: { doorX: 574, doorY: 746, aisleX: 574, aisleY: 758 },
  XI1: { doorX: 398, doorY: 770, aisleX: 398, aisleY: 758 },
  XI2: { doorX: 486, doorY: 770, aisleX: 486, aisleY: 758 },
  XI3: { doorX: 574, doorY: 770, aisleX: 574, aisleY: 758 },
  XI4: { doorX: 404, doorY: 876, aisleX: 404, aisleY: 860 },
  XI5: { doorX: 492, doorY: 876, aisleX: 492, aisleY: 860 },
  XI6: { doorX: 580, doorY: 876, aisleX: 580, aisleY: 860 },
  XI10: { doorX: 574, doorY: 1002, aisleX: 574, aisleY: 1018 },
  XI11: { doorX: 486, doorY: 1002, aisleX: 486, aisleY: 1018 },
  XI12: { doorX: 398, doorY: 1002, aisleX: 398, aisleY: 1018 },
};

function mapAnyIdToMapDataNode(id: string): string {
  return resolveTargetNodeId(id);
}

function snapCorridorToOpenAisle(node: { id: string; x: number; y: number }): { x: number; y: number } {
  const id = node.id.toUpperCase();
  if (id.includes('NORTH') || node.y <= 240) {
    return { x: Math.min(664, Math.max(222, node.x)), y: 222 };
  }
  if (id.includes('EAST') || node.x >= 590) {
    return { x: 626, y: Math.min(1018, Math.max(222, node.y)) };
  }
  if (id.includes('MID') || (node.x >= 330 && node.x <= 375 && node.y < 850)) {
    return { x: 350, y: Math.min(860, Math.max(222, node.y)) };
  }
  if (id.includes('SOUTH') || id.includes('BIO')) {
    return { x: Math.min(626, Math.max(124, node.x)), y: 860 };
  }
  if (id.includes('CHEM') || id.includes('BOTTOM')) {
    return { x: Math.min(626, Math.max(344, node.x)), y: 1018 };
  }
  return { x: node.x, y: node.y };
}

function resolveClassroomKey(text: string): string | null {
  if (!text) return null;
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const keys = Object.keys(CLASSROOM_COORDS).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (cleaned.includes(k)) {
      return k;
    }
  }
  return null;
}

function normalizeLabCode(raw?: string | null): string {
  return String(raw || '').trim().toUpperCase();
}

function buildOrthogonalPathPoints(nodes: Array<{ id: string; x: number; y: number }>): Array<{ x: number; y: number }> {
  if (nodes.length === 0) return [];
  const startNode = nodes[0];
  const endNode = nodes[nodes.length - 1];
  const startAnchor = ROOM_DOOR_ANCHORS[startNode.id];
  const endAnchor = ROOM_DOOR_ANCHORS[endNode.id];
  if (nodes.length === 1) {
    return startAnchor ? [{ x: startAnchor.doorX, y: startAnchor.doorY }] : [{ x: startNode.x, y: startNode.y }];
  }
  if (startAnchor && endAnchor) {
    if (MIPA_TOP_ROOMS.has(startNode.id) && LABKOM_ROOMS.has(endNode.id)) {
      return [
        { x: startAnchor.doorX, y: startAnchor.doorY },
        { x: startAnchor.doorX, y: 395 },
        { x: 350, y: 395 },
        { x: 350, y: 222 },
        { x: endAnchor.doorX, y: 222 },
        { x: endAnchor.doorX, y: endAnchor.doorY },
      ];
    }
    if (LABKOM_ROOMS.has(startNode.id) && MIPA_TOP_ROOMS.has(endNode.id)) {
      return [
        { x: startAnchor.doorX, y: startAnchor.doorY },
        { x: startAnchor.doorX, y: 222 },
        { x: 350, y: 222 },
        { x: 350, y: 395 },
        { x: endAnchor.doorX, y: 395 },
        { x: endAnchor.doorX, y: endAnchor.doorY },
      ];
    }
  }
  const waypoints: Array<{ x: number; y: number }> = [];
  if (startAnchor) {
    waypoints.push({ x: startAnchor.doorX, y: startAnchor.doorY });
    if (startNode.id === 'X1' || startNode.id === 'X2' || startNode.id === 'X3' || startNode.id === 'X4') {
      waypoints.push({ x: 700, y: 665 });
      waypoints.push({ x: 626, y: 665 });
    } else if (startNode.id === 'XI7' || startNode.id === 'XI8' || startNode.id === 'XI9') {
      waypoints.push({ x: 700, y: 746 });
      waypoints.push({ x: 626, y: 746 });
    } else {
      waypoints.push({ x: startAnchor.aisleX, y: startAnchor.aisleY });
    }
  } else {
    waypoints.push(snapCorridorToOpenAisle(startNode));
  }
  for (let i = 1; i < nodes.length - 1; i++) {
    const mid = nodes[i];
    if (mid.id.startsWith('COR_') || mid.id.startsWith('corridor_')) {
      waypoints.push(snapCorridorToOpenAisle(mid));
    }
  }
  if (endAnchor) {
    if (endNode.id === 'X1' || endNode.id === 'X2' || endNode.id === 'X3' || endNode.id === 'X4') {
      waypoints.push({ x: 626, y: 665 });
      waypoints.push({ x: 700, y: 665 });
      waypoints.push({ x: endAnchor.doorX, y: endAnchor.doorY });
    } else if (endNode.id === 'XI7' || endNode.id === 'XI8' || endNode.id === 'XI9') {
      waypoints.push({ x: 626, y: 746 });
      waypoints.push({ x: 700, y: 746 });
      waypoints.push({ x: endAnchor.doorX, y: endAnchor.doorY });
    } else {
      waypoints.push({ x: endAnchor.aisleX, y: endAnchor.aisleY });
      waypoints.push({ x: endAnchor.doorX, y: endAnchor.doorY });
    }
  } else {
    waypoints.push(snapCorridorToOpenAisle(endNode));
  }
  const ortho: Array<{ x: number; y: number }> = [waypoints[0]];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (a.x === b.x || a.y === b.y) {
      ortho.push(b);
      continue;
    }
    const aOnHorizontalAisle = [222, 395, 665, 746, 758, 860, 1018].includes(a.y);
    const bOnHorizontalAisle = [222, 395, 665, 746, 758, 860, 1018].includes(b.y);
    if (aOnHorizontalAisle && !bOnHorizontalAisle) {
      ortho.push({ x: b.x, y: a.y });
    } else if (!aOnHorizontalAisle && bOnHorizontalAisle) {
      ortho.push({ x: a.x, y: b.y });
    } else if (a.x === 350 || a.x === 626 || a.x === 222) {
      ortho.push({ x: a.x, y: b.y });
    } else {
      ortho.push({ x: b.x, y: a.y });
    }
    ortho.push(b);
  }
  const deduped = ortho.filter(
    (pt, idx) => idx === 0 || pt.x !== ortho[idx - 1].x || pt.y !== ortho[idx - 1].y
  );
  const cleaned: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < deduped.length; i++) {
    const prev = cleaned[cleaned.length - 1];
    const curr = deduped[i];
    const next = deduped[i + 1];
    if (prev && next) {
      const sameVertical = prev.x === curr.x && curr.x === next.x;
      const sameHorizontal = prev.y === curr.y && curr.y === next.y;
      if (sameVertical || sameHorizontal) continue;
    }
    cleaned.push(curr);
  }
  return cleaned;
}

function computePolylineTotalPixels(pts: Array<{ x: number; y: number }>): number {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.abs(pts[i + 1].x - pts[i].x) + Math.abs(pts[i + 1].y - pts[i].y);
  }
  return total;
}

function computeRouteBetweenIds(
  startId: string,
  endId: string,
  algorithm: 'dijkstra' | 'bfs'
): { path: GraphVertexNode[]; totalDistance: number; hopCount: number } | null {
  const sNode = mapAnyIdToMapDataNode(startId);
  const eNode = mapAnyIdToMapDataNode(endId);
  const res = algorithm === 'bfs' ? bfsShortestPath(sNode, eNode) : dijkstraShortestPath(sNode, eNode);
  if (!res.path || res.path.length === 0 || !Number.isFinite(res.totalDistance)) return null;
  const mappedPath: GraphVertexNode[] = res.path.map((n, idx) => {
    if (idx === 0 && ROOM_DOOR_ANCHORS[startId]) {
      return { id: startId, x: n.x, y: n.y, label: startId };
    }
    if (idx === res.path.length - 1 && ROOM_DOOR_ANCHORS[endId]) {
      return { id: endId, x: n.x, y: n.y, label: endId };
    }
    return { id: n.id, x: n.x, y: n.y, label: n.label };
  });
  const orthoPts = buildOrthogonalPathPoints(mappedPath);
  const exactDistance = orthoPts.length >= 2 ? computePolylineTotalPixels(orthoPts) : res.totalDistance;
  return {
    path: mappedPath,
    totalDistance: exactDistance,
    hopCount: res.hopCount,
  };
}

const LOAN_STATUS_META: Record<string, { label: string; color: string; bg: string; isOut: boolean }> = {
  Pending: { label: 'Menunggu Persetujuan', color: '#ea580c', bg: '#ffedd5', isOut: true },
  Approved: { label: 'Disetujui', color: '#c2410c', bg: '#ffedd5', isOut: true },
  'Ready for Pickup': { label: 'Siap Diambil', color: '#ea580c', bg: '#ffedd5', isOut: true },
  Borrowed: { label: 'Sedang Dipinjam di Kelas', color: '#f97316', bg: '#090d16', isOut: true },
  'Return Requested': { label: 'Proses Kembali', color: '#9a3412', bg: '#fed7aa', isOut: true },
  Overdue: { label: 'Terlambat Kembali', color: '#dc2626', bg: '#fee2e2', isOut: true },
  Returned: { label: 'Sudah Dikembalikan', color: '#15803d', bg: '#dcfce7', isOut: false },
  Completed: { label: 'Selesai', color: '#15803d', bg: '#dcfce7', isOut: false },
};

export function SchoolMap({
  labs,
  selected,
  edit = false,
  counts = {},
  loanTracks = [],
  scheduleTracks = [],
}: {
  labs: Lab[];
  image?: string;
  selected?: string;
  edit?: boolean;
  counts?: Record<string, { items: number; available: number; borrowed: number; unavailable: number }>;
  loanTracks?: MapLoanTrack[];
  scheduleTracks?: MapScheduleTrack[];
}) {
  const bookableLabs = labs.filter((l) => l.laboratory_code !== 'SRV');
  const initialLab = bookableLabs.find((l) => (l.id || l.laboratory_code) === selected) || bookableLabs[0];
  const [active, setActive] = useState(initialLab);
  const [zoom, setZoom] = useState(selected ? 1.15 : 1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'ready' | 'inuse'>('all');
  const [asideTab, setAsideTab] = useState<'rooms' | 'tools' | 'schedules'>('rooms');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [startVertexId, setStartVertexId] = useState<string>('GERBANG');
  const [endVertexId, setEndVertexId] = useState<string>(initialLab?.laboratory_code || 'KOM-1');
  const [algorithm, setAlgorithm] = useState<'dijkstra' | 'bfs'>('dijkstra');
  const [showNavPath, setShowNavPath] = useState<boolean>(true);
  const [mapClickTarget, setMapClickTarget] = useState<'none' | 'start' | 'end'>('none');
  const [nearestLabMessage, setNearestLabMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const schoolGraph = useMemo(() => createDefaultSchoolGraph(), []);

  const locationGroups = useMemo(() => {
    const allVertices = Array.from(schoolGraph.vertices.values()).filter((v) => v.category !== 'corridor');
    return {
      facilities: allVertices.filter((v) => v.category === 'gate' || v.category === 'facility'),
      labs: allVertices.filter((v) => v.category === 'lab'),
      classrooms: allVertices.filter((v) => v.category === 'classroom'),
    };
  }, [schoolGraph]);

  const navRoute = useMemo(() => {
    if (!showNavPath || !startVertexId || !endVertexId) return null;
    return computeRouteBetweenIds(startVertexId, endVertexId, algorithm);
  }, [startVertexId, endVertexId, showNavPath, algorithm]);

  const navPolylineData = useMemo(() => {
    if (!navRoute || navRoute.path.length < 2) return null;
    const pts = buildOrthogonalPathPoints(navRoute.path);
    if (pts.length < 2) return null;
    return {
      pointsStr: pts.map((p) => `${p.x},${p.y}`).join(' '),
      startPt: pts[0],
      endPt: pts[pts.length - 1],
    };
  }, [navRoute]);

  const handleRoomPickFromMap = (vertexId: string, matchedLab?: Lab) => {
    setNearestLabMessage(null);
    if (mapClickTarget === 'start') {
      setStartVertexId(vertexId);
      setShowNavPath(true);
      setMapClickTarget('none');
      return;
    }
    if (mapClickTarget === 'end') {
      setEndVertexId(vertexId);
      setShowNavPath(true);
      setMapClickTarget('none');
      if (matchedLab) setActive(matchedLab);
      return;
    }
    if (matchedLab) {
      setActive(matchedLab);
      setEndVertexId(matchedLab.laboratory_code);
      setDraft(null);
      setResetNotice(null);
    } else {
      setEndVertexId(vertexId);
      setShowNavPath(true);
    }
  };

  const select = (l: Lab) => {
    if (l.laboratory_code === 'SRV') return;
    setActive(l);
    setEndVertexId(l.laboratory_code);
    setDraft(null);
    setResetNotice(null);
    setNearestLabMessage(null);
    setPan({ x: 0, y: 0 });
  };

  const swapRouteEndpoints = () => {
    const prevStart = startVertexId;
    setStartVertexId(endVertexId);
    setEndVertexId(prevStart);
    setShowNavPath(true);
    setNearestLabMessage(null);
  };

  const getGeometry = (l: Lab) => {
    const preset = EXACT_BLUEPRINT_POS[l.laboratory_code];
    if (preset) {
      const hasValidSavedX = typeof l.map_x === 'number' && l.map_x > 0 && l.map_x <= 86;
      const hasValidSavedY = typeof l.map_y === 'number' && l.map_y > 0 && l.map_y <= 96;
      return {
        x: hasValidSavedX ? l.map_x : preset.x,
        y: hasValidSavedY ? l.map_y : preset.y,
        w: preset.w,
        h: preset.h,
      };
    }
    return { x: l.map_x ?? 50, y: l.map_y ?? 50, w: 76, h: 64 };
  };

  const getActiveScheduleForLab = (l: Lab) => {
    return (
      scheduleTracks.find((s) => (s.labCode === l.laboratory_code || s.labId === l.id) && s.liveState === 'ongoing') ||
      scheduleTracks.find((s) => (s.labCode === l.laboratory_code || s.labId === l.id) && s.liveState === 'upcoming') ||
      scheduleTracks.find((s) => (s.labCode === l.laboratory_code || s.labId === l.id) && s.liveState === 'pending')
    );
  };

  const isLabUnavailable = (l: Lab) => l.map_visible === false || l.status === 'inactive';

  const getRoomStatus = (l: Lab) => {
    if (isLabUnavailable(l)) {
      return {
        code: 'unavailable',
        dot: '#ef4444',
        header: '#991b1b',
        fill: '#fef2f2',
        stroke: '#dc2626',
        label: 'Perbaikan / Tidak Tersedia',
      };
    }
    const sched = getActiveScheduleForLab(l);
    if (sched?.liveState === 'ongoing') {
      return {
        code: 'inuse',
        dot: '#ea580c',
        header: '#ea580c',
        fill: '#fff7ed',
        stroke: '#f97316',
        label: `Dipakai ${sched.className}`,
      };
    }
    if (sched?.liveState === 'upcoming') {
      return {
        code: 'inuse',
        dot: '#f97316',
        header: '#c2410c',
        fill: '#fff7ed',
        stroke: '#fb923c',
        label: `Dibooking ${sched.className}`,
      };
    }
    if (sched?.liveState === 'pending') {
      return {
        code: 'inuse',
        dot: '#f59e0b',
        header: '#b45309',
        fill: '#fffbeb',
        stroke: '#fbbf24',
        label: `Menunggu ACC (${sched.className})`,
      };
    }
    const stat = counts[l.id || ''];
    if (stat && stat.items > 0 && stat.available === 0) {
      return {
        code: 'full',
        dot: '#dc2626',
        header: '#dc2626',
        fill: '#fef2f2',
        stroke: '#ef4444',
        label: 'Alat habis dipinjam',
      };
    }
    return {
      code: 'ready',
      dot: '#16a34a',
      header: '#090d16',
      fill: '#f8fafc',
      stroke: '#27272a',
      label: 'Tersedia',
    };
  };

  const activeLoans = useMemo(
    () =>
      loanTracks.filter((t) => {
        const meta = LOAN_STATUS_META[t.status];
        const isFinished = ['Returned', 'Completed', 'Rejected', 'Cancelled'].includes(t.status);
        return !isFinished && (meta ? meta.isOut : true) && t.fromLabCode !== 'SRV';
      }),
    [loanTracks]
  );

  const groupedLoansByClass = useMemo(() => {
    const groups = new Map<
      string,
      { destKey: string; dest: { x: number; y: number; label: string }; loans: MapLoanTrack[] }
    >();
    for (const loan of activeLoans) {
      const destKey = resolveClassroomKey(`${loan.targetRoom} ${loan.purpose}`);
      if (!destKey) continue;
      const dest = CLASSROOM_COORDS[destKey];
      if (!dest) continue;
      const existing = groups.get(destKey);
      if (existing) {
        existing.loans.push(loan);
      } else {
        groups.set(destKey, { destKey, dest, loans: [loan] });
      }
    }
    return Array.from(groups.values());
  }, [activeLoans]);

  const { activeBorrowerClassKeys, activeBorrowedLabCodes } = useMemo(() => {
    const classSet = new Set<string>();
    const labSet = new Set<string>();
    for (const loan of activeLoans) {
      const clsKey = resolveClassroomKey(`${loan.targetRoom} ${loan.purpose}`);
      if (clsKey) classSet.add(clsKey);
      const labCode = normalizeLabCode(loan.fromLabCode);
      if (labCode && labCode !== 'SRV') labSet.add(labCode);
    }
    for (const sched of scheduleTracks) {
      if (['pending', 'ongoing', 'upcoming'].includes(sched.liveState)) {
        const clsKey = resolveClassroomKey(sched.className);
        if (clsKey) classSet.add(clsKey);
        const labCode = normalizeLabCode(sched.labCode);
        if (labCode && labCode !== 'SRV') labSet.add(labCode);
      }
    }
    return { activeBorrowerClassKeys: classSet, activeBorrowedLabCodes: labSet };
  }, [activeLoans, scheduleTracks]);

  const findNearestEmptyLabFromStart = () => {
    const occupiedCodes = new Set<string>(activeBorrowedLabCodes);
    for (const l of bookableLabs) {
      if (getRoomStatus(l).code !== 'ready') {
        occupiedCodes.add(l.laboratory_code.toUpperCase());
      }
    }
    const startNode = mapAnyIdToMapDataNode(startVertexId);
    const best = findNearestAvailableLab(startNode, bookableLabs, occupiedCodes, algorithm);
    if (!best) {
      setNearestLabMessage('Semua laboratorium sedang terpakai atau dalam perbaikan.');
      return;
    }
    setEndVertexId(best.lab.laboratory_code);
    setActive(best.lab);
    setShowNavPath(true);
    const startLabel = schoolGraph.vertices.get(startVertexId)?.label || startVertexId;
    const estMeter = Math.max(5, Math.round(best.distance * 0.16));
    const algoLabel = algorithm === 'bfs' ? 'BFS' : 'Dijkstra';
    setNearestLabMessage(
      `Lab kosong terdekat dari ${startLabel} (${algoLabel}): ${best.lab.name} (~${estMeter} m · ${best.hopCount} segmen).`
    );
  };

  const readyCount = bookableLabs.filter((l) => getRoomStatus(l).code === 'ready').length;
  const inUseCount = bookableLabs.length - readyCount;

  const isClassBlinking = (classId?: string) => Boolean(classId && activeBorrowerClassKeys.has(classId));

  const getClassroomFill = (classId?: string, defaultFill = '#ffffff') => {
    if (!classId) return defaultFill;
    if (startVertexId === classId || endVertexId === classId) return '#ffedd5';
    if (isClassBlinking(classId)) return '#ffedd5';
    return defaultFill;
  };

  const getClassroomStroke = (classId?: string, defaultStroke = '#94a3b8') => {
    if (!classId) return defaultStroke;
    if (startVertexId === classId || endVertexId === classId) return '#ea580c';
    if (isClassBlinking(classId)) return '#ea580c';
    return defaultStroke;
  };

  const getClassroomStrokeWidth = (classId?: string, defaultWidth = '1.2') => {
    if (!classId) return defaultWidth;
    if (startVertexId === classId || endVertexId === classId || isClassBlinking(classId)) return '2.4';
    return defaultWidth;
  };

  return (
    <div className="map-layout laborrow-map-responsive">
      <style>{`
        .laborrow-map-responsive {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 375px;
          gap: 22px;
          align-items: start;
          width: 100%;
        }
        .laborrow-map-viewport {
          background: radial-gradient(circle at top, #18181b 0%, #090d16 100%);
          height: 820px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          padding: 20px;
          overflow: hidden;
        }
        .laborrow-map-canvas {
          max-width: 580px;
          width: 100%;
          aspect-ratio: 800 / 1120;
        }
        @media (max-width: 960px) {
          .laborrow-map-responsive {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 16px !important;
          }
          .laborrow-map-viewport {
            height: auto !important;
            min-height: 430px !important;
            max-height: none !important;
            padding: 12px !important;
          }
          .laborrow-map-canvas {
            max-width: 100% !important;
            width: 100% !important;
          }
        }
      `}</style>

      <div
        className="map-panel card"
        style={{
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(9, 13, 22, 0.08)',
          border: '1px solid #fed7aa',
          width: '100%',
          minWidth: 0,
        }}
      >
        <div
          className="map-toolbar"
          style={{
            padding: '14px 20px',
            background: '#090d16',
            color: '#ffffff',
            borderBottom: '1px solid #27272a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                fontWeight: 750,
                color: '#ffffff',
                fontSize: '13px',
                marginRight: '6px',
              }}
            >
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '8px',
                  background: '#f97316',
                  color: '#090d16',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <MapPin size={15} />
              </span>
              Denah Sekolah
            </span>
            {[
              { id: 'all', label: `Semua Lab (${bookableLabs.length})`, activeBg: '#f97316', activeText: '#090d16' },
              { id: 'ready', label: `Tersedia (${readyCount})`, activeBg: '#16a34a', activeText: '#ffffff' },
              { id: 'inuse', label: `Terpakai / Tutup (${inUseCount})`, activeBg: '#ea580c', activeText: '#ffffff' },
            ].map((tab) => {
              const isTabActive = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id as 'all' | 'ready' | 'inuse')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: isTabActive ? 'none' : '1px solid #3f3f46',
                    background: isTabActive ? tab.activeBg : '#18181b',
                    color: isTabActive ? tab.activeText : '#d4d4d8',
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div
            className="actions"
            style={{
              gap: '4px',
              background: '#18181b',
              padding: '4px 8px',
              borderRadius: '999px',
              border: '1px solid #3f3f46',
            }}
          >
            <button
              type="button"
              aria-label="Perkecil denah"
              onClick={() => setZoom(Math.max(0.7, +(zoom - 0.2).toFixed(2)))}
              style={{ border: 'none', background: 'transparent', color: '#ffffff', padding: '4px', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
            >
              <Minus size={15} />
            </button>
            <span style={{ minWidth: 40, textAlign: 'center', fontWeight: 700, fontSize: '12px', color: '#f4f4f5' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Perbesar denah"
              onClick={() => setZoom(Math.min(2.6, +(zoom + 0.2).toFixed(2)))}
              style={{ border: 'none', background: 'transparent', color: '#ffffff', padding: '4px', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
            >
              <Plus size={15} />
            </button>
            <span style={{ width: 1, height: 14, background: '#3f3f46', margin: '0 2px' }} />
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setSelectedLoanId(null);
              }}
              style={{ border: 'none', background: 'transparent', padding: '4px 8px', fontSize: '11.5px', fontWeight: 700, color: '#fb923c', cursor: 'pointer' }}
            >
              Reset
            </button>
          </div>
        </div>

        {mapClickTarget !== 'none' && (
          <div
            style={{
              background: mapClickTarget === 'start' ? '#16a34a' : '#ea580c',
              color: '#ffffff',
              padding: '8px 16px',
              fontSize: '12.5px',
              fontWeight: 700,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>
              <MousePointerClick size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: '-2px' }} />
              Klik ruangan, kelas, atau fasilitas pada denah untuk menjadikannya{' '}
              <strong>{mapClickTarget === 'start' ? 'TITIK AWAL' : 'TUJUAN'}</strong>
            </span>
            <button
              type="button"
              onClick={() => setMapClickTarget('none')}
              style={{
                border: '1px solid rgba(255,255,255,0.5)',
                background: 'rgba(0,0,0,0.2)',
                color: '#ffffff',
                borderRadius: '6px',
                padding: '2px 8px',
                fontSize: '11.5px',
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
          </div>
        )}

        <div
          className="map-viewport laborrow-map-viewport"
          onPointerDown={(e) => {
            if (edit) return;
            drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current) {
              setPan({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y });
            }
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <div
            className="map-image laborrow-map-canvas"
            style={{
              transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
              transformOrigin: '50% 50%',
            }}
            onClick={(e) => {
              if (!edit) return;
              const r = e.currentTarget.getBoundingClientRect();
              setDraft({
                x: +(((e.clientX - r.left) / r.width) * 100).toFixed(2),
                y: +(((e.clientY - r.top) / r.height) * 100).toFixed(2),
              });
              setResetNotice(null);
            }}
          >
            <svg
              viewBox="0 0 800 1120"
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
                background: '#f4f6f9',
                borderRadius: '14px',
                border: '2px solid #f97316',
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.45)',
              }}
            >
              <style>{`
                @keyframes laborrowRoomBlink {
                  0%, 100% {
                    opacity: 1;
                    filter: drop-shadow(0 0 2px rgba(234, 88, 12, 0.35));
                  }
                  50% {
                    opacity: 0.42;
                    filter: drop-shadow(0 0 11px rgba(234, 88, 12, 0.95));
                  }
                }
                @keyframes laborrowPulseRing {
                  0%, 100% {
                    opacity: 0.95;
                    stroke-width: 3px;
                  }
                  50% {
                    opacity: 0.2;
                    stroke-width: 6px;
                  }
                }
                .laborrow-blink-room {
                  animation: laborrowRoomBlink 1.05s ease-in-out infinite;
                }
                .laborrow-blink-ring {
                  animation: laborrowPulseRing 1.05s ease-in-out infinite;
                }
              `}</style>
              <defs>
                <linearGradient id="gardenGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#dcfce7" />
                  <stop offset="100%" stopColor="#bbf7d0" />
                </linearGradient>
                <linearGradient id="courtGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#bae6fd" />
                </linearGradient>
                <linearGradient id="basketGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffedd5" />
                  <stop offset="100%" stopColor="#fed7aa" />
                </linearGradient>
                <linearGradient id="libGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#eef2ff" />
                  <stop offset="100%" stopColor="#e0e7ff" />
                </linearGradient>
                <linearGradient id="foodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fef3c7" />
                  <stop offset="100%" stopColor="#fde68a" />
                </linearGradient>
                <filter id="bldgShadow" x="-10%" y="-10%" width="125%" height="125%">
                  <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.09" />
                </filter>
                <filter id="labActiveShadow" x="-15%" y="-15%" width="135%" height="135%">
                  <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#ea580c" floodOpacity="0.38" />
                </filter>
                <marker id="trackArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#ea580c" />
                </marker>
                <marker id="navArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f97316" />
                </marker>
              </defs>
              <rect width="800" height="1120" fill="#eef2f6" />
              <rect x="16" y="10" width="768" height="1100" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              {/* ZONA 1: BAGIAN ATAS */}
              <g filter="url(#bldgShadow)">
                <rect x="26" y="16" width="748" height="176" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              </g>
              <g
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRoomPickFromMap('MASJID');
                }}
              >
                <rect x="30" y="20" width="190" height="168" rx="4" fill="#f0fdf4" />
                <g transform="translate(125, 34)" fill="#0f766e">
                  <path d="M -20 28 Q 0 4 20 28 Z" />
                  <rect x="-2" y="2" width="4" height="8" />
                  <rect x="-34" y="16" width="6" height="38" rx="1" />
                  <polygon points="-34,10 -28,16 -40,16" />
                  <rect x="28" y="16" width="6" height="38" rx="1" />
                  <polygon points="28,10 34,16 22,16" />
                  <rect x="-26" y="28" width="52" height="26" rx="3" />
                  <rect x="-6" y="38" width="12" height="16" rx="6" fill="#ffffff" />
                  <rect x="-19" y="36" width="7" height="10" rx="3" fill="#ffffff" />
                  <rect x="12" y="36" width="7" height="10" rx="3" fill="#ffffff" />
                  <rect x="-40" y="54" width="80" height="4" rx="2" />
                </g>
                <text x="125" y="114" textAnchor="middle" fontSize="11" fontWeight="800" fill="#115e59">MASJID</text>
                <text x="125" y="129" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f766e">BAITURRAHMAN</text>
              </g>
              <rect x="224" y="18" width="82" height="60" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="265" y="45" textAnchor="middle" fontSize="10" fontWeight="750" fill="#334155">GRAHA</text>
              <text x="265" y="59" textAnchor="middle" fontSize="10" fontWeight="750" fill="#334155">AULA</text>
              <rect x="314" y="18" width="314" height="32" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="471" y="38" textAnchor="middle" fontSize="10" fontWeight="750" fill="#334155" letterSpacing="0.08em">PARKIR UTARA</text>
              <rect x="314" y="52" width="314" height="28" rx="3" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
              <line x1="324" y1="66" x2="618" y2="66" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="6 6" />
              <text x="471" y="70" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748b">AREA PARKIR</text>
              <rect x="310" y="84" width="230" height="104" rx="4" fill="url(#courtGrad)" stroke="#7dd3fc" strokeWidth="1.5" />
              <rect x="322" y="94" width="206" height="84" rx="2" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
              <circle cx="425" cy="136" r="14" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
              <text x="425" y="133" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369a1">LAPANGAN</text>
              <text x="425" y="147" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369a1">UPACARA</text>
              <rect x="544" y="84" width="86" height="104" rx="4" fill="#dcfce7" stroke="#86efac" strokeWidth="1.5" />
              <line x1="548" y1="136" x2="626" y2="136" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 3" />
              <text x="587" y="128" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#15803d">LAPANGAN</text>
              <text x="587" y="148" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#15803d">VOLI</text>
              <rect x="634" y="18" width="92" height="170" rx="4" fill="url(#basketGrad)" stroke="#fdba74" strokeWidth="1.5" />
              <rect x="642" y="26" width="76" height="154" rx="2" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
              <line x1="642" y1="103" x2="718" y2="103" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
              <circle cx="680" cy="103" r="14" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
              <text x="680" y="96" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#9a3412">LAPANGAN</text>
              <text x="680" y="110" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#9a3412">BASKET /</text>
              <text x="680" y="124" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#9a3412">FUTSAL</text>
              <rect x="730" y="18" width="42" height="170" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
              {['P', 'A', 'R', 'K', 'I', 'R'].map((ch, i) => (
                <text key={i} x="751" y={62 + i * 18} textAnchor="middle" fontSize="10" fontWeight="800" fill="#475569">
                  {ch}
                </text>
              ))}
              {/* ZONA 2: GERBANG */}
              <g
                filter="url(#bldgShadow)"
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRoomPickFromMap('GERBANG');
                }}
              >
                <rect x="26" y="204" width="50" height="150" rx="5" fill="#090d16" />
                {['G', 'E', 'R', 'B', 'A', 'N', 'G'].map((ch, i) => (
                  <text key={i} x="51" y={228 + i * 19} textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff">
                    {ch}
                  </text>
                ))}
                <rect x="82" y="204" width="72" height="42" rx="5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.4" />
                <text x="118" y="222" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">POS</text>
                <text x="118" y="235" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">SATPAM</text>
                <polygon points="82,279 102,262 102,272 134,272 134,262 154,279 134,296 134,286 102,286 102,296" fill="#f97316" />
                <rect x="82" y="312" width="72" height="42" rx="5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.4" />
                <text x="118" y="330" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">POS</text>
                <text x="118" y="343" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">SATPAM</text>
              </g>
              {/* ZONA 3: BARIS TENGAH ATAS */}
              <g filter="url(#bldgShadow)">
                <g
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRoomPickFromMap('SERVER');
                  }}
                >
                  <rect x="495" y="247" width="66" height="66" rx="5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
                  <text x="528" y="278" textAnchor="middle" fontSize="8.8" fontWeight="750" fill="#475569">RUANG</text>
                  <text x="528" y="292" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#334155">SERVER</text>
                </g>
                <rect x="698" y="247" width="76" height="66" rx="4" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.6" />
                <text x="736" y="284" textAnchor="middle" fontSize="10.5" fontWeight="750" fill="#475569">KM</text>
                {[
                  { id: 'XIIMIPA1', label1: 'XII', label2: 'MIPA 1', x: 358 },
                  { id: 'XIIMIPA2', label1: 'XII', label2: 'MIPA 2', x: 426 },
                  { id: '', label1: 'RUANG', label2: 'PIALA', x: 494, highlight: true },
                  { id: 'XIIMIPA3', label1: 'XII', label2: 'MIPA 3', x: 562 },
                  { id: 'XIIMIPA4', label1: 'XII', label2: 'MIPA 4', x: 630 },
                  { id: '', label1: 'KM', label2: '', x: 698, w: 66 },
                ].map((rm, idx) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={idx}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: rm.id ? 'pointer' : 'default' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        if (!rm.id) return;
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={rm.x}
                        y={313}
                        width={rm.w || 68}
                        height={60}
                        rx="3"
                        fill={rm.highlight ? '#fef9c3' : getClassroomFill(rm.id, '#ffffff')}
                        stroke={getClassroomStroke(rm.id, '#94a3b8')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.2')}
                      />
                      <text
                        x={rm.x + (rm.w || 68) / 2}
                        y={rm.label2 ? 339 : 347}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="650"
                        fill={rm.highlight ? '#854d0e' : blinking ? '#9a3412' : '#475569'}
                      >
                        {rm.label1}
                      </text>
                      {rm.label2 && (
                        <text
                          x={rm.x + (rm.w || 68) / 2}
                          y={353}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="650"
                          fill={rm.highlight ? '#854d0e' : blinking ? '#9a3412' : '#475569'}
                        >
                          {rm.label2}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
              {/* ZONA 4: KOLOM KIRI */}
              <g filter="url(#bldgShadow)">
                <rect x="26" y="366" width="90" height="270" rx="5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.3" />
                <text x="71" y="504" textAnchor="middle" fontSize="11" fontWeight="750" fill="#475569">PARKIR</text>
                <rect x="26" y="636" width="90" height="190" rx="5" fill="url(#gardenGrad)" stroke="#86efac" strokeWidth="1.4" />
                {[[48, 668], [94, 682], [52, 785], [92, 796]].map(([tx, ty], i) => (
                  <g key={i}>
                    <circle cx={tx} cy={ty} r="11" fill="#4ade80" opacity="0.55" />
                    <circle cx={tx - 2} cy={ty - 2} r="6" fill="#22c55e" opacity="0.6" />
                  </g>
                ))}
                <text x="71" y="734" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15803d">TAMAN</text>
                <rect x="26" y="826" width="90" height="50" rx="5" fill="#ffe4e6" stroke="#fda4af" strokeWidth="1.4" />
                <text x="71" y="855" textAnchor="middle" fontSize="10" fontWeight="800" fill="#be123c">POLIKLINIK</text>
                <g
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRoomPickFromMap('AULA');
                  }}
                >
                  <rect x="132" y="366" width="76" height="154" rx="5" fill="#f1f5f9" stroke="#475569" strokeWidth="1.8" />
                  <text x="170" y="424" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1e293b">AULA</text>
                  <text x="170" y="439" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">KI HAJAR</text>
                  <text x="170" y="454" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">DEWAN-</text>
                  <text x="170" y="469" textAnchor="middle" fontSize="9.5" fontWeight="750" fill="#334155">TARA</text>
                </g>
                <rect x="132" y="520" width="76" height="44" rx="4" fill="#fef3c7" stroke="#fcd34d" strokeWidth="1.3" />
                <text x="170" y="540" textAnchor="middle" fontSize="8.8" fontWeight="750" fill="#92400e">KOPERASI</text>
                <text x="170" y="552" textAnchor="middle" fontSize="8.8" fontWeight="750" fill="#92400e">SEKOLAH</text>
                <rect x="132" y="576" width="74" height="90" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
                <text x="169" y="618" textAnchor="middle" fontSize="10" fontWeight="650" fill="#475569">R.</text>
                <text x="169" y="632" textAnchor="middle" fontSize="10" fontWeight="650" fill="#475569">BK</text>
                <rect x="132" y="666" width="74" height="86" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
                <text x="169" y="704" textAnchor="middle" fontSize="9.2" fontWeight="650" fill="#475569">RUANG</text>
                <text x="169" y="717" textAnchor="middle" fontSize="9.2" fontWeight="650" fill="#475569">KARAWI-</text>
                <text x="169" y="730" textAnchor="middle" fontSize="9.2" fontWeight="650" fill="#475569">TAN</text>
                <rect x="132" y="752" width="74" height="84" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
                <text x="169" y="791" textAnchor="middle" fontSize="10" fontWeight="650" fill="#475569">RUANG</text>
                <text x="169" y="805" textAnchor="middle" fontSize="10" fontWeight="650" fill="#475569">OSIS</text>
              </g>
              {/* ZONA 5: BLOK VERTIKAL GURU & X-9..X-5 */}
              <g filter="url(#bldgShadow)">
                {[
                  { id: 'X9', left: 'R. GURU', right: 'X-9', y: 344, h: 72 },
                  { id: 'X8', left: '', right: 'X-8', y: 416, h: 68 },
                  { id: 'X7', left: '', right: 'X-7', y: 484, h: 68 },
                  { id: 'X6', left: 'R. WAKA', right: 'X-6', y: 552, h: 70 },
                  { id: 'X5', left: 'R. TM', right: 'X-5', y: 622, h: 68 },
                  { id: '', left: 'R. KS', right: 'R. SENI', y: 690, h: 72 },
                  { id: '', left: 'R. TAS', right: 'R. BK', y: 762, h: 74 },
                ].map((row, i) => {
                  const blinking = isClassBlinking(row.id);
                  return (
                    <g key={i}>
                      <rect x="234" y={row.y} width="38" height={row.h} fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.1" />
                      {row.left && (
                        <text x="253" y={row.y + row.h / 2 + 3} textAnchor="middle" fontSize="8.2" fontWeight="750" fill="#475569">
                          {row.left}
                        </text>
                      )}
                      <g
                        className={blinking ? 'laborrow-blink-room' : undefined}
                        style={{ cursor: row.id ? 'pointer' : 'default' }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          if (!row.id) return;
                          e.stopPropagation();
                          handleRoomPickFromMap(row.id);
                        }}
                      >
                        <rect
                          x="272"
                          y={row.y}
                          width="74"
                          height={row.h}
                          fill={getClassroomFill(row.id, '#ffffff')}
                          stroke={getClassroomStroke(row.id, '#64748b')}
                          strokeWidth={getClassroomStrokeWidth(row.id, '1.6')}
                        />
                        <text
                          x="309"
                          y={row.y + row.h / 2 + 4}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="750"
                          fill={blinking ? '#9a3412' : '#1e293b'}
                        >
                          {row.right}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
              {/* ZONA 6: BLOK TENGAH */}
              <g filter="url(#bldgShadow)">
                {[
                  { id: 'X10', lbl: 'X-10' },
                  { id: 'X11', lbl: 'X-11' },
                  { id: 'X12', lbl: 'X-12' },
                ].map((rm, i) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={rm.lbl}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={354 + i * 88}
                        y="418"
                        width="88"
                        height="66"
                        rx="3"
                        fill={getClassroomFill(rm.id, '#ffffff')}
                        stroke={getClassroomStroke(rm.id, '#94a3b8')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.2')}
                      />
                      <text x={398 + i * 88} y="455" textAnchor="middle" fontSize="10.5" fontWeight="650" fill={blinking ? '#9a3412' : '#334155'}>
                        {rm.lbl}
                      </text>
                    </g>
                  );
                })}
                <g
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRoomPickFromMap('PERPUS');
                  }}
                >
                  <rect x="354" y="516" width="264" height="66" rx="5" fill="url(#libGrad)" stroke="#a5b4fc" strokeWidth="1.5" />
                  <text x="486" y="553" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#3730a3" letterSpacing="0.04em">
                    PERPUSTAKAAN
                  </text>
                </g>
                <rect x="354" y="582" width="132" height="68" rx="4" fill="url(#gardenGrad)" stroke="#86efac" strokeWidth="1.3" />
                <text x="420" y="613" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d">TAMAN</text>
                <text x="420" y="627" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d">BACA</text>
                <rect x="486" y="582" width="132" height="68" rx="4" fill="url(#gardenGrad)" stroke="#86efac" strokeWidth="1.3" />
                <circle cx="510" cy="605" r="8" fill="#4ade80" opacity="0.55" />
                <circle cx="594" cy="632" r="9" fill="#4ade80" opacity="0.55" />
                <text x="552" y="620" textAnchor="middle" fontSize="10" fontWeight="800" fill="#15803d">TAMAN</text>
                {[
                  { id: '', l1: 'RUANG', l2: 'BK' },
                  { id: '', l1: 'RUANG', l2: 'BK' },
                  { id: 'XIIMIPA9', l1: 'XII', l2: 'MIPA 9' },
                ].map((rm, i) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={i}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: rm.id ? 'pointer' : 'default' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        if (!rm.id) return;
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={354 + i * 88}
                        y="678"
                        width="88"
                        height="66"
                        rx="3"
                        fill={getClassroomFill(rm.id, '#ffffff')}
                        stroke={getClassroomStroke(rm.id, '#94a3b8')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.2')}
                      />
                      <text x={398 + i * 88} y="708" textAnchor="middle" fontSize="10" fontWeight="650" fill={blinking ? '#9a3412' : '#334155'}>
                        {rm.l1}
                      </text>
                      <text x={398 + i * 88} y="722" textAnchor="middle" fontSize="10" fontWeight="650" fill={blinking ? '#9a3412' : '#334155'}>
                        {rm.l2}
                      </text>
                    </g>
                  );
                })}
                {[
                  { id: 'XI1', lbl: 'XI - 1' },
                  { id: 'XI2', lbl: 'XI - 2' },
                  { id: 'XI3', lbl: 'XI - 3' },
                ].map((rm, i) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={rm.lbl}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={354 + i * 88}
                        y="772"
                        width="88"
                        height="66"
                        rx="3"
                        fill={getClassroomFill(rm.id, '#ffffff')}
                        stroke={getClassroomStroke(rm.id, '#94a3b8')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.2')}
                      />
                      <text x={398 + i * 88} y="809" textAnchor="middle" fontSize="10.5" fontWeight="650" fill={blinking ? '#9a3412' : '#334155'}>
                        {rm.lbl}
                      </text>
                    </g>
                  );
                })}
                {[
                  { id: 'XI4', lbl: 'XI - 4' },
                  { id: 'XI5', lbl: 'XI - 5' },
                  { id: 'XI6', lbl: 'XI - 6' },
                ].map((rm, i) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={rm.lbl}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={360 + i * 88}
                        y="878"
                        width="88"
                        height="62"
                        rx="3"
                        fill={getClassroomFill(rm.id, '#ffffff')}
                        stroke={getClassroomStroke(rm.id, '#64748b')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.6')}
                      />
                      <text x={404 + i * 88} y="913" textAnchor="middle" fontSize="10.5" fontWeight="750" fill={blinking ? '#9a3412' : '#1e293b'}>
                        {rm.lbl}
                      </text>
                    </g>
                  );
                })}
                {[
                  { id: 'XI12', lbl: 'XI - 12' },
                  { id: 'XI11', lbl: 'XI - 11' },
                  { id: 'XI10', lbl: 'XI - 10' },
                ].map((rm, i) => {
                  const blinking = isClassBlinking(rm.id);
                  return (
                    <g
                      key={rm.lbl}
                      className={blinking ? 'laborrow-blink-room' : undefined}
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRoomPickFromMap(rm.id);
                      }}
                    >
                      <rect
                        x={354 + i * 88}
                        y="940"
                        width="88"
                        height="60"
                        rx="3"
                        fill={getClassroomFill(rm.id, '#f8fafc')}
                        stroke={getClassroomStroke(rm.id, '#94a3b8')}
                        strokeWidth={getClassroomStrokeWidth(rm.id, '1.2')}
                      />
                      <text x={398 + i * 88} y="974" textAnchor="middle" fontSize="10" fontWeight="650" fill={blinking ? '#9a3412' : '#475569'}>
                        {rm.lbl}
                      </text>
                    </g>
                  );
                })}
              </g>
              {/* ZONA 7: SAYAP KANAN */}
              <g filter="url(#bldgShadow)">
                {[
                  { lid: 'XIIMIPA5', rid: 'X4', l1: 'XII', l2: 'MIPA 5', r: 'X-4', y: 396 },
                  { lid: 'XIIMIPA6', rid: 'X3', l1: 'XII', l2: 'MIPA 6', r: 'X-3', y: 462 },
                  { lid: 'XIIMIPA7', rid: 'X2', l1: 'XII', l2: 'MIPA 7', r: 'X-2', y: 528 },
                  { lid: 'XIIMIPA8', rid: 'X1', l1: 'XII', l2: 'MIPA 8', r: 'X-1', y: 594 },
                ].map((row, i) => {
                  const blinkL = isClassBlinking(row.lid);
                  const blinkR = isClassBlinking(row.rid);
                  return (
                    <g key={i}>
                      <g
                        className={blinkL ? 'laborrow-blink-room' : undefined}
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRoomPickFromMap(row.lid);
                        }}
                      >
                        <rect
                          x="634"
                          y={row.y}
                          width="68"
                          height="66"
                          rx="3"
                          fill={getClassroomFill(row.lid, '#f8fafc')}
                          stroke={getClassroomStroke(row.lid, '#94a3b8')}
                          strokeWidth={getClassroomStrokeWidth(row.lid, '1.2')}
                        />
                        <text x="668" y={row.y + 29} textAnchor="middle" fontSize="9.5" fontWeight="650" fill={blinkL ? '#9a3412' : '#475569'}>
                          {row.l1}
                        </text>
                        <text x="668" y={row.y + 43} textAnchor="middle" fontSize="9.5" fontWeight="650" fill={blinkL ? '#9a3412' : '#475569'}>
                          {row.l2}
                        </text>
                      </g>
                      <g
                        className={blinkR ? 'laborrow-blink-room' : undefined}
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRoomPickFromMap(row.rid);
                        }}
                      >
                        <rect
                          x="702"
                          y={row.y - 8}
                          width="72"
                          height="66"
                          rx="3"
                          fill={getClassroomFill(row.rid, '#ffffff')}
                          stroke={getClassroomStroke(row.rid, '#64748b')}
                          strokeWidth={getClassroomStrokeWidth(row.rid, '1.6')}
                        />
                        <text x="738" y={row.y + 29} textAnchor="middle" fontSize="10.5" fontWeight="750" fill={blinkR ? '#9a3412' : '#1e293b'}>
                          {row.r}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <rect x="712" y="672" width="62" height="60" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
                <text x="743" y="706" textAnchor="middle" fontSize="10" fontWeight="750" fill="#475569">KM</text>
                {[
                  { lid: 'XIIIPS1', rid: 'XI7', l1: 'XII', l2: 'IPS 1', r: 'XI - 7', y: 758 },
                  { lid: 'XIIIPS2', rid: 'XI8', l1: 'XII', l2: 'IPS 2', r: 'XI - 8', y: 824 },
                  { lid: 'XIIIPS3', rid: 'XI9', l1: 'XII', l2: 'IPS 3', r: 'XI - 9', y: 890 },
                ].map((row, i) => {
                  const blinkL = isClassBlinking(row.lid);
                  const blinkR = isClassBlinking(row.rid);
                  return (
                    <g key={i}>
                      <g
                        className={blinkL ? 'laborrow-blink-room' : undefined}
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRoomPickFromMap(row.lid);
                        }}
                      >
                        <rect
                          x="634"
                          y={row.y}
                          width="68"
                          height="66"
                          rx="3"
                          fill={getClassroomFill(row.lid, '#f8fafc')}
                          stroke={getClassroomStroke(row.lid, '#94a3b8')}
                          strokeWidth={getClassroomStrokeWidth(row.lid, '1.2')}
                        />
                        <text x="668" y={row.y + 29} textAnchor="middle" fontSize="9.5" fontWeight="650" fill={blinkL ? '#9a3412' : '#475569'}>
                          {row.l1}
                        </text>
                        <text x="668" y={row.y + 43} textAnchor="middle" fontSize="9.5" fontWeight="650" fill={blinkL ? '#9a3412' : '#475569'}>
                          {row.l2}
                        </text>
                      </g>
                      <g
                        className={blinkR ? 'laborrow-blink-room' : undefined}
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRoomPickFromMap(row.rid);
                        }}
                      >
                        <rect
                          x="702"
                          y={row.y - 8}
                          width="72"
                          height="66"
                          rx="3"
                          fill={getClassroomFill(row.rid, '#ffffff')}
                          stroke={getClassroomStroke(row.rid, '#64748b')}
                          strokeWidth={getClassroomStrokeWidth(row.rid, '1.6')}
                        />
                        <text x="738" y={row.y + 29} textAnchor="middle" fontSize="10.5" fontWeight="750" fill={blinkR ? '#9a3412' : '#1e293b'}>
                          {row.r}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <rect x="642" y="968" width="66" height="68" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
                <text x="675" y="1006" textAnchor="middle" fontSize="9.8" fontWeight="750" fill="#475569">GUDANG</text>
              </g>
              {/* ZONA 8: HUTAN & KANTIN */}
              <g filter="url(#bldgShadow)">
                <rect x="26" y="952" width="194" height="84" rx="6" fill="url(#gardenGrad)" stroke="#4ade80" strokeWidth="1.5" />
                {[[54, 976], [188, 978], [50, 1014], [192, 1014]].map(([tx, ty], i) => (
                  <g key={i}>
                    <circle cx={tx} cy={ty} r="12" fill="#22c55e" opacity="0.35" />
                    <circle cx={tx - 2} cy={ty - 2} r="7" fill="#16a34a" opacity="0.4" />
                  </g>
                ))}
                <text x="123" y="990" textAnchor="middle" fontSize="11" fontWeight="800" fill="#14532d">HUTAN</text>
                <text x="123" y="1006" textAnchor="middle" fontSize="11" fontWeight="800" fill="#14532d">SEKOLAH</text>
                <rect x="26" y="1052" width="208" height="48" rx="5" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.3" />
                <text x="130" y="1080" textAnchor="middle" fontSize="10.5" fontWeight="750" fill="#475569">KM</text>
                <g
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRoomPickFromMap('KANTIN');
                  }}
                >
                  <rect x="234" y="1052" width="176" height="48" rx="5" fill="url(#foodGrad)" stroke="#fbbf24" strokeWidth="1.3" />
                  <text x="322" y="1080" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#92400e">KANTIN</text>
                  <rect x="410" y="1052" width="212" height="48" rx="5" fill="url(#foodGrad)" stroke="#f59e0b" strokeWidth="1.4" />
                  <text x="516" y="1080" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#78350f">FOODCOURT</text>
                  <rect x="622" y="1052" width="152" height="48" rx="5" fill="url(#foodGrad)" stroke="#fbbf24" strokeWidth="1.3" />
                  <text x="698" y="1080" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#92400e">KANTIN</text>
                </g>
              </g>
              {/* ================= 7 LABORATORIUM INTERAKTIF ================= */}
              {bookableLabs.map((l, idx) => {
                const geo = getGeometry(l);
                const cx = (geo.x / 100) * 800;
                const cy = (geo.y / 100) * 1120;
                const status = getRoomStatus(l);
                const unavailable = isLabUnavailable(l);
                const sched = getActiveScheduleForLab(l);
                const isLabBlinking = activeBorrowedLabCodes.has(normalizeLabCode(l.laboratory_code));
                const isDimmed =
                  (filterMode === 'ready' && status.code !== 'ready') ||
                  (filterMode === 'inuse' && status.code === 'ready');
                const isSelected = l === active;
                const bioStatusLabel = unavailable
                  ? 'PERBAIKAN / TIDAK TERSEDIA'
                  : sched
                    ? sched.liveState === 'ongoing'
                      ? `Dipakai: ${sched.className}`
                      : sched.liveState === 'upcoming'
                        ? `Dibooking: ${sched.className}`
                        : `Menunggu ACC: ${sched.className}`
                    : counts[l.id || '']
                      ? `${counts[l.id!].available} alat tersedia`
                      : 'Tersedia';
                return (
                  <g
                    key={l.id || l.laboratory_code}
                    className={isLabBlinking ? 'laborrow-blink-room' : undefined}
                    filter={isSelected ? 'url(#labActiveShadow)' : 'url(#bldgShadow)'}
                    style={{ cursor: 'pointer', opacity: isDimmed ? 0.26 : 1, transition: 'all 0.2s ease' }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRoomPickFromMap(l.laboratory_code, l);
                    }}
                  >
                    <rect
                      x={cx - geo.w / 2}
                      y={cy - geo.h / 2}
                      width={geo.w}
                      height={geo.h}
                      rx="6"
                      fill={unavailable ? '#fee2e2' : isSelected ? '#f97316' : status.fill}
                      stroke={unavailable ? '#dc2626' : isSelected ? '#090d16' : status.stroke}
                      strokeWidth={isSelected || unavailable || isLabBlinking ? '3' : '2'}
                    />
                    <rect
                      x={cx - geo.w / 2 + 1}
                      y={cy - geo.h / 2 + 1}
                      width={geo.w - 2}
                      height="17"
                      rx="5"
                      fill={unavailable ? '#dc2626' : isSelected ? '#090d16' : status.header}
                    />
                    <text x={cx - geo.w / 2 + 9} y={cy - geo.h / 2 + 12.5} textAnchor="start" fontSize="8.5" fontWeight="800" fill="#ffffff">
                      #{idx + 1}
                    </text>
                    <circle
                      cx={cx + geo.w / 2 - 9}
                      cy={cy - geo.h / 2 + 9.5}
                      r="3.2"
                      fill={unavailable ? '#fecaca' : status.code === 'inuse' || isLabBlinking ? '#fb923c' : '#22c55e'}
                    />
                    {l.laboratory_code === 'BIO' ? (
                      <>
                        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="11.5" fontWeight="800" fill={unavailable ? '#7f1d1d' : isSelected ? '#090d16' : '#0f172a'}>
                          LAB. BIOLOGI
                        </text>
                        <text
                          x={cx}
                          y={cy + 20}
                          textAnchor="middle"
                          fontSize="9.2"
                          fontWeight="800"
                          fill={unavailable ? '#dc2626' : isSelected ? '#090d16' : status.code === 'inuse' ? '#c2410c' : '#15803d'}
                        >
                          {bioStatusLabel}
                        </text>
                      </>
                    ) : l.laboratory_code === 'FIS' || l.laboratory_code === 'KIM' ? (
                      <>
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={unavailable ? '#991b1b' : isSelected ? '#090d16' : '#475569'}>
                          LAB.
                        </text>
                        <text x={cx} y={cy + 17} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={unavailable ? '#7f1d1d' : isSelected ? '#090d16' : '#0f172a'}>
                          {l.laboratory_code === 'FIS' ? 'FISIKA' : 'KIMIA'}
                        </text>
                        {unavailable ? (
                          <text x={cx} y={cy + 29} textAnchor="middle" fontSize="7.2" fontWeight="800" fill="#dc2626">
                            PERBAIKAN
                          </text>
                        ) : (
                          sched && (
                            <text x={cx} y={cy + 29} textAnchor="middle" fontSize="7.5" fontWeight="800" fill={isSelected ? '#090d16' : '#c2410c'}>
                              {sched.className}
                            </text>
                          )
                        )}
                      </>
                    ) : (
                      <>
                        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="8.8" fontWeight="750" fill={unavailable ? '#991b1b' : isSelected ? '#090d16' : '#475569'}>
                          LABKOM
                        </text>
                        <text x={cx} y={cy + 17} textAnchor="middle" fontSize="11.5" fontWeight="800" fill={unavailable ? '#7f1d1d' : isSelected ? '#090d16' : '#0f172a'}>
                          {l.name.replace('LABKOM ', '')}
                        </text>
                        {unavailable ? (
                          <text x={cx} y={cy + 29} textAnchor="middle" fontSize="7.2" fontWeight="800" fill="#dc2626">
                            PERBAIKAN
                          </text>
                        ) : (
                          sched && (
                            <text x={cx} y={cy + 29} textAnchor="middle" fontSize="7.5" fontWeight="800" fill={isSelected ? '#090d16' : '#c2410c'}>
                              {sched.className}
                            </text>
                          )
                        )}
                      </>
                    )}
                  </g>
                );
              })}
              {/* ================= SOROTAN BERKEDIP DI RUANG KELAS PEMINJAM AKTIF ================= */}
              {Array.from(activeBorrowerClassKeys).map((clsKey) => {
                const coord = CLASSROOM_COORDS[clsKey];
                if (!coord) return null;
                return (
                  <g key={`blink-class-ring-${clsKey}`} pointerEvents="none">
                    <rect
                      x={coord.x - 36}
                      y={coord.y - 31}
                      width="72"
                      height="62"
                      rx="8"
                      fill="none"
                      stroke="#ea580c"
                      className="laborrow-blink-ring"
                    />
                    <circle
                      cx={coord.x + 26}
                      cy={coord.y - 21}
                      r="5"
                      fill="#ea580c"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="laborrow-blink-room"
                    />
                  </g>
                );
              })}
              {/* ================= VISUALISASI RUTE NAVIGASI KORIDOR ================= */}
              {navPolylineData && (
                <g pointerEvents="none">
                  <polyline
                    points={navPolylineData.pointsStr}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="9 5"
                    markerEnd="url(#navArrow)"
                  />
                  <circle
                    cx={navPolylineData.startPt.x}
                    cy={navPolylineData.startPt.y}
                    r={6.5}
                    fill="#16a34a"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx={navPolylineData.endPt.x}
                    cy={navPolylineData.endPt.y}
                    r={6.5}
                    fill="#090d16"
                    stroke="#f97316"
                    strokeWidth="2.4"
                  />
                </g>
              )}
              {/* ================= RUTE & KARTU ALAT AKTIF KE RUANG KELAS ================= */}
              {groupedLoansByClass.map(({ destKey, dest, loans: classLoans }) => {
                const uniqueLabCodes = Array.from(new Set(classLoans.map((l) => l.fromLabCode)));
                const primaryLoan = classLoans.find((l) => l.id === selectedLoanId) || classLoans[0];
                const isGroupFocused = classLoans.some((l) => l.id === selectedLoanId);
                const extraCount = classLoans.length - 1;
                return (
                  <g key={`loan-group-${destKey}`}>
                    {uniqueLabCodes.map((labCode) => {
                      const labGeo = EXACT_BLUEPRINT_POS[labCode];
                      if (!labGeo) return null;
                      const startAnchor = ROOM_DOOR_ANCHORS[labCode];
                      const sx = startAnchor ? startAnchor.doorX : (labGeo.x / 100) * 800;
                      const sy = startAnchor ? startAnchor.doorY : (labGeo.y / 100) * 1120;
                      const loanRoute = computeRouteBetweenIds(labCode, destKey, algorithm);
                      const corridorPoints = loanRoute
                        ? buildOrthogonalPathPoints(loanRoute.path)
                            .map((p) => `${p.x},${p.y}`)
                            .join(' ')
                        : `${sx},${sy} ${dest.x},${dest.y}`;
                      return (
                        <g key={`route-${labCode}-${destKey}`}>
                          <polyline
                            points={corridorPoints}
                            fill="none"
                            stroke="#ea580c"
                            strokeWidth={isGroupFocused ? '3.5' : '2.4'}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray="7 5"
                            markerEnd="url(#trackArrow)"
                          />
                          <circle
                            cx={sx}
                            cy={sy}
                            r="5"
                            fill="#ea580c"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                            className="laborrow-blink-room"
                          />
                        </g>
                      );
                    })}
                    <g
                      transform={`translate(${dest.x - 58}, ${dest.y - 46})`}
                      className="laborrow-blink-room"
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLoanId(isGroupFocused ? null : primaryLoan.id);
                        setAsideTab('tools');
                      }}
                    >
                      {extraCount > 0 && (
                        <rect x="4" y="-5" width="108" height="38" rx="8" fill="#ea580c" opacity="0.85" />
                      )}
                      <rect
                        width="116"
                        height="40"
                        rx="8"
                        fill="#090d16"
                        stroke={isGroupFocused ? '#ffffff' : '#f97316'}
                        strokeWidth={isGroupFocused ? '2.5' : '1.8'}
                        filter="url(#bldgShadow)"
                      />
                      <image
                        href={primaryLoan.itemImage}
                        x="5"
                        y="6"
                        width="34"
                        height="28"
                        preserveAspectRatio="xMidYMid slice"
                      />
                      <text x="44" y="17" fontSize="8.2" fontWeight="800" fill="#ffffff">
                        {primaryLoan.itemName.slice(0, 12)}
                        {primaryLoan.itemName.length > 12 ? '…' : ''}
                      </text>
                      <text x="44" y="29" fontSize="7.4" fontWeight="750" fill="#fb923c">
                        {dest.label} · {extraCount > 0 ? `${classLoans.length} alat` : `${primaryLoan.quantity}x`}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
            {draft && (
              <span className="draft-marker" style={{ left: draft.x + '%', top: draft.y + '%' }}>
                +
              </span>
            )}
          </div>
        </div>

        <div
          className="map-foot"
          style={{
            padding: '12px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            background: '#090d16',
            borderTop: '1px solid #27272a',
          }}
        >
          <span style={{ color: '#a1a1aa' }}>Klik ruangan/kelas mana saja di denah untuk mengatur rute navigasi.</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11.5px', fontWeight: 600, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#4ade80' }}>
              <i style={{ width: 9, height: 9, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} /> Titik Awal
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#fb923c' }}>
              <i style={{ width: 9, height: 9, borderRadius: '50%', background: '#f97316', display: 'inline-block' }} /> Tujuan
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#fed7aa' }}>
              <i style={{ width: 9, height: 9, borderRadius: '3px', background: '#ea580c', display: 'inline-block' }} /> Berkedip = Aktif Meminjam
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#f87171' }}>
              <i style={{ width: 9, height: 9, borderRadius: '3px', background: '#dc2626', display: 'inline-block' }} /> Perbaikan
            </span>
          </div>
        </div>
      </div>

      {/* PANEL KANAN */}
      <aside className="map-aside" style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', minWidth: 0 }}>
        <div
          className="card"
          style={{
            borderRadius: '16px',
            marginBottom: 0,
            background: '#fff7ed',
            border: '1.5px solid #fdba74',
            padding: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <strong style={{ fontSize: '13px', color: '#090d16', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Route size={16} color="#ea580c" /> Penunjuk Arah Sekolah (Maps)
            </strong>
            <button
              type="button"
              onClick={() => setShowNavPath(!showNavPath)}
              style={{
                border: '1px solid #fdba74',
                background: '#ffffff',
                borderRadius: '6px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#ea580c',
                cursor: 'pointer',
              }}
            >
              {showNavPath ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '8px' }}>
            {(['dijkstra', 'bfs'] as const).map((algo) => {
              const activeAlgo = algorithm === algo;
              return (
                <button
                  key={algo}
                  type="button"
                  onClick={() => {
                    setAlgorithm(algo);
                    setNearestLabMessage(null);
                  }}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '7px',
                    fontSize: '11px',
                    fontWeight: 750,
                    border: activeAlgo ? '1px solid #ea580c' : '1px solid #fed7aa',
                    background: activeAlgo ? '#ea580c' : '#ffffff',
                    color: activeAlgo ? '#ffffff' : '#090d16',
                    cursor: 'pointer',
                  }}
                >
                  {algo === 'dijkstra' ? 'Dijkstra (Jarak)' : 'BFS (Langkah)'}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={findNearestEmptyLabFromStart}
            style={{
              width: '100%',
              marginBottom: '10px',
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid #090d16',
              background: '#090d16',
              color: '#fb923c',
              fontSize: '11.5px',
              fontWeight: 750,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Compass size={14} /> Cari Lab Kosong Terdekat ({algorithm === 'bfs' ? 'BFS' : 'Dijkstra'})
          </button>
          {nearestLabMessage && (
            <div
              style={{
                marginBottom: '10px',
                padding: '7px 10px',
                borderRadius: '8px',
                background: '#ecfdf5',
                border: '1px solid #6ee7b7',
                color: '#065f46',
                fontSize: '11.5px',
                fontWeight: 650,
              }}
            >
              {nearestLabMessage}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#15803d', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} /> Titik Awal:
                  </span>
                  <button
                    type="button"
                    onClick={() => setMapClickTarget(mapClickTarget === 'start' ? 'none' : 'start')}
                    style={{
                      border: 'none',
                      background: mapClickTarget === 'start' ? '#16a34a' : 'transparent',
                      color: mapClickTarget === 'start' ? '#ffffff' : '#15803d',
                      borderRadius: '4px',
                      padding: '1px 6px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {mapClickTarget === 'start' ? 'Klik di peta…' : 'Pilih di peta'}
                  </button>
                </div>
                <select
                  value={startVertexId}
                  onChange={(e) => {
                    setStartVertexId(e.target.value);
                    setShowNavPath(true);
                    setNearestLabMessage(null);
                  }}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: '1px solid #86efac',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: '#ffffff',
                    color: '#090d16',
                  }}
                >
                  <optgroup label="Fasilitas & Gerbang">
                    {locationGroups.facilities.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Laboratorium">
                    {locationGroups.labs.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Ruang Kelas">
                    {locationGroups.classrooms.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#c2410c', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#ea580c', display: 'inline-block' }} /> Tujuan:
                  </span>
                  <button
                    type="button"
                    onClick={() => setMapClickTarget(mapClickTarget === 'end' ? 'none' : 'end')}
                    style={{
                      border: 'none',
                      background: mapClickTarget === 'end' ? '#ea580c' : 'transparent',
                      color: mapClickTarget === 'end' ? '#ffffff' : '#c2410c',
                      borderRadius: '4px',
                      padding: '1px 6px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {mapClickTarget === 'end' ? 'Klik di peta…' : 'Pilih di peta'}
                  </button>
                </div>
                <select
                  value={endVertexId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEndVertexId(val);
                    setShowNavPath(true);
                    setNearestLabMessage(null);
                    const matchedLab = bookableLabs.find((l) => l.laboratory_code === val);
                    if (matchedLab) setActive(matchedLab);
                  }}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: '1px solid #fdba74',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: '#ffffff',
                    color: '#090d16',
                  }}
                >
                  <optgroup label="Laboratorium">
                    {locationGroups.labs.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Ruang Kelas">
                    {locationGroups.classrooms.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Fasilitas & Gerbang">
                    {locationGroups.facilities.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.label}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>
            <button
              type="button"
              title="Tukar Titik Awal dan Tujuan"
              onClick={swapRouteEndpoints}
              style={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                border: '1px solid #fdba74',
                background: '#ffffff',
                color: '#ea580c',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                marginTop: '14px',
              }}
            >
              <ArrowLeftRight size={15} />
            </button>
          </div>
          {navRoute && (
            <div
              style={{
                marginTop: '10px',
                paddingTop: '8px',
                borderTop: '1px dashed #fdba74',
                fontSize: '11.5px',
                color: '#431407',
                lineHeight: 1.45,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                <strong>
                  Rute {algorithm === 'bfs' ? 'BFS' : 'Dijkstra'} ({navRoute.hopCount} segmen):
                </strong>
                <span style={{ fontWeight: 700, color: '#ea580c' }}>
                  ~{Math.max(5, Math.round(navRoute.totalDistance * 0.16))} m
                </span>
              </div>
              <div style={{ fontWeight: 600 }}>
                {navRoute.path
                  .filter((n, idx, arr) => idx === 0 || idx === arr.length - 1 || !n.id.startsWith('COR_'))
                  .map((node) => node.label || node.id)
                  .join(' → ')}
              </div>
            </div>
          )}
        </div>

        {/* TABS */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '6px',
            background: '#090d16',
            padding: '6px',
            borderRadius: '14px',
            border: '1px solid #27272a',
          }}
        >
          {[
            { id: 'rooms', label: `Lab (${bookableLabs.length})` },
            { id: 'tools', label: `Alat (${activeLoans.length})` },
            { id: 'schedules', label: `Jadwal (${scheduleTracks.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAsideTab(t.id as 'rooms' | 'tools' | 'schedules')}
              style={{
                padding: '8px 6px',
                borderRadius: '10px',
                fontSize: '12px',
                fontWeight: 700,
                border: 'none',
                background: asideTab === t.id ? '#f97316' : 'transparent',
                color: asideTab === t.id ? '#090d16' : '#d4d4d8',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {asideTab === 'rooms' && (
          <>
            <div className="card" style={{ borderRadius: '16px', marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '16px' }}>Ruang laboratorium</h3>
                <span className="badge amber">{bookableLabs.length} ruang</span>
              </div>
              <div className="search-input">
                <Search size={18} />
                <input aria-label="Cari ruangan" placeholder="Cari nama ruangan…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="room-list">
                {bookableLabs
                  .filter((l) => l.name.toLowerCase().includes(query.toLowerCase()))
                  .map((l, i) => {
                    const status = getRoomStatus(l);
                    const unavailable = isLabUnavailable(l);
                    const isSelected = l === active;
                    const distFromStart = dijkstraShortestPath(
                      mapAnyIdToMapDataNode(startVertexId),
                      resolveLabNodeId(l.laboratory_code, l.name)
                    ).totalDistance;
                    const estM = Number.isFinite(distFromStart) ? Math.max(5, Math.round(distFromStart * 0.16)) : null;
                    return (
                      <button
                        key={l.laboratory_code}
                        className={isSelected ? 'active' : ''}
                        onClick={() => select(l)}
                        style={{
                          border: unavailable
                            ? '1px solid #ef4444'
                            : isSelected
                              ? '1px solid #f97316'
                              : '1px solid transparent',
                          background: unavailable ? '#fef2f2' : isSelected ? '#fff7ed' : undefined,
                          marginBottom: '4px',
                        }}
                      >
                        <span
                          className="room-index"
                          style={{
                            background: unavailable ? '#dc2626' : isSelected ? '#f97316' : '#090d16',
                            color: unavailable ? '#ffffff' : isSelected ? '#090d16' : '#ffffff',
                            borderColor: unavailable ? '#dc2626' : isSelected ? '#f97316' : '#27272a',
                            fontWeight: 800,
                          }}
                        >
                          {i + 1}
                        </span>
                        <span style={{ flex: 1 }}>
                          <strong style={{ display: 'block', fontSize: '12.5px', color: unavailable ? '#991b1b' : isSelected ? '#c2410c' : '#18181b' }}>
                            {l.name}
                          </strong>
                          <small style={{ color: unavailable ? '#dc2626' : undefined }}>
                            {status.label}
                            {estM !== null ? ` · ~${estM} m` : ''}
                          </small>
                        </span>
                        <span title={status.label} style={{ width: 8, height: 8, borderRadius: '50%', background: status.dot, flexShrink: 0 }} />
                      </button>
                    );
                  })}
              </div>
            </div>
            {active && (
              <div
                className="card"
                style={{
                  borderRadius: '16px',
                  marginBottom: 0,
                  border: isLabUnavailable(active) ? '1.5px solid #ef4444' : '1px solid #fed7aa',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span
                    className="eyebrow"
                    style={{
                      color: isLabUnavailable(active) ? '#dc2626' : '#ea580c',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      margin: 0,
                    }}
                  >
                    <Compass size={13} /> DETAIL RUANGAN
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: isLabUnavailable(active)
                        ? '#991b1b'
                        : getRoomStatus(active).code === 'ready'
                          ? '#15803d'
                          : '#c2410c',
                      background: isLabUnavailable(active)
                        ? '#fee2e2'
                        : getRoomStatus(active).code === 'ready'
                          ? '#dcfce7'
                          : '#ffedd5',
                      padding: '3px 8px',
                      borderRadius: '999px',
                    }}
                  >
                    {isLabUnavailable(active) ? (
                      <Wrench size={12} />
                    ) : getRoomStatus(active).code === 'ready' ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <AlertCircle size={12} />
                    )}
                    {getRoomStatus(active).label}
                  </span>
                </div>
                <h3 style={{ fontSize: '18px', color: '#090d16' }}>{active.name}</h3>
                <p style={{ marginTop: '2px' }}>
                  {active.laboratory_code} · Kapasitas {active.capacity || 40} orang
                </p>
                {isLabUnavailable(active) && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fca5a5',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      margin: '10px 0',
                      fontSize: '12px',
                      color: '#7f1d1d',
                    }}
                  >
                    <strong style={{ color: '#991b1b', display: 'block', marginBottom: '3px' }}>
                      Status Ruangan: Sedang Perbaikan / Ditutup Sementara
                    </strong>
                    <span>
                      {active.description || 'Ruangan ini sedang dalam perbaikan atau pemeliharaan fasilitas dan sementara tidak dapat digunakan.'}
                    </span>
                  </div>
                )}
                {getActiveScheduleForLab(active) && (
                  <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px', padding: '10px', margin: '10px 0', fontSize: '12px' }}>
                    <strong style={{ color: '#c2410c', display: 'block' }}>
                      {getActiveScheduleForLab(active)!.liveState === 'ongoing'
                        ? 'Sedang dipakai:'
                        : getActiveScheduleForLab(active)!.liveState === 'upcoming'
                          ? 'Jadwal disetujui:'
                          : 'Menunggu persetujuan:'}
                    </strong>
                    <span>Kelas: <strong>{getActiveScheduleForLab(active)!.className}</strong></span><br />
                    <span>Pengampu: <strong>{getActiveScheduleForLab(active)!.teacherName}</strong></span><br />
                    <small style={{ color: '#9a3412' }}>{getActiveScheduleForLab(active)!.timeRange}</small>
                  </div>
                )}
                {counts[active.id || ''] && (
                  <div className="mini-stats">
                    {Object.entries({
                      'Jenis Alat': counts[active.id!].items,
                      Tersedia: counts[active.id!].available,
                      Dipinjam: counts[active.id!].borrowed,
                      Perawatan: counts[active.id!].unavailable,
                    }).map(([k, v]) => (
                      <div key={k} style={{ background: '#ffffff', padding: '10px 12px', borderRadius: '10px', border: '1px solid #e4e4e7' }}>
                        <strong style={{ color: '#090d16' }}>{v}</strong>
                        <small>{k}</small>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                  {!isLabUnavailable(active) && (
                    <Link className="button primary" style={{ width: '100%' }} href={'/app/book-lab?lab=' + (active.id || '')}>
                      <DoorOpen size={16} /> Pinjam ruang lab ini
                    </Link>
                  )}
                  <Link className="button" style={{ width: '100%' }} href={'/catalog?lab=' + (active.id || '')}>
                    <Package size={16} /> Pinjam alat dari lab ini
                  </Link>
                </div>
                {edit && active.id && (
                  <>
                    <hr />
                    <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px', padding: '10px', marginBottom: '10px', fontSize: '12px', color: '#9a3412' }}>
                      <strong>Kegunaan Pengaturan Marker:</strong> Menentukan titik koordinat (X/Y) ruangan laboratorium di atas denah sekolah, mengubah nama label, atau menandai status perbaikan ruangan (tampil merah di semua akun).
                    </div>
                    <p>Klik posisi ruangan pada denah untuk mengatur koordinat.</p>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        const preset = EXACT_BLUEPRINT_POS[active.laboratory_code];
                        if (preset) {
                          setDraft({ x: preset.x, y: preset.y });
                          setResetNotice(
                            `Koordinat ${active.name} berhasil dikembalikan ke posisi awal (${preset.x}%, ${preset.y}%). Klik Simpan di bawah untuk menerapkan.`
                          );
                        } else {
                          setDraft(null);
                        }
                      }}
                    >
                      Kembalikan ke koordinat standar denah
                    </button>
                    {resetNotice && (
                      <div
                        style={{
                          marginTop: '8px',
                          marginBottom: '8px',
                          padding: '9px 11px',
                          borderRadius: '10px',
                          background: '#ecfdf5',
                          border: '1px solid #6ee7b7',
                          color: '#065f46',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        ✓ {resetNotice}
                      </div>
                    )}
                    <DataForm
                      key={active.id + JSON.stringify(draft)}
                      kind="marker"
                      id={active.id}
                      fields={[
                        {
                          name: 'map_x',
                          label: 'X (%)',
                          type: 'number',
                          value: draft?.x ?? EXACT_BLUEPRINT_POS[active.laboratory_code]?.x ?? active.map_x,
                          min: 0,
                          max: 100,
                          step: '0.01',
                          required: true,
                        },
                        {
                          name: 'map_y',
                          label: 'Y (%)',
                          type: 'number',
                          value: draft?.y ?? EXACT_BLUEPRINT_POS[active.laboratory_code]?.y ?? active.map_y,
                          min: 0,
                          max: 100,
                          step: '0.01',
                          required: true,
                        },
                        { name: 'map_label', label: 'Label', value: active.map_label || active.name, required: true },
                        {
                          name: 'map_visible',
                          label: 'Status Ruangan di Denah',
                          value: String(active.map_visible !== false),
                          options: [
                            { value: 'true', label: 'Tampilkan Normal (Aktif)' },
                            { value: 'false', label: 'Tandai Perbaikan / Tidak Tersedia (Merah)' },
                          ],
                        },
                        {
                          name: 'status_note',
                          label: 'Keterangan Status / Alasan Perbaikan',
                          type: 'textarea',
                          value: active.description || '',
                          required: false,
                        },
                      ]}
                    />
                  </>
                )}
              </div>
            )}
          </>
        )}

        {asideTab === 'tools' && (
          <div className="card" style={{ borderRadius: '16px', marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Navigation size={16} color="#ea580c" /> Tracking Alat ke Kelas
              </h3>
              <span className="badge amber">{activeLoans.length} aktif</span>
            </div>
            <p style={{ fontSize: '12px', color: '#52525b', marginBottom: '12px' }}>
              Daftar alat laboratorium yang sedang dipinjam dan belum dikembalikan.
            </p>
            {activeLoans.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 12px', color: '#71717a', fontSize: '13px' }}>
                <Package size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                Semua alat sudah dikembalikan ke laboratorium.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '640px', overflowY: 'auto' }}>
                {activeLoans.map((t) => {
                  const meta = LOAN_STATUS_META[t.status] || { label: t.status, color: '#ea580c', bg: '#ffedd5', isOut: true };
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedLoanId(selectedLoanId === t.id ? null : t.id)}
                      style={{
                        padding: '10px',
                        borderRadius: '12px',
                        border: selectedLoanId === t.id ? '2px solid #ea580c' : '1px solid #e4e4e7',
                        background: '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <img
                          src={t.itemImage}
                          alt={t.itemName}
                          style={{ width: 54, height: 42, objectFit: 'cover', borderRadius: '8px', border: '1px solid #e4e4e7', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ display: 'block', fontSize: '12.5px', color: '#090d16', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {t.itemName} ({t.quantity} unit)
                          </strong>
                          <small style={{ color: '#ea580c', fontWeight: 700, display: 'block' }}>
                            {t.fromLabName} → {t.targetRoom}
                          </small>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', paddingTop: '6px', borderTop: '1px dashed #e4e4e7', fontSize: '11px' }}>
                        <span style={{ color: '#52525b' }}>Oleh: <strong>{t.borrowerName}</strong></span>
                        <span style={{ background: meta.bg, color: meta.color, padding: '2px 8px', borderRadius: '999px', fontWeight: 700 }}>
                          {meta.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {asideTab === 'schedules' && (
          <div className="card" style={{ borderRadius: '16px', marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CalendarClock size={16} color="#ea580c" /> Jadwal Pemakaian Lab
              </h3>
              <Link className="text-link" href="/app/book-lab" style={{ fontSize: '12px' }}>
                + Pinjam Lab
              </Link>
            </div>
            <p style={{ fontSize: '12px', color: '#52525b', marginBottom: '12px' }}>
              Daftar kelas dan pengampu yang menggunakan ruang laboratorium.
            </p>
            {scheduleTracks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 12px', color: '#71717a', fontSize: '13px' }}>
                Semua ruang laboratorium saat ini kosong.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '640px', overflowY: 'auto' }}>
                {scheduleTracks.map((s) => {
                  const stateBadge =
                    s.liveState === 'ongoing'
                      ? { label: 'Sedang Dipakai', bg: '#ffedd5', color: '#c2410c' }
                      : s.liveState === 'upcoming'
                        ? { label: 'Disetujui / Terjadwal', bg: '#090d16', color: '#fb923c' }
                        : s.liveState === 'pending'
                          ? { label: 'Menunggu Persetujuan', bg: '#fef3c7', color: '#b45309' }
                          : { label: 'Selesai', bg: '#dcfce7', color: '#15803d' };
                  return (
                    <div key={s.id} style={{ padding: '11px', borderRadius: '12px', border: '1px solid #e4e4e7', background: '#ffffff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <strong style={{ fontSize: '13px', color: '#090d16' }}>{s.labName}</strong>
                        <span style={{ background: stateBadge.bg, color: stateBadge.color, padding: '2px 8px', borderRadius: '999px', fontSize: '10.5px', fontWeight: 700 }}>
                          {stateBadge.label}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#27272a', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <UserCheck size={13} color="#ea580c" />
                        <span>Kelas <strong>{s.className}</strong> · <strong>{s.teacherName}</strong></span>
                      </div>
                      <small style={{ display: 'block', color: '#71717a', marginTop: '3px' }}>
                        {s.subjectName} · {s.timeRange}
                      </small>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}