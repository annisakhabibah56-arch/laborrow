-- Real room names and visually calibrated centers; no invented stock/transactions.
insert into laboratories(laboratory_code,name,type,map_x,map_y,map_label) values
('KOM-1','LABKOM 1','Komputer',83.09,28.17,'LABKOM 1'),('KOM-2','LABKOM 2','Komputer',74.69,28.17,'LABKOM 2'),
('KOM-3','LABKOM 3','Komputer',57.75,28.17,'LABKOM 3'),('KOM-4','LABKOM 4','Komputer',49.28,28.17,'LABKOM 4'),
('SRV','Ruang Server','Server',66.26,28.17,'Ruang Server'),('BIO','Laboratorium Biologi','Biologi',16.46,74.38,'Biologi'),
('FIS','Laboratorium Fisika','Fisika',34.09,74.69,'Fisika'),('KIM','Laboratorium Kimia','Kimia',34.09,79.85,'Kimia') on conflict(laboratory_code) do nothing;
insert into school_maps(name,file_path,version_label,source_description) select 'Denah SMA Negeri 1 Lamongan','/images/school-map/school-map-original.png','2023–2024','Ekstraksi halaman 1 dari PDF sumber pengguna; gambar tidak direkonstruksi.' where not exists(select 1 from school_maps where is_active);
insert into categories(name) values('Komputer dan Laptop'),('Perangkat Jaringan'),('Alat Praktikum IPA'),('Alat Biologi'),('Alat Kimia'),('Alat Fisika'),('Peralatan Laboratorium'),('Perlengkapan Lainnya') on conflict(name) do nothing;
