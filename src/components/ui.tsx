'use client';
import { useDraftHistory } from './draft-history';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  LoaderCircle,
  ImagePlus,
  Printer,
  Download,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  FlaskConical,
  Eye,
  EyeOff,
  Package,
  Camera,
  X,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { mutate, authAction, uploadImage } from '@/app/actions';

const badgeLabels: Record<string, string> = {
  Pending: 'Menunggu ACC',
  Approved: 'Disetujui',
  'Ready for Pickup': 'Siap Diambil',
  Borrowed: 'Sedang Dipinjam',
  'Return Requested': 'Menunggu Verifikasi Kembali',
  Returned: 'Dikembalikan',
  Completed: 'Selesai',
  Rejected: 'Ditolak',
  Overdue: 'Terlambat',
  cancelled: 'Dibatalkan',
  scheduled: 'Terjadwal',
  completed: 'Selesai',
  active: 'Aktif',
  inactive: 'Nonaktif',
  repair: 'Dalam Perbaikan',
};

export function Badge({ status }: { status: string }) {
  const tone =
    ['Completed', 'Returned', 'Approved', 'scheduled', 'Resolved', 'Closed', 'active', 'Baik', 'Sangat Baik'].includes(status)
      ? 'green'
      : ['Rejected', 'Overdue', 'Rusak Berat', 'inactive'].includes(status)
        ? 'red'
        : ['Borrowed', 'In Repair', 'Dalam Perbaikan'].includes(status)
          ? 'blue'
          : 'amber';
  return <span className={'badge ' + tone}>{badgeLabels[status] || status}</span>;
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ text, subtext }: { text: string; subtext?: string }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        <Package size={24} />
      </div>
      <strong>{text}</strong>
      {subtext && <p>{subtext}</p>}
    </div>
  );
}

export type Field = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  value?: string | number;
  min?: number;
  max?: number;
  step?: string;
  bucket?: string;
  hint?: string;
  multiple?: boolean;
};

