export interface Lab {
  id: string;
  name: string;
  laboratory_code: string;
  type: string;
  building?: string;
  floor?: string;
  room_number?: string;
  capacity?: number;
  status: string;
  map_x: number;
  map_y: number;
  map_width: number;
  map_height: number;
  map_label?: string | null;
  map_visible?: boolean;
  description?: string;
  responsible_user_id?: string | null;
}

export interface MapNode {
  id: string;
  x: number;
  y: number;
  label: string;
  isCorridor?: boolean;
}

export interface MapEdge {
  from: string;
  to: string;
  weight?: number;
}

export interface RoomShape {
  id: string;
  name: string;
  code: string;
  x: number;
  y: number;
  w: number;
  h: number;
  nodeId: string;
  fill: string;
  stroke: string;
}

export interface PathResult {
  path: MapNode[];
  totalDistance: number;
  hopCount: number;
  algorithm: 'dijkstra' | 'bfs';
}

export const MAP_NODES: Record<string, MapNode> = {
  // Gerbang & Fasilitas Utama
  gate: { id: 'gate', x: 162, y: 279, label: 'Gerbang Utama Sekolah' },
  masjid: { id: 'masjid', x: 185, y: 192, label: 'Masjid Baiturrahman' },
  aula: { id: 'aula', x: 212, y: 443, label: 'Aula Ki Hajar Dewantara' },
  server: { id: 'server', x: 528, y: 245, label: 'Ruang Server' },
  perpus: { id: 'perpus', x: 350, y: 549, label: 'Perpustakaan' },
  kantin: { id: 'kantin', x: 322, y: 1048, label: 'Kantin / Foodcourt' },

  // Koridor Utara (y = 222)
  corridor_north_w: { id: 'corridor_north_w', x: 222, y: 222, label: 'Koridor Utara (Depan Masjid)', isCorridor: true },
  corridor_north_mid: { id: 'corridor_north_mid', x: 350, y: 222, label: 'Simpang Koridor Utara-Tengah', isCorridor: true },
  corridor_north_kom4: { id: 'corridor_north_kom4', x: 392, y: 222, label: 'Koridor Utara (Depan Labkom 4)', isCorridor: true },
  corridor_north_kom3: { id: 'corridor_north_kom3', x: 460, y: 222, label: 'Koridor Utara (Depan Labkom 3)', isCorridor: true },
  corridor_north_srv: { id: 'corridor_north_srv', x: 528, y: 222, label: 'Koridor Utara (Depan Server)', isCorridor: true },
  corridor_north_kom2: { id: 'corridor_north_kom2', x: 596, y: 222, label: 'Koridor Utara (Depan Labkom 2)', isCorridor: true },
  corridor_north_e: { id: 'corridor_north_e', x: 664, y: 222, label: 'Koridor Timur Utara (Depan Labkom 1)', isCorridor: true },
  corridor_east_top: { id: 'corridor_east_top', x: 626, y: 222, label: 'Simpang Koridor Timur-Utara', isCorridor: true },

  // Koridor Tengah Vertikal (x = 350)
  corridor_mid_upper: { id: 'corridor_mid_upper', x: 350, y: 395, label: 'Simpang Koridor Tengah Atas', isCorridor: true },
  corridor_mid_x9: { id: 'corridor_mid_x9', x: 350, y: 380, label: 'Koridor Tengah (Depan X-9)', isCorridor: true },
  corridor_mid_x8: { id: 'corridor_mid_x8', x: 350, y: 450, label: 'Koridor Tengah (Depan X-8)', isCorridor: true },
  corridor_mid_x7: { id: 'corridor_mid_x7', x: 350, y: 518, label: 'Koridor Tengah (Depan X-7)', isCorridor: true },
  corridor_mid_perpus: { id: 'corridor_mid_perpus', x: 350, y: 549, label: 'Koridor Perpustakaan', isCorridor: true },
  corridor_mid_x6: { id: 'corridor_mid_x6', x: 350, y: 587, label: 'Koridor Tengah (Depan X-6)', isCorridor: true },
  corridor_mid_x5: { id: 'corridor_mid_x5', x: 350, y: 656, label: 'Koridor Tengah (Depan X-5)', isCorridor: true },
  corridor_mid_xi: { id: 'corridor_mid_xi', x: 350, y: 758, label: 'Simpang Koridor Kelas XI Atas', isCorridor: true },

  // Koridor Sayap Kiri (x = 222)
  corridor_west_gate: { id: 'corridor_west_gate', x: 222, y: 279, label: 'Koridor Gerbang Utama', isCorridor: true },
  corridor_west_aula: { id: 'corridor_west_aula', x: 222, y: 443, label: 'Koridor Depan Aula', isCorridor: true },

  // Lorong Kelas XII MIPA 1-4 & X-10..X-12 (y = 395)
  corridor_mipa1: { id: 'corridor_mipa1', x: 392, y: 395, label: 'Lorong Depan XII MIPA 1', isCorridor: true },
  corridor_x10: { id: 'corridor_x10', x: 398, y: 395, label: 'Lorong Depan X-10', isCorridor: true },
  corridor_mipa2: { id: 'corridor_mipa2', x: 460, y: 395, label: 'Lorong Depan XII MIPA 2', isCorridor: true },
  corridor_x11: { id: 'corridor_x11', x: 486, y: 395, label: 'Lorong Depan X-11', isCorridor: true },
  corridor_x12: { id: 'corridor_x12', x: 574, y: 395, label: 'Lorong Depan X-12', isCorridor: true },
  corridor_mipa3: { id: 'corridor_mipa3', x: 596, y: 395, label: 'Lorong Depan XII MIPA 3', isCorridor: true },
  corridor_mipa4: { id: 'corridor_mipa4', x: 664, y: 395, label: 'Lorong Depan XII MIPA 4', isCorridor: true },

  // Lorong Kelas XI-1..XI-3 & XII MIPA 9 (y = 758)
  corridor_xi1: { id: 'corridor_xi1', x: 398, y: 758, label: 'Lorong Depan XI - 1', isCorridor: true },
  corridor_xi2: { id: 'corridor_xi2', x: 486, y: 758, label: 'Lorong Depan XI - 2', isCorridor: true },
  corridor_xi3: { id: 'corridor_xi3', x: 574, y: 758, label: 'Lorong Depan XI - 3 & XII MIPA 9', isCorridor: true },

  // Koridor Timur Vertikal (x = 626)
  corridor_east_upper: { id: 'corridor_east_upper', x: 626, y: 395, label: 'Simpang Koridor Timur Atas', isCorridor: true },
  corridor_east_mipa5: { id: 'corridor_east_mipa5', x: 626, y: 429, label: 'Koridor Timur (XII MIPA 5)', isCorridor: true },
  corridor_east_mipa6: { id: 'corridor_east_mipa6', x: 626, y: 495, label: 'Koridor Timur (XII MIPA 6)', isCorridor: true },
  corridor_east_mipa7: { id: 'corridor_east_mipa7', x: 626, y: 561, label: 'Koridor Timur (XII MIPA 7)', isCorridor: true },
  corridor_east_mipa8: { id: 'corridor_east_mipa8', x: 626, y: 627, label: 'Koridor Timur (XII MIPA 8)', isCorridor: true },
  corridor_east_x1_4: { id: 'corridor_east_x1_4', x: 626, y: 665, label: 'Akses Blok Kelas X-1 s/d X-4', isCorridor: true },
  corridor_east_xi7_9: { id: 'corridor_east_xi7_9', x: 626, y: 746, label: 'Akses Blok Kelas XI-7 s/d XI-9', isCorridor: true },
  corridor_east_xi_mid: { id: 'corridor_east_xi_mid', x: 626, y: 758, label: 'Simpang Koridor Timur-Tengah', isCorridor: true },
  corridor_east_ips1: { id: 'corridor_east_ips1', x: 626, y: 791, label: 'Koridor Timur (XII IPS 1)', isCorridor: true },
  corridor_east_ips2: { id: 'corridor_east_ips2', x: 626, y: 857, label: 'Koridor Timur (XII IPS 2)', isCorridor: true },
  corridor_east_ips3: { id: 'corridor_east_ips3', x: 626, y: 923, label: 'Koridor Timur (XII IPS 3)', isCorridor: true },
  corridor_east_south: { id: 'corridor_east_south', x: 626, y: 1018, label: 'Simpang Koridor Timur-Selatan', isCorridor: true },

  // Koridor Selatan Atas (y = 860) & Selatan Bawah (y = 1018)
  corridor_bio_top: { id: 'corridor_bio_top', x: 124, y: 860, label: 'Koridor Atas Lab Biologi', isCorridor: true },
  corridor_south_fis: { id: 'corridor_south_fis', x: 272, y: 860, label: 'Koridor Atas Lab Fisika', isCorridor: true },
  corridor_chem_east: { id: 'corridor_chem_east', x: 344, y: 860, label: 'Simpang Lorong Lab Fisika & Kimia', isCorridor: true },
  corridor_south_w: { id: 'corridor_south_w', x: 350, y: 860, label: 'Simpang Koridor Selatan-Tengah', isCorridor: true },
  corridor_south_xi4: { id: 'corridor_south_xi4', x: 404, y: 860, label: 'Koridor Selatan (Depan XI - 4)', isCorridor: true },
  corridor_south_xi5: { id: 'corridor_south_xi5', x: 492, y: 860, label: 'Koridor Selatan (Depan XI - 5)', isCorridor: true },
  corridor_south_xi6: { id: 'corridor_south_xi6', x: 580, y: 860, label: 'Koridor Selatan (Depan XI - 6)', isCorridor: true },
  corridor_south_e_join: { id: 'corridor_south_e_join', x: 626, y: 860, label: 'Simpang Selatan-Timur', isCorridor: true },

  corridor_chem_south: { id: 'corridor_chem_south', x: 344, y: 1018, label: 'Koridor Bawah (Depan Lab Kimia)', isCorridor: true },
  corridor_bottom_xi12: { id: 'corridor_bottom_xi12', x: 398, y: 1018, label: 'Koridor Bawah (Depan XI - 12)', isCorridor: true },
  corridor_bottom_xi11: { id: 'corridor_bottom_xi11', x: 486, y: 1018, label: 'Koridor Bawah (Depan XI - 11)', isCorridor: true },
  corridor_bottom_xi10: { id: 'corridor_bottom_xi10', x: 574, y: 1018, label: 'Koridor Bawah (Depan XI - 10)', isCorridor: true },

  // 7 Laboratorium
  lab_kom4: { id: 'lab_kom4', x: 392, y: 245, label: 'LABKOM 4' },
  lab_kom3: { id: 'lab_kom3', x: 460, y: 245, label: 'LABKOM 3' },
  lab_kom2: { id: 'lab_kom2', x: 596, y: 245, label: 'LABKOM 2' },
  lab_kom1: { id: 'lab_kom1', x: 664, y: 245, label: 'LABKOM 1' },
  lab_bio: { id: 'lab_bio', x: 124, y: 883, label: 'Laboratorium Biologi' },
  lab_fis: { id: 'lab_fis', x: 272, y: 883, label: 'Laboratorium Fisika' },
  lab_kim: { id: 'lab_kim', x: 313, y: 999, label: 'Laboratorium Kimia' },

  // Semua Ruang Kelas (Koordinat pintu aktual)
  XIIMIPA1: { id: 'XIIMIPA1', x: 392, y: 375, label: 'XII MIPA 1' },
  XIIMIPA2: { id: 'XIIMIPA2', x: 460, y: 375, label: 'XII MIPA 2' },
  XIIMIPA3: { id: 'XIIMIPA3', x: 596, y: 375, label: 'XII MIPA 3' },
  XIIMIPA4: { id: 'XIIMIPA4', x: 664, y: 375, label: 'XII MIPA 4' },
  XIIMIPA5: { id: 'XIIMIPA5', x: 632, y: 429, label: 'XII MIPA 5' },
  XIIMIPA6: { id: 'XIIMIPA6', x: 632, y: 495, label: 'XII MIPA 6' },
  XIIMIPA7: { id: 'XIIMIPA7', x: 632, y: 561, label: 'XII MIPA 7' },
  XIIMIPA8: { id: 'XIIMIPA8', x: 632, y: 627, label: 'XII MIPA 8' },
  XIIMIPA9: { id: 'XIIMIPA9', x: 574, y: 746, label: 'XII MIPA 9' },
  XIIIPS1: { id: 'XIIIPS1', x: 632, y: 791, label: 'XII IPS 1' },
  XIIIPS2: { id: 'XIIIPS2', x: 632, y: 857, label: 'XII IPS 2' },
  XIIIPS3: { id: 'XIIIPS3', x: 632, y: 923, label: 'XII IPS 3' },

  X1: { id: 'X1', x: 700, y: 619, label: 'X - 1' },
  X2: { id: 'X2', x: 700, y: 553, label: 'X - 2' },
  X3: { id: 'X3', x: 700, y: 487, label: 'X - 3' },
  X4: { id: 'X4', x: 700, y: 421, label: 'X - 4' },
  X5: { id: 'X5', x: 348, y: 656, label: 'X - 5' },
  X6: { id: 'X6', x: 348, y: 587, label: 'X - 6' },
  X7: { id: 'X7', x: 348, y: 518, label: 'X - 7' },
  X8: { id: 'X8', x: 348, y: 450, label: 'X - 8' },
  X9: { id: 'X9', x: 348, y: 380, label: 'X - 9' },
  X10: { id: 'X10', x: 398, y: 416, label: 'X - 10' },
  X11: { id: 'X11', x: 486, y: 416, label: 'X - 11' },
  X12: { id: 'X12', x: 574, y: 416, label: 'X - 12' },

  XI1: { id: 'XI1', x: 398, y: 770, label: 'XI - 1' },
  XI2: { id: 'XI2', x: 486, y: 770, label: 'XI - 2' },
  XI3: { id: 'XI3', x: 574, y: 770, label: 'XI - 3' },
  XI4: { id: 'XI4', x: 404, y: 876, label: 'XI - 4' },
  XI5: { id: 'XI5', x: 492, y: 876, label: 'XI - 5' },
  XI6: { id: 'XI6', x: 580, y: 876, label: 'XI - 6' },
  XI7: { id: 'XI7', x: 700, y: 783, label: 'XI - 7' },
  XI8: { id: 'XI8', x: 700, y: 849, label: 'XI - 8' },
  XI9: { id: 'XI9', x: 700, y: 915, label: 'XI - 9' },
  XI10: { id: 'XI10', x: 574, y: 1002, label: 'XI - 10' },
  XI11: { id: 'XI11', x: 486, y: 1002, label: 'XI - 11' },
  XI12: { id: 'XI12', x: 398, y: 1002, label: 'XI - 12' },
};

