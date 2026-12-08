'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

export function MobileDrawer({
  title = 'MENU',
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Otomatis tutup menu saat berpindah halaman
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Kunci scroll halaman belakang saat menu terbuka
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="mobile-menu-btn"
        aria-label={open ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {open && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`mobile-drawer-panel ${open ? 'open' : ''}`}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('a')) {
            setOpen(false);
          }
        }}
      >
        <div className="mobile-drawer-header">
          <div>
            <small className="nav-caption" style={{ marginBottom: 2 }}>
              {title}
            </small>
            {subtitle && (
              <strong style={{ fontSize: '14px', color: '#ffffff' }}>
                {subtitle}
              </strong>
            )}
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="mobile-drawer-body">{children}</div>
      </div>
    </>
  );
}