function PasswordInput({
  name,
  required,
  autoComplete,
  placeholder,
}: {
  name: string;
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
      <input
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        style={{ width: '100%', paddingRight: '2.6rem' }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
        title={visible ? 'Sembunyikan password' : 'Tampilkan password'}
        style={{
          position: 'absolute',
          right: '0.65rem',
          background: 'transparent',
          border: 'none',
          padding: '0.25rem',
          display: 'grid',
          placeItems: 'center',
          color: '#64748b',
          cursor: 'pointer',
        }}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function DataForm({
  kind,
  fields,
  id,
  submit = 'Simpan',
  auth = false,
  after,
}: {
  kind: string;
  fields: Field[];
  id?: string;
  submit?: string;
  auth?: boolean;
  after?: string;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const router = useRouter();
  const history = useDraftHistory(kind === 'inventory');
  const isRegister = auth && kind === 'register';
  const em = emailInput.trim().toLowerCase();
  const isAdminOrPetugasEmail = em.includes('.admin@') || em.includes('.petugas@');
  const classRequiredOnRegister = isRegister && !isAdminOrPetugasEmail;

  return (
    <form
      ref={history.formRef}
      onChange={history.changed}
      className="data-form"
      onSubmit={(e) => {
        e.preventDefault();
        const formEl = e.currentTarget;
        if (formEl.querySelector('[data-uploading="true"]')) {
          setOk(false);
          setMessage('Foto masih sedang diunggah. Tunggu hingga muncul tanda centang hijau.');
          return;
        }
        const form = new FormData(formEl);
        formEl.querySelectorAll<HTMLElement>('[data-upload-name]').forEach((el) => {
          const fieldName = el.getAttribute('data-upload-name');
          const fieldVal = el.getAttribute('data-upload-value') || '';
          if (fieldName) form.set(fieldName, fieldVal);
        });
        for (const f of fields) {
          if (f.type === 'image' && f.required) {
            const imgVal = String(form.get(f.name) || '').trim();
            if (!imgVal) {
              setOk(false);
              setMessage(`"${f.label}" wajib diunggah terlebih dahulu sebelum menyimpan.`);
              return;
            }
          }
          if (f.type === 'datetime-local' && form.get(f.name))
            form.set(f.name, new Date(String(form.get(f.name)) + '+07:00').toISOString());
        }
        start(async () => {
          const result = auth ? await authAction(kind, form) : await mutate(kind, form);
          setOk(!result.error);
          setMessage(result.error || ('message' in result ? result.message : 'Data berhasil disimpan.') || 'Berhasil.');
          if (!result.error) {
            history.clear();
            router.refresh();
            if (after) router.push(after);
          }
        });
      }}
    >
      {kind === 'inventory' && (
        <div className="full actions">
          <button type="button" className="button" onClick={history.undo} disabled={!history.undoCount || pending}>
            Urungkan ({history.undoCount})
          </button>
          <button type="button" className="button" onClick={history.redo} disabled={!history.redoCount || pending}>
            Ulangi ({history.redoCount})
          </button>
          <small>Perubahan draf teks saja; tidak membatalkan data yang sudah disimpan atau unggahan.</small>
        </div>
      )}
      {id && <input type="hidden" name="id" value={id} />}
      {fields.map((f) => {
        if (f.type === 'hidden') {
          return <input key={f.name} type="hidden" name={f.name} value={String(f.value ?? '')} />;
        }
        const isClassFieldOnRegister = isRegister && f.name === 'class_name';
        const effectiveRequired = isClassFieldOnRegister ? classRequiredOnRegister : f.required;
        const effectiveHint = isClassFieldOnRegister
          ? isAdminOrPetugasEmail
            ? 'Opsional untuk Admin / Petugas Lab (boleh dikosongkan)'
            : 'Wajib untuk Murid & Guru (contoh: XI IPA 1 atau Guru TIK)'
          : f.hint;
        if (f.type === 'image') {
          return (
            <div key={f.name} className="full" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                {f.label}
                {effectiveRequired && <span className="required"> *</span>}
              </span>
              <Upload
                name={f.name}
                bucket={f.bucket || 'inventory'}
                value={String(f.value || '')}
                required={effectiveRequired}
                multiple={f.multiple}
              />
              {effectiveHint && <small>{effectiveHint}</small>}
            </div>
          );
        }
        return (
          <label key={f.name} className={f.type === 'textarea' ? 'full' : ''}>
            {f.label}
            {effectiveRequired && <span className="required"> *</span>}
            {f.type === 'password' ? (
              <PasswordInput
                name={f.name}
                required={effectiveRequired}
                autoComplete={kind === 'login' ? 'current-password' : 'new-password'}
                placeholder={kind === 'login' ? 'Masukkan password Anda' : 'Minimal 10 karakter'}
              />
            ) : f.options ? (
              <select name={f.name} defaultValue={f.value ?? ''} required={effectiveRequired}>
                <option value="">Pilih {f.label.toLowerCase()}</option>
                {f.options.map((o) => (
                  <option value={o.value} key={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea name={f.name} defaultValue={f.value} required={effectiveRequired} rows={3} />
            ) : (
              <input
                name={f.name}
                type={f.type || 'text'}
                defaultValue={f.value}
                required={effectiveRequired}
                min={f.min}
                max={f.max}
                step={f.step}
                onChange={f.name === 'email' ? (e) => setEmailInput(e.target.value) : undefined}
                autoComplete={f.name === 'email' ? 'email' : undefined}
              />
            )}
            {effectiveHint && <small>{effectiveHint}</small>}
          </label>
        );
      })}
      {message && (
        <div role="status" className={'notice full ' + (ok ? 'success' : 'danger')}>
          {message}
        </div>
      )}
      <div className="full">
        <button className="button primary" disabled={pending}>
          {pending && <LoaderCircle className="spin" size={18} />} {pending ? 'Memproses…' : submit}
        </button>
      </div>
    </form>
  );
}

const ROLES = [
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
  { id: 'petugas', label: 'Petugas Lab', icon: FlaskConical },
  { id: 'guru', label: 'Guru', icon: GraduationCap },
  { id: 'murid', label: 'Murid', icon: BookOpen },
] as const;

export function RoleLoginForm() {
  const [selectedRole, setSelectedRole] = useState<'admin' | 'petugas' | 'guru' | 'murid'>('admin');
  const [pending, start] = useTransition();
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);
  const router = useRouter();
  const activeRoleObj = ROLES.find((r) => r.id === selectedRole) || ROLES[0];

  return (
    <form
      className="data-form"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        form.set('role', selectedRole);
        start(async () => {
          const result = await authAction('login', form);
          if (result?.error) {
            setOk(false);
            setMessage(result.error);
          } else {
            setOk(true);
            setMessage('Berhasil masuk.');
            router.refresh();
          }
        });
      }}
    >
      <div
        className="full"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '0.65rem',
          marginBottom: '0.25rem',
        }}
      >
        {ROLES.map((r) => {
          const Icon = r.icon;
          const active = selectedRole === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedRole(r.id);
                setMessage('');
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                padding: '0.85rem 0.5rem',
                borderRadius: '14px',
                border: active ? '2px solid #0b57d0' : '1px solid #e2e8f0',
                background: active ? '#0b57d0' : '#ffffff',
                color: active ? '#ffffff' : '#0f172a',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                textAlign: 'center',
              }}
            >
              <Icon size={21} />
              <strong style={{ fontSize: '0.92rem', lineHeight: 1.2 }}>{r.label}</strong>
            </button>
          );
        })}
      </div>
      <p className="full" style={{ fontSize: '0.85rem', color: '#475569', margin: '0.15rem 0 0.35rem' }}>
        Masuk sebagai <strong>{activeRoleObj.label}</strong>. Gunakan peran yang terdaftar pada akun Anda.
      </p>
      <input type="hidden" name="role" value={selectedRole} />
      <label className="full">
        Email<span className="required"> *</span>
        <input name="email" type="email" required autoComplete="email" placeholder="nama@lab.com" />
      </label>
      <label className="full">
        Password<span className="required"> *</span>
        <PasswordInput name="password" required autoComplete="current-password" placeholder="Masukkan password Anda" />
      </label>
      {message && (
        <div role="status" className={'notice full ' + (ok ? 'success' : 'danger')}>
          {message}
        </div>
      )}
      <div className="full">
        <button className="button primary" style={{ width: '100%', justifyContent: 'center' }} disabled={pending}>
          {pending && <LoaderCircle className="spin" size={18} />} {pending ? 'Memproses…' : `Masuk sebagai ${activeRoleObj.label}`}
        </button>
      </div>
    </form>
  );
}