export const MAP_EDGES: MapEdge[] = [
  // Gerbang & Sayap Kiri
  { from: 'gate', to: 'corridor_west_gate' },
  { from: 'corridor_west_gate', to: 'corridor_north_w' },
  { from: 'corridor_west_gate', to: 'corridor_west_aula' },
  { from: 'corridor_west_aula', to: 'aula' },
  { from: 'masjid', to: 'corridor_north_w' },

  // Koridor Utara Horizontal (y = 222)
  { from: 'corridor_north_w', to: 'corridor_north_mid' },
  { from: 'corridor_north_mid', to: 'corridor_north_kom4' },
  { from: 'corridor_north_kom4', to: 'corridor_north_kom3' },
  { from: 'corridor_north_kom3', to: 'corridor_north_srv' },
  { from: 'corridor_north_srv', to: 'corridor_north_kom2' },
  { from: 'corridor_north_kom2', to: 'corridor_east_top' },
  { from: 'corridor_east_top', to: 'corridor_north_e' },

  // Koneksi Labkom & Server
  { from: 'corridor_north_kom4', to: 'lab_kom4' },
  { from: 'corridor_north_kom3', to: 'lab_kom3' },
  { from: 'corridor_north_srv', to: 'server' },
  { from: 'corridor_north_kom2', to: 'lab_kom2' },
  { from: 'corridor_north_e', to: 'lab_kom1' },

  // Koridor Tengah Vertikal (x = 350)
  { from: 'corridor_north_mid', to: 'corridor_mid_x9' },
  { from: 'corridor_mid_x9', to: 'corridor_mid_upper' },
  { from: 'corridor_mid_upper', to: 'corridor_mid_x8' },
  { from: 'corridor_mid_x8', to: 'corridor_mid_x7' },
  { from: 'corridor_mid_x7', to: 'corridor_mid_perpus' },
  { from: 'corridor_mid_perpus', to: 'corridor_mid_x6' },
  { from: 'corridor_mid_x6', to: 'corridor_mid_x5' },
  { from: 'corridor_mid_x5', to: 'corridor_mid_xi' },
  { from: 'corridor_mid_xi', to: 'corridor_south_w' },

  // Koneksi Blok X-5..X-9 & Perpustakaan
  { from: 'corridor_mid_x9', to: 'X9' },
  { from: 'corridor_mid_x8', to: 'X8' },
  { from: 'corridor_mid_x7', to: 'X7' },
  { from: 'corridor_mid_perpus', to: 'perpus' },
  { from: 'corridor_mid_x6', to: 'X6' },
  { from: 'corridor_mid_x5', to: 'X5' },

  // Lorong Horizontal y = 395 (XII MIPA 1-4 & X-10..X-12)
  { from: 'corridor_mid_upper', to: 'corridor_mipa1' },
  { from: 'corridor_mipa1', to: 'corridor_x10' },
  { from: 'corridor_x10', to: 'corridor_mipa2' },
  { from: 'corridor_mipa2', to: 'corridor_x11' },
  { from: 'corridor_x11', to: 'corridor_x12' },
  { from: 'corridor_x12', to: 'corridor_mipa3' },
  { from: 'corridor_mipa3', to: 'corridor_east_upper' },
  { from: 'corridor_east_upper', to: 'corridor_mipa4' },

  { from: 'corridor_mipa1', to: 'XIIMIPA1' },
  { from: 'corridor_mipa2', to: 'XIIMIPA2' },
  { from: 'corridor_mipa3', to: 'XIIMIPA3' },
  { from: 'corridor_mipa4', to: 'XIIMIPA4' },
  { from: 'corridor_x10', to: 'X10' },
  { from: 'corridor_x11', to: 'X11' },
  { from: 'corridor_x12', to: 'X12' },

  // Lorong Horizontal y = 758 (XI-1..XI-3 & XII MIPA 9)
  { from: 'corridor_mid_xi', to: 'corridor_xi1' },
  { from: 'corridor_xi1', to: 'corridor_xi2' },
  { from: 'corridor_xi2', to: 'corridor_xi3' },
  { from: 'corridor_xi3', to: 'corridor_east_xi_mid' },

  { from: 'corridor_xi1', to: 'XI1' },
  { from: 'corridor_xi2', to: 'XI2' },
  { from: 'corridor_xi3', to: 'XI3' },
  { from: 'corridor_xi3', to: 'XIIMIPA9' },

  // Koridor Timur Vertikal (x = 626)
  { from: 'corridor_east_top', to: 'corridor_east_upper' },
  { from: 'corridor_east_upper', to: 'corridor_east_mipa5' },
  { from: 'corridor_east_mipa5', to: 'corridor_east_mipa6' },
  { from: 'corridor_east_mipa6', to: 'corridor_east_mipa7' },
  { from: 'corridor_east_mipa7', to: 'corridor_east_mipa8' },
  { from: 'corridor_east_mipa8', to: 'corridor_east_x1_4' },
  { from: 'corridor_east_x1_4', to: 'corridor_east_xi7_9' },
  { from: 'corridor_east_xi7_9', to: 'corridor_east_xi_mid' },
  { from: 'corridor_east_xi_mid', to: 'corridor_east_ips1' },
  { from: 'corridor_east_ips1', to: 'corridor_east_ips2' },
  { from: 'corridor_east_ips2', to: 'corridor_south_e_join' },
  { from: 'corridor_south_e_join', to: 'corridor_east_ips3' },
  { from: 'corridor_east_ips3', to: 'corridor_east_south' },

  // Koneksi Kelas Sayap Kanan
  { from: 'corridor_east_mipa5', to: 'XIIMIPA5' },
  { from: 'corridor_east_mipa6', to: 'XIIMIPA6' },
  { from: 'corridor_east_mipa7', to: 'XIIMIPA7' },
  { from: 'corridor_east_mipa8', to: 'XIIMIPA8' },
  { from: 'corridor_east_ips1', to: 'XIIIPS1' },
  { from: 'corridor_east_ips2', to: 'XIIIPS2' },
  { from: 'corridor_east_ips3', to: 'XIIIPS3' },

  { from: 'corridor_east_x1_4', to: 'X1' },
  { from: 'corridor_east_x1_4', to: 'X2' },
  { from: 'corridor_east_x1_4', to: 'X3' },
  { from: 'corridor_east_x1_4', to: 'X4' },

  { from: 'corridor_east_xi7_9', to: 'XI7' },
  { from: 'corridor_east_xi7_9', to: 'XI8' },
  { from: 'corridor_east_xi7_9', to: 'XI9' },

  // Koridor Selatan Atas (y = 860) & Lab Sains
  { from: 'corridor_south_w', to: 'corridor_chem_east' },
  { from: 'corridor_chem_east', to: 'corridor_south_fis' },
  { from: 'corridor_south_fis', to: 'corridor_bio_top' },
  { from: 'corridor_south_fis', to: 'lab_fis' },
  { from: 'corridor_bio_top', to: 'lab_bio' },

  { from: 'corridor_south_w', to: 'corridor_south_xi4' },
  { from: 'corridor_south_xi4', to: 'corridor_south_xi5' },
  { from: 'corridor_south_xi5', to: 'corridor_south_xi6' },
  { from: 'corridor_south_xi6', to: 'corridor_south_e_join' },

  { from: 'corridor_south_xi4', to: 'XI4' },
  { from: 'corridor_south_xi5', to: 'XI5' },
  { from: 'corridor_south_xi6', to: 'XI6' },

  // Koridor Selatan Bawah (y = 1018) & Lab Kimia
  { from: 'corridor_chem_east', to: 'corridor_chem_south' },
  { from: 'corridor_chem_south', to: 'lab_kim' },
  { from: 'corridor_chem_south', to: 'kantin' },
  { from: 'corridor_chem_south', to: 'corridor_bottom_xi12' },
  { from: 'corridor_bottom_xi12', to: 'corridor_bottom_xi11' },
  { from: 'corridor_bottom_xi11', to: 'corridor_bottom_xi10' },
  { from: 'corridor_bottom_xi10', to: 'corridor_east_south' },

  { from: 'corridor_bottom_xi12', to: 'XI12' },
  { from: 'corridor_bottom_xi11', to: 'XI11' },
  { from: 'corridor_bottom_xi10', to: 'XI10' },
];

export const ROOM_SHAPES: RoomShape[] = [
  { id: 'masjid', name: 'MASJID BAITURRAHMAN', code: 'MSJ', x: 253, y: 274, w: 94, h: 74, nodeId: 'masjid', fill: '#e8f5e9', stroke: '#43a047' },
  { id: 'aula', name: 'AULA KI HAJAR DEWANTARA', code: 'AUL', x: 306, y: 492, w: 38, h: 120, nodeId: 'aula', fill: '#fff8e1', stroke: '#ffb300' },
  { id: 'perpus', name: 'PERPUSTAKAAN', code: 'PRP', x: 418, y: 632, w: 132, h: 52, nodeId: 'perpus', fill: '#e3f2fd', stroke: '#1e88e5' },
  { id: 'labkom4', name: 'LABKOM 4', code: 'KOM4', x: 418, y: 392, w: 32, h: 36, nodeId: 'lab_kom4', fill: '#e0f2fe', stroke: '#0284c7' },
  { id: 'labkom3', name: 'LABKOM 3', code: 'KOM3', x: 451, y: 392, w: 32, h: 36, nodeId: 'lab_kom3', fill: '#e0f2fe', stroke: '#0284c7' },
  { id: 'labkom2', name: 'LABKOM 2', code: 'KOM2', x: 517, y: 392, w: 32, h: 36, nodeId: 'lab_kom2', fill: '#e0f2fe', stroke: '#0284c7' },
  { id: 'labkom1', name: 'LABKOM 1', code: 'KOM1', x: 598, y: 392, w: 32, h: 36, nodeId: 'lab_kom1', fill: '#e0f2fe', stroke: '#0284c7' },
  { id: 'labbio', name: 'LAB. BIOLOGI', code: 'BIO', x: 175, y: 883, w: 92, h: 35, nodeId: 'lab_bio', fill: '#dcfce7', stroke: '#16a34a' },
  { id: 'labfis', name: 'LAB. FISIKA', code: 'FIS', x: 357, y: 883, w: 40, h: 35, nodeId: 'lab_fis', fill: '#fef3c7', stroke: '#d97706' },
  { id: 'labkim', name: 'LAB. KIMIA', code: 'KIM', x: 357, y: 929, w: 40, h: 35, nodeId: 'lab_kim', fill: '#fce7f3', stroke: '#db2777' },
];