type UploadedItem = { path: string; preview: string };

function parseInitialItems(raw: string): UploadedItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((x): x is string => typeof x === 'string' && x.length > 0)
        .map((p) => ({ path: p, preview: p.startsWith('http') ? p : '' }));
    }
  } catch {
    // bukan JSON array
  }
  return [{ path: raw, preview: raw.startsWith('http') ? raw : '' }];
}

function Upload({
  name,
  bucket,
  value,
  required,
  multiple = false,
}: {
  name: string;
  bucket: string;
  value: string;
  required?: boolean;
  multiple?: boolean;
}) {
  const [items, setItems] = useState<UploadedItem[]>(() => parseInitialItems(value));
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const uploadFiles = (files: File[]) => {
    if (!files.length) return;
    const parentForm = containerRef.current?.closest('form');
    const labId = parentForm ? String(new FormData(parentForm).get('laboratory_id') || '') : '';
    const batch = multiple ? files : [files[0]];
    start(async () => {
      setError('');
      const uploaded: UploadedItem[] = [];
      for (const file of batch) {
        const localPreview = URL.createObjectURL(file);
        const fd = new FormData();
        fd.set('file', file);
        fd.set('bucket', bucket);
        fd.set('laboratory_id', labId);
        const r = await uploadImage(fd);
        if (r.error) {
          setError(r.error);
        } else if (r.path) {
          uploaded.push({ path: r.path, preview: localPreview });
        }
      }
      if (uploaded.length) {
        setItems((prev) => (multiple ? [...prev, ...uploaded] : [uploaded[0]]));
      }
    });
  };

  const openCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Kamera web tidak didukung di browser ini. Gunakan tombol Upload File.');
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError('Izin kamera ditolak atau kamera tidak ditemukan. Silakan gunakan Upload File.');
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `bukti-alat-${Date.now()}.jpg`, { type: 'image/jpeg' });
        if (!multiple) stopCamera();
        uploadFiles([capturedFile]);
      },
      'image/jpeg',
      0.88
    );
  };

  const serializedValue =
    items.length === 0
      ? ''
      : multiple && items.length > 1
        ? JSON.stringify(items.map((i) => i.path))
        : items[0].path;

  return (
    <div
      ref={containerRef}
      data-uploading={pending ? 'true' : 'false'}
      data-upload-name={name}
      data-upload-value={serializedValue}
      className="upload"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '12px',
        borderRadius: '12px',
        border: '1px dashed #cbd5e1',
        background: '#f8fafc',
      }}
    >
      <input type="hidden" name={name} value={serializedValue} data-required-image={required ? 'true' : 'false'} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={multiple}
        disabled={pending}
        style={{ display: 'none' }}
        onChange={(e) => {
          const fileList = Array.from(e.currentTarget.files || []);
          if (fileList.length) uploadFiles(fileList);
          e.currentTarget.value = '';
        }}
      />
      {items.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: multiple ? 'repeat(auto-fill, minmax(110px, 1fr))' : '1fr',
            gap: '8px',
          }}
        >
          {items.map((item, idx) => (
            <div
              key={`${item.path}-${idx}`}
              style={{
                position: 'relative',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
              }}
            >
              {item.preview ? (
                <img
                  src={item.preview}
                  alt={`Bukti foto ${idx + 1}`}
                  style={{
                    width: '100%',
                    height: multiple ? '100px' : '200px',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
              ) : (
                <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#475569' }}>
                  Foto #{idx + 1} tersimpan
                </div>
              )}
              <button
                type="button"
                title="Hapus foto ini"
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  background: 'rgba(15, 23, 42, 0.78)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '999px',
                  width: '24px',
                  height: '24px',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={13} />
              </button>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                  background: '#ecfdf5',
                  color: '#065f46',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={12} /> Foto #{idx + 1}
              </div>
            </div>
          ))}
        </div>
      )}
      {cameraOpen && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            background: '#0f172a',
            padding: '10px',
            borderRadius: '10px',
          }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            style={{ width: '100%', maxHeight: '240px', borderRadius: '8px', objectFit: 'cover', background: '#000' }}
          />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="button primary" disabled={pending} onClick={captureFromCamera}>
              <Camera size={16} /> {multiple ? 'Jepret & Tambah Foto' : 'Ambil Foto'}
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                const nextMode = facingMode === 'environment' ? 'user' : 'environment';
                setFacingMode(nextMode);
                openCamera(nextMode);
              }}
            >
              <RefreshCw size={15} /> Ganti Kamera
            </button>
            <button type="button" className="button" onClick={stopCamera}>
              <X size={15} /> Selesai / Tutup
            </button>
          </div>
        </div>
      )}
      {!cameraOpen && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="button"
            disabled={pending}
            onClick={() => openCamera(facingMode)}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <Camera size={16} /> {multiple && items.length > 0 ? 'Tambah Foto Kamera' : 'Foto Langsung'}
          </button>
          <button
            type="button"
            className="button"
            disabled={pending}
            onClick={() => fileInputRef.current?.click()}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <ImagePlus size={16} /> Upload File
          </button>
        </div>
      )}
      <small style={{ color: error ? '#dc2626' : '#64748b' }}>
        {pending
          ? 'Mengunggah foto…'
          : error ||
            (items.length > 0
              ? `${items.length} foto terlampir. ${multiple ? 'Anda masih dapat menambah foto lagi atau klik tombol hapus pada gambar.' : 'Klik tombol di atas jika ingin mengganti.'}`
              : `${multiple ? 'Ambil foto langsung atau unggah beberapa foto bukti alat.' : 'Ambil foto langsung dari kamera web atau pilih file JPG/PNG/WebP'} (maks. ` +
                (bucket === 'school-maps' ? '10' : '5') +
                ' MB/foto).')}
      </small>
    </div>
  );
}

export function ExportButtons({ rows, name }: { rows: Record<string, unknown>[]; name: string }) {
  return (
    <div className="actions">
      <button className="button" onClick={() => window.print()}>
        <Printer size={17} /> Cetak / PDF
      </button>
      <button
        className="button"
        disabled={!rows.length}
        onClick={() => {
          const cols = Object.keys(rows[0] || {});
          const cell = (v: unknown) => '"' + String(v ?? '').replace(/^[=+@\-]/, "'$&").replaceAll('"', '""') + '"';
          const csv =
            '\ufeff' +
            [cols.map(cell).join(','), ...rows.map((row) => cols.map((c) => cell(typeof row[c] === 'object' ? JSON.stringify(row[c]) : row[c])).join(','))].join(
              '\r\n'
            );
          const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = name + '.csv';
          a.click();
          URL.revokeObjectURL(url);
        }}
      >
        <Download size={17} /> Ekspor CSV
      </button>
    </div>
  );
}