export const originalLabs: Lab[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    name: 'LABKOM 1',
    laboratory_code: 'KOM1',
    type: 'Komputer',
    building: 'Sayap Timur Utara',
    floor: '1',
    room_number: 'K-01',
    capacity: 40,
    status: 'active',
    map_x: 598,
    map_y: 392,
    map_width: 32,
    map_height: 36,
    map_label: 'LABKOM 1',
    map_visible: true,
    description: 'Laboratorium Komputer 1 untuk praktikum TIK, pemrograman, dan jaringan.',
  },
  {
    id: '00000000-0000-0000-0000-000000000102',
    name: 'LABKOM 2',
    laboratory_code: 'KOM2',
    type: 'Komputer',
    building: 'Sayap Utara',
    floor: '1',
    room_number: 'K-02',
    capacity: 40,
    status: 'active',
    map_x: 517,
    map_y: 392,
    map_width: 32,
    map_height: 36,
    map_label: 'LABKOM 2',
    map_visible: true,
    description: 'Laboratorium Komputer 2 sebelah Ruang Teknisi.',
  },
  {
    id: '00000000-0000-0000-0000-000000000103',
    name: 'LABKOM 3',
    laboratory_code: 'KOM3',
    type: 'Komputer',
    building: 'Sayap Utara',
    floor: '1',
    room_number: 'K-03',
    capacity: 40,
    status: 'active',
    map_x: 451,
    map_y: 392,
    map_width: 32,
    map_height: 36,
    map_label: 'LABKOM 3',
    map_visible: true,
    description: 'Laboratorium Komputer 3 untuk praktikum multimedia dan perangkat lunak.',
  },
  {
    id: '00000000-0000-0000-0000-000000000104',
    name: 'LABKOM 4',
    laboratory_code: 'KOM4',
    type: 'Komputer',
    building: 'Sayap Utara',
    floor: '1',
    room_number: 'K-04',
    capacity: 40,
    status: 'active',
    map_x: 418,
    map_y: 392,
    map_width: 32,
    map_height: 36,
    map_label: 'LABKOM 4',
    map_visible: true,
    description: 'Laboratorium Komputer 4 dekat koridor utama utara.',
  },
  {
    id: '00000000-0000-0000-0000-000000000105',
    name: 'Laboratorium Biologi',
    laboratory_code: 'BIO',
    type: 'Sains / Biologi',
    building: 'Sayap Selatan Barat',
    floor: '1',
    room_number: 'B-01',
    capacity: 40,
    status: 'active',
    map_x: 175,
    map_y: 883,
    map_width: 92,
    map_height: 35,
    map_label: 'Laboratorium Biologi',
    map_visible: true,
    description: 'Laboratorium Biologi di sebelah selatan Poliklinik dan utara Hutan Sekolah.',
  },
  {
    id: '00000000-0000-0000-0000-000000000106',
    name: 'Laboratorium Fisika',
    laboratory_code: 'FIS',
    type: 'Sains / Fisika',
    building: 'Sayap Selatan Tengah',
    floor: '1',
    room_number: 'F-01',
    capacity: 40,
    status: 'active',
    map_x: 357,
    map_y: 883,
    map_width: 40,
    map_height: 35,
    map_label: 'Laboratorium Fisika',
    map_visible: true,
    description: 'Laboratorium Fisika untuk praktikum mekanika, optik, dan kelistrikan.',
  },
  {
    id: '00000000-0000-0000-0000-000000000107',
    name: 'Laboratorium Kimia',
    laboratory_code: 'KIM',
    type: 'Sains / Kimia',
    building: 'Sayap Selatan Tengah',
    floor: '1',
    room_number: 'C-01',
    capacity: 40,
    status: 'active',
    map_x: 357,
    map_y: 929,
    map_width: 40,
    map_height: 35,
    map_label: 'Laboratorium Kimia',
    map_visible: true,
    description: 'Laboratorium Kimia tepat di sebelah selatan Lab Fisika.',
  },
];

function computeManhattanDistance(a: MapNode, b: MapNode): number {
  return Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
}

function computePathPolylineLength(path: MapNode[]): number {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    total += computeManhattanDistance(path[i], path[i + 1]);
  }
  return total;
}

function buildUndirectedAdjacency(): Record<string, Array<{ to: string; weight: number }>> {
  const adj: Record<string, Array<{ to: string; weight: number }>> = {};
  for (const key of Object.keys(MAP_NODES)) {
    adj[key] = [];
  }
  for (const edge of MAP_EDGES) {
    const a = MAP_NODES[edge.from];
    const b = MAP_NODES[edge.to];
    if (!a || !b) continue;
    const dist = edge.weight ?? computeManhattanDistance(a, b);
    adj[edge.from].push({ to: edge.to, weight: dist });
    adj[edge.to].push({ to: edge.from, weight: dist });
  }
  return adj;
}

export function resolveLabNodeId(code?: string | null, name?: string | null): string {
  const c = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = (name || '').toLowerCase();
  if (c.includes('KOM1') || n.includes('labkom 1')) return 'lab_kom1';
  if (c.includes('KOM2') || n.includes('labkom 2')) return 'lab_kom2';
  if (c.includes('KOM3') || n.includes('labkom 3')) return 'lab_kom3';
  if (c.includes('KOM4') || n.includes('labkom 4')) return 'lab_kom4';
  if (c.includes('BIO') || n.includes('biologi')) return 'lab_bio';
  if (c.includes('FIS') || n.includes('fisika')) return 'lab_fis';
  if (c.includes('KIM') || n.includes('kimia')) return 'lab_kim';
  return 'gate';
}

export function resolveTargetNodeId(roomOrPurpose?: string | null): string {
  const s = (roomOrPurpose || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (MAP_NODES[s]) return s;
  if (s.includes('GERBANG') || s.includes('GATE')) return 'gate';
  if (s.includes('MASJID')) return 'masjid';
  if (s.includes('AULA')) return 'aula';
  if (s.includes('SERVER')) return 'server';
  if (s.includes('PERPUS')) return 'perpus';
  if (s.includes('KANTIN') || s.includes('FOODCOURT')) return 'kantin';
  if (s.includes('KOM1')) return 'lab_kom1';
  if (s.includes('KOM2')) return 'lab_kom2';
  if (s.includes('KOM3')) return 'lab_kom3';
  if (s.includes('KOM4')) return 'lab_kom4';
  if (s.includes('BIO')) return 'lab_bio';
  if (s.includes('FIS')) return 'lab_fis';
  if (s.includes('KIM')) return 'lab_kim';

  const keys = Object.keys(MAP_NODES)
    .filter((k) => k.startsWith('XII') || k.startsWith('XI') || k.startsWith('X'))
    .sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (s.includes(k)) return k;
  }
  return 'gate';
}

// ============================================================================
// ALGORITMA DIJKSTRA (RUTE TERPENDEK BERBOBOT JARAK) & BFS (RUTE LANGKAH MINIMUM)
// ============================================================================
export function dijkstraShortestPath(startId: string, endId: string): PathResult {
  if (!MAP_NODES[startId] || !MAP_NODES[endId]) {
    return { path: [], totalDistance: Infinity, hopCount: 0, algorithm: 'dijkstra' };
  }
  if (startId === endId) {
    return { path: [MAP_NODES[startId]], totalDistance: 0, hopCount: 0, algorithm: 'dijkstra' };
  }

  const adj = buildUndirectedAdjacency();
  const distMap: Record<string, number> = {};
  const prevMap: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(MAP_NODES));

  for (const key of unvisited) {
    distMap[key] = Infinity;
    prevMap[key] = null;
  }
  distMap[startId] = 0;

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let smallest = Infinity;
    for (const nodeId of unvisited) {
      if (distMap[nodeId] < smallest) {
        smallest = distMap[nodeId];
        curr = nodeId;
      }
    }
    if (!curr || curr === endId || smallest === Infinity) break;
    unvisited.delete(curr);

    for (const neighbor of adj[curr] || []) {
      if (!unvisited.has(neighbor.to)) continue;
      const alt = distMap[curr] + neighbor.weight;
      if (alt < distMap[neighbor.to]) {
        distMap[neighbor.to] = alt;
        prevMap[neighbor.to] = curr;
      }
    }
  }

  const path: MapNode[] = [];
  let trace: string | null = endId;
  while (trace) {
    if (MAP_NODES[trace]) path.unshift(MAP_NODES[trace]);
    trace = prevMap[trace];
  }

  return {
    path: path.length > 0 ? path : [MAP_NODES[startId], MAP_NODES[endId]],
    totalDistance: computePathPolylineLength(path),
    hopCount: Math.max(0, path.length - 1),
    algorithm: 'dijkstra',
  };
}

export function bfsShortestPath(startId: string, endId: string): PathResult {
  if (!MAP_NODES[startId] || !MAP_NODES[endId]) {
    return { path: [], totalDistance: Infinity, hopCount: 0, algorithm: 'bfs' };
  }
  if (startId === endId) {
    return { path: [MAP_NODES[startId]], totalDistance: 0, hopCount: 0, algorithm: 'bfs' };
  }

  const adj = buildUndirectedAdjacency();
  const queue: string[] = [startId];
  const visited = new Set<string>([startId]);
  const prevMap: Record<string, string | null> = { [startId]: null };

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === endId) break;
    for (const edge of adj[curr] || []) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        prevMap[edge.to] = curr;
        queue.push(edge.to);
      }
    }
  }

  if (!visited.has(endId)) {
    return { path: [], totalDistance: Infinity, hopCount: 0, algorithm: 'bfs' };
  }

  const path: MapNode[] = [];
  let trace: string | null = endId;
  while (trace) {
    if (MAP_NODES[trace]) path.unshift(MAP_NODES[trace]);
    trace = prevMap[trace];
  }

  return {
    path,
    totalDistance: computePathPolylineLength(path),
    hopCount: Math.max(0, path.length - 1),
    algorithm: 'bfs',
  };
}

export function findShortestPath(startId: string, endId: string): MapNode[] {
  return dijkstraShortestPath(startId, endId).path;
}

/**
 * Cari laboratorium yang sedang KOSONG (aktif, tidak dipakai/dibooking, dan tidak rusak)
 * menggunakan Dijkstra (berbobot jarak) atau BFS (jumlah langkah simpul)
 */
export function findNearestAvailableLab(
  startNodeId: string,
  labs: Lab[],
  occupiedLabCodes: Set<string>,
  algorithm: 'dijkstra' | 'bfs' = 'dijkstra'
): { lab: Lab; path: MapNode[]; distance: number; hopCount: number } | null {
  let best: { lab: Lab; path: MapNode[]; distance: number; hopCount: number } | null = null;

  for (const lab of labs) {
    if (lab.laboratory_code === 'SRV') continue;
    if (lab.map_visible === false || lab.status === 'inactive') continue;
    if (occupiedLabCodes.has(lab.laboratory_code.toUpperCase())) continue;

    const targetNode = resolveLabNodeId(lab.laboratory_code, lab.name);
    const result =
      algorithm === 'bfs' ? bfsShortestPath(startNodeId, targetNode) : dijkstraShortestPath(startNodeId, targetNode);

    if (result.path.length === 0 || !Number.isFinite(result.totalDistance)) continue;

    if (!best) {
      best = {
        lab,
        path: result.path,
        distance: result.totalDistance,
        hopCount: result.hopCount,
      };
      continue;
    }

    if (algorithm === 'bfs') {
      if (
        result.hopCount < best.hopCount ||
        (result.hopCount === best.hopCount && result.totalDistance < best.distance)
      ) {
        best = {
          lab,
          path: result.path,
          distance: result.totalDistance,
          hopCount: result.hopCount,
        };
      }
    } else if (result.totalDistance < best.distance) {
      best = {
        lab,
        path: result.path,
        distance: result.totalDistance,
        hopCount: result.hopCount,
      };
    }
  }

  return best;
}