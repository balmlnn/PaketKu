import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ScanLine,
  AlertTriangle,
  History,
  FileBarChart2,
  Settings,
  Camera,
  Upload,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Copy,
  Check,
  Edit3,
  Plus,
  Download,
  RefreshCw,
  Trash2,
  Eye,
  X,
  FileText,
  Phone,
  MapPin,
  User,
  Store,
  ShieldAlert,
  Info,
  Loader2,
  Database,
  SlidersHorizontal,
  ArrowUpDown,
  Image as ImageIcon,
  MoreHorizontal,
  BookmarkCheck,
  Sparkles,
  ExternalLink
} from 'lucide-react';

/* ============================================================================
 * 1. KONSTANTA, ENUM STATUS & KONFIGURASI DOMAIN
 * ============================================================================
 * Sesuai arsitektur PaketKu, status dipisah menjadi 3 dimensi independen:
 * 1. order_status         : AKTIF | DIBATALKAN
 * 2. shipment_status      : SIAP_DROP_OFF | SUDAH_DROP_OFF
 * 3. investigation_status : NORMAL | PERLU_DITELUSURI | SELESAI
 */

const ORDER_STATUS = {
  AKTIF: 'AKTIF',
  DIBATALKAN: 'DIBATALKAN',
};

const SHIPMENT_STATUS = {
  SIAP_DROP_OFF: 'SIAP_DROP_OFF',
  SUDAH_DROP_OFF: 'SUDAH_DROP_OFF',
};

const INVESTIGATION_STATUS = {
  NORMAL: 'NORMAL',
  PERLU_DITELUSURI: 'PERLU_DITELUSURI',
  SELESAI: 'SELESAI',
};

const ACTIVITY_TYPES = {
  PAKET_DICATAT: 'PAKET_DICATAT',
  FOTO_DISIMPAN: 'FOTO_DISIMPAN',
  DATA_DIPERBARUI: 'DATA_DIPERBARUI',
  DROP_OFF_DIKONFIRMASI: 'DROP_OFF_DIKONFIRMASI',
  PESANAN_DIBATALKAN: 'PESANAN_DIBATALKAN',
  PAKET_DITELUSURI: 'PAKET_DITELUSURI',
  CATATAN_DITAMBAHKAN: 'CATATAN_DITAMBAHKAN',
  MASALAH_DISELESAIKAN: 'MASALAH_DISELESAIKAN',
};

const ACTIVITY_LABELS = {
  [ACTIVITY_TYPES.PAKET_DICATAT]: 'Paket Dicatat',
  [ACTIVITY_TYPES.FOTO_DISIMPAN]: 'Foto Disimpan',
  [ACTIVITY_TYPES.DATA_DIPERBARUI]: 'Data Diperbarui',
  [ACTIVITY_TYPES.DROP_OFF_DIKONFIRMASI]: 'Konfirmasi Drop Off',
  [ACTIVITY_TYPES.PESANAN_DIBATALKAN]: 'Pesanan Dibatalkan',
  [ACTIVITY_TYPES.PAKET_DITELUSURI]: 'Ditandai Perlu Ditelusuri',
  [ACTIVITY_TYPES.CATATAN_DITAMBAHKAN]: 'Catatan Penanganan',
  [ACTIVITY_TYPES.MASALAH_DISELESAIKAN]: 'Masalah Diselesaikan',
};

const COURIERS = [
  'SPX Express',
  'J&T Express',
  'JNE',
  'SiCepat',
  'AnterAja',
  'Ninja Xpress',
  'ID Express',
  'Pos Indonesia',
  'Lion Parcel',
  'J&T Cargo',
  'Lainnya',
];

const MARKETPLACES = [
  'Shopee',
  'TikTok Shop',
  'Tokopedia',
  'Lazada',
  'Blibli',
  'WhatsApp / Manual',
  'Lainnya',
];

const QUICK_NOTE_TEMPLATES = [
  'Menghubungi pihak ekspedisi / gerai drop off',
  'Meminta pencarian dan penahanan paket di gudang sortir',
  'Menunggu paket dikembalikan (retur) ke toko',
  'Paket sudah diterima kembali di toko dengan kondisi baik',
  'Masalah sudah selesai ditangani',
];

/* ============================================================================
 * 2. UTILITAS UMUM (FORMAT TANGGAL, ID, KOMPRESI GAMBAR, CSV)
 * ============================================================================ */

const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

const formatDate = (isoString) => {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
};

const formatTime = (isoString) => {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '-';
  }
};

const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  return `${formatDate(isoString)}, ${formatTime(isoString)}`;
};

const toDateInputValue = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Mengompresi gambar dari File / Blob / DataURL menjadi JPEG yang efisien
 * untuk disimpan secara permanen di IndexedDB tanpa mengorbankan keterbacaan resi.
 */
const compressImageToDataUrl = (source, maxWidth = 1280, quality = 0.82) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk diproses.'));

    if (source instanceof Blob) {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.readAsDataURL(source);
    } else {
      img.src = source;
    }
  });
};

/**
 * Menghasilkan gambar resi pengiriman sintetis menggunakan Canvas HTML5.
 * Digunakan untuk dokumentasi DATA DEMO dan juga untuk fitur uji OCR nyata.
 */
const generateShippingLabelImage = ({
  trackingNumber,
  courier,
  marketplace,
  recipientName,
  recipientPhone,
  recipientAddress,
}) => {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');

  // Background kertas label thermal putih
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Border luar label
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 600, 800);

  // Header Marketplace & Ekspedisi
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(marketplace.toUpperCase(), 42, 74);

  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(courier.toUpperCase(), 598, 74);
  ctx.textAlign = 'left';

  // Garis pemisah header
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 98);
  ctx.lineTo(620, 98);
  ctx.stroke();

  // Simulasi garis barcode hitam putih tajam
  let bx = 55;
  for (let i = 0; i < 62; i++) {
    const charCode = trackingNumber.charCodeAt(i % trackingNumber.length);
    const barW = ((charCode + i) % 3) * 2 + 2;
    if (i % 2 === 0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(bx, 120, barW, 95);
    }
    bx += barW + 3;
    if (bx > 580) break;
  }

  // Teks Nomor Resi jelas agar mudah dibaca OCR
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`No. Resi: ${trackingNumber}`, 320, 250);
  ctx.textAlign = 'left';

  // Garis pemisah
  ctx.beginPath();
  ctx.moveTo(20, 275);
  ctx.lineTo(620, 275);
  ctx.stroke();

  // Blok Penerima
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Penerima:', 42, 320);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(recipientName, 42, 358);

  ctx.font = '22px sans-serif';
  ctx.fillText(`Telp: ${recipientPhone}`, 42, 396);

  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Alamat:', 42, 442);

  // Wrap alamat multi-baris
  ctx.font = '21px sans-serif';
  const words = recipientAddress.split(' ');
  let line = '';
  let y = 476;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > 540 && n > 0) {
      ctx.fillText(line.trim(), 42, y);
      line = words[n] + ' ';
      y += 30;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), 42, y);

  // Garis pemisah footer
  ctx.beginPath();
  ctx.moveTo(20, 650);
  ctx.lineTo(620, 650);
  ctx.stroke();

  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Pengirim: TOKO OPERASIONAL PAKETKU', 42, 692);
  ctx.font = '18px sans-serif';
  ctx.fillText('Berat: 500 gr  |  Layanan: Reguler', 42, 728);
  ctx.fillText('Catatan: Dokumen label pengiriman operasional', 42, 764);

  return canvas.toDataURL('image/jpeg', 0.88);
};

/* ============================================================================
 * 3. DATABASE LAYER — INDEXEDDB (PENYIMPANAN PERMANEN LOKAL)
 * ============================================================================
 * Menggunakan IndexedDB sehingga foto resi berukuran besar tetap tersimpan
 * aman saat halaman di-refresh atau browser ditutup, tanpa memakai localStorage.
 */

const DB_NAME = 'PaketKuDB';
const DB_VERSION = 1;
const STORES = {
  PACKAGES: 'packages',
  LOGS: 'package_logs',
  NOTES: 'package_notes',
  META: 'app_meta',
};

class PaketKuDatabase {
  constructor() {
    this.dbPromise = null;
  }

  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB tidak didukung di browser ini.'));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(STORES.PACKAGES)) {
          const pkgStore = db.createObjectStore(STORES.PACKAGES, { keyPath: 'id' });
          pkgStore.createIndex('tracking_number', 'tracking_number', { unique: false });
          pkgStore.createIndex('created_at', 'created_at', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.LOGS)) {
          const logStore = db.createObjectStore(STORES.LOGS, { keyPath: 'id' });
          logStore.createIndex('package_id', 'package_id', { unique: false });
          logStore.createIndex('created_at', 'created_at', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.NOTES)) {
          const noteStore = db.createObjectStore(STORES.NOTES, { keyPath: 'id' });
          noteStore.createIndex('package_id', 'package_id', { unique: false });
          noteStore.createIndex('created_at', 'created_at', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORES.META)) {
          db.createObjectStore(STORES.META, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Gagal membuka database lokal.'));
    });
    return this.dbPromise;
  }

  async getAll(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async put(storeName, item) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = () => reject(req.error);
    });
  }

  async putMany(storeName, items) {
    if (!items || items.length === 0) return;
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      items.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async delete(storeName, key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async clearStore(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async getMeta(key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.META, 'readonly');
      const req = tx.objectStore(STORES.META).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => reject(req.error);
    });
  }

  async setMeta(key, value) {
    return this.put(STORES.META, { key, value });
  }

  async deleteDemoData() {
    const [packages, logs, notes] = await Promise.all([
      this.getAll(STORES.PACKAGES),
      this.getAll(STORES.LOGS),
      this.getAll(STORES.NOTES),
    ]);

    const demoPkgIds = new Set(packages.filter((p) => p.is_demo).map((p) => p.id));

    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.PACKAGES, STORES.LOGS, STORES.NOTES], 'readwrite');
      const pkgStore = tx.objectStore(STORES.PACKAGES);
      const logStore = tx.objectStore(STORES.LOGS);
      const noteStore = tx.objectStore(STORES.NOTES);

      packages.forEach((p) => {
        if (p.is_demo) pkgStore.delete(p.id);
      });
      logs.forEach((l) => {
        if (l.is_demo || demoPkgIds.has(l.package_id)) logStore.delete(l.id);
      });
      notes.forEach((n) => {
        if (n.is_demo || demoPkgIds.has(n.package_id)) noteStore.delete(n.id);
      });

      tx.oncomplete = () => resolve(demoPkgIds.size);
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearAllOperationalData() {
    await Promise.all([
      this.clearStore(STORES.PACKAGES),
      this.clearStore(STORES.LOGS),
      this.clearStore(STORES.NOTES),
    ]);
  }
}

const dbService = new PaketKuDatabase();

/* ============================================================================
 * 4. MESIN OCR (TESSERACT.JS) + DETEKSI BARCODE + PARSER RESI INDONESIA
 * ============================================================================ */

let tesseractLoadPromise = null;

/**
 * Memuat library Tesseract.js v5 secara dinamis dari CDN.
 */
function loadTesseractLibrary() {
  if (typeof window !== 'undefined' && window.Tesseract) {
    return Promise.resolve(window.Tesseract);
  }
  if (tesseractLoadPromise) return tesseractLoadPromise;

  tesseractLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      if (window.Tesseract) {
        resolve(window.Tesseract);
      } else {
        tesseractLoadPromise = null;
        reject(new Error('Tesseract.js termuat tetapi objek tidak tersedia.'));
      }
    };
    script.onerror = () => {
      tesseractLoadPromise = null;
      reject(new Error('Gagal memuat mesin OCR Tesseract.js. Periksa koneksi internet Anda.'));
    };
    document.head.appendChild(script);
  });

  return tesseractLoadPromise;
}

/**
 * Mencoba mendeteksi barcode / QR Code dari gambar menggunakan native BarcodeDetector API
 * (tersedia secara bawaan di Google Chrome Android).
 */
async function detectBarcodeFromDataUrl(dataUrl) {
  try {
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      return null;
    }
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = dataUrl;
    });
    const detector = new window.BarcodeDetector({
      formats: ['code_128', 'code_39', 'qr_code', 'ean_13', 'itf', 'codabar'],
    });
    const barcodes = await detector.detect(img);
    if (barcodes && barcodes.length > 0) {
      // Ambil kode terpanjang yang kemungkinan besar merupakan nomor resi
      const sorted = barcodes
        .map((b) => (b.rawValue || '').trim())
        .filter((v) => v.length >= 8 && !v.startsWith('http'))
        .sort((a, b) => b.length - a.length);
      return sorted[0] || barcodes[0].rawValue || null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Meningkatkan kontras dan mengubah gambar menjadi grayscale khusus untuk input OCR
 * (foto asli yang disimpan tetap berwarna asli).
 */
function preprocessImageForOCR(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxW = 1400;
        let { width, height } = img;
        if (width > maxW) {
          height = Math.round((height * maxW) / width);
          width = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const imgData = ctx.getImageData(0, 0, width, height);
        const d = imgData.data;
        const contrast = 1.25;
        const intercept = 128 * (1 - contrast);

        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const val = Math.max(0, Math.min(255, gray * contrast + intercept));
          d[i] = val;
          d[i + 1] = val;
          d[i + 2] = val;
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Mengekstrak informasi terstruktur dari teks mentah hasil OCR label pengiriman Indonesia.
 */
function parseIndonesianShippingLabel(rawText, barcodeValue = null) {
  const text = (rawText || '').replace(/\r/g, '\n');
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const upper = text.toUpperCase();

  // 1. Deteksi Marketplace
  let marketplace = '';
  if (/SHOPEE|SPXID/.test(upper)) marketplace = 'Shopee';
  else if (/TIKTOK|TOKOPEDIA\s*X\s*TIKTOK|BYTE/.test(upper)) marketplace = 'TikTok Shop';
  else if (/TOKOPEDIA|TOKO\s*PEDIA/.test(upper)) marketplace = 'Tokopedia';
  else if (/LAZADA|LEX\s*ID/.test(upper)) marketplace = 'Lazada';
  else if (/BLIBLI/.test(upper)) marketplace = 'Blibli';

  // 2. Deteksi Ekspedisi
  let courier = '';
  if (/SPX\s*EXPRESS|SPXID|SHOPEE\s*EXPRESS|\bSPX\b/.test(upper)) courier = 'SPX Express';
  else if (/J&T\s*CARGO/.test(upper)) courier = 'J&T Cargo';
  else if (/J&T|JNT|\bJX\d{8,}|\bJP\d{8,}/.test(upper)) courier = 'J&T Express';
  else if (/SICEPAT|SI\s*CEPAT/.test(upper)) courier = 'SiCepat';
  else if (/ANTERAJA|ANTER\s*AJA/.test(upper)) courier = 'AnterAja';
  else if (/NINJA\s*XPRESS|NINJAVAN|NJV/.test(upper)) courier = 'Ninja Xpress';
  else if (/ID\s*EXPRESS|IDX/.test(upper)) courier = 'ID Express';
  else if (/LION\s*PARCEL/.test(upper)) courier = 'Lion Parcel';
  else if (/POS\s*INDONESIA|POS\s*AJA/.test(upper)) courier = 'Pos Indonesia';
  else if (/\bJNE\b|TLJR|CM\d{8,}/.test(upper)) courier = 'JNE';

  // 3. Ekstrak Nomor Resi (Prioritas: Barcode > Pola Ekspedisi > Label "No. Resi")
  let trackingNumber = barcodeValue ? barcodeValue.trim().toUpperCase() : '';

  if (!trackingNumber) {
    const resiPatterns = [
      /(?:NO\.?\s*RESI|RESI|AWB|WAYBILL|TRACKING)\s*[:#-]?\s*([A-Z0-9-]{8,26})/i,
      /\b(SPXID[A-Z0-9]{8,20})\b/i,
      /\b(JX[0-9]{8,14})\b/i,
      /\b(JP[0-9]{8,14})\b/i,
      /\b(TLJR[A-Z0-9]{6,16})\b/i,
      /\b(CM[0-9]{8,14})\b/i,
      /\b(NJV[A-Z0-9]{8,16})\b/i,
      /\b(ID[0-9]{10,16})\b/i,
      /\b(00[0-9]{10,14})\b/,
      /\b(1000[0-9]{8,14})\b/,
    ];
    for (const pattern of resiPatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        trackingNumber = match[1].trim().toUpperCase();
        break;
      }
    }
  }

  // Perbaiki ekspedisi berdasarkan prefix nomor resi jika sebelumnya belum terdeteksi
  if (!courier && trackingNumber) {
    if (trackingNumber.startsWith('SPXID')) courier = 'SPX Express';
    else if (trackingNumber.startsWith('JX') || trackingNumber.startsWith('JP')) courier = 'J&T Express';
    else if (trackingNumber.startsWith('TLJR') || trackingNumber.startsWith('CM')) courier = 'JNE';
    else if (trackingNumber.startsWith('00')) courier = 'SiCepat';
    else if (trackingNumber.startsWith('1000')) courier = 'AnterAja';
    else if (trackingNumber.startsWith('NJV')) courier = 'Ninja Xpress';
  }

  // 4. Ekstrak Nomor Telepon Indonesia
  let recipientPhone = '';
  const phoneMatch = text.match(/(?:(?:\+62|62|0)8[1-9][0-9\-\s]{6,13})/);
  if (phoneMatch) {
    recipientPhone = phoneMatch[0].replace(/\s+/g, '').trim();
  }

  // 5. Ekstrak Nama Penerima
  let recipientName = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const inlineMatch = line.match(/^(?:PENERIMA|KEPADA|TUJUAN|TO|RECIPIENT)\s*[:\-]\s*(.+)$/i);
    if (inlineMatch && inlineMatch[1].trim().length >= 2) {
      recipientName = inlineMatch[1].replace(/\|.*$/, '').trim();
      break;
    }
    if (/^(?:PENERIMA|KEPADA|TUJUAN|RECIPIENT)\s*[:\-]?$/i.test(line) && lines[i + 1]) {
      const nextLine = lines[i + 1];
      if (!/^(?:ALAMAT|TELP|HP|NO)/i.test(nextLine)) {
        recipientName = nextLine.trim();
        break;
      }
    }
  }

  // 6. Ekstrak Alamat Tujuan
  let recipientAddress = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const addrInline = line.match(/^(?:ALAMAT|ADDRESS)\s*[:\-]\s*(.*)$/i);
    if (addrInline) {
      const collected = [];
      if (addrInline[1].trim()) collected.push(addrInline[1].trim());
      for (let j = i + 1; j < Math.min(lines.length, i + 5); j++) {
        if (/^(?:PENGIRIM|SENDER|BERAT|WEIGHT|CATATAN|NOTE|PRODUK|QTY|COD|TOTAL)/i.test(lines[j])) {
          break;
        }
        collected.push(lines[j]);
      }
      recipientAddress = collected.join(', ').replace(/,\s*,/g, ',').trim();
      break;
    }
  }

  // Fallback pencarian baris alamat jika tidak ada keyword "Alamat:"
  if (!recipientAddress) {
    const addrIdx = lines.findIndex((l) =>
      /\b(?:JL\.?|JALAN|PERUM|KOMP\.?|BLOK|RT\s*\d|KEL\.?|KEC\.?|KAB\.?|KOTA)\b/i.test(l)
    );
    if (addrIdx !== -1) {
      const collected = [];
      for (let j = addrIdx; j < Math.min(lines.length, addrIdx + 3); j++) {
        if (/^(?:PENGIRIM|SENDER|BERAT|CATATAN|NO\.?\s*RESI)/i.test(lines[j])) break;
        collected.push(lines[j]);
      }
      recipientAddress = collected.join(', ').trim();
    }
  }

  return {
    tracking_number: trackingNumber,
    recipient_name: recipientName,
    recipient_phone: recipientPhone,
    recipient_address: recipientAddress,
    courier: courier || 'SPX Express',
    marketplace: marketplace || 'Shopee',
    raw_text: rawText,
  };
}

/**
 * Menjalankan OCR nyata menggunakan Tesseract.js + deteksi BarcodeDetector.
 */
async function runRealOCR(imageDataUrl, onProgress) {
  onProgress?.({ stage: 'Memindai barcode / QR pada label...', progress: 10 });
  const barcodeValue = await detectBarcodeFromDataUrl(imageDataUrl);

  onProgress?.({ stage: 'Menyiapkan gambar untuk pembacaan teks...', progress: 20 });
  const processedImg = await preprocessImageForOCR(imageDataUrl);

  onProgress?.({ stage: 'Memuat mesin OCR (Tesseract.js)...', progress: 30 });
  const Tesseract = await loadTesseractLibrary();

  onProgress?.({ stage: 'Membaca teks pada label pengiriman...', progress: 40 });
  const result = await Tesseract.recognize(processedImg, 'ind+eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.min(95, 40 + Math.round((m.progress || 0) * 55));
        onProgress?.({ stage: `Membaca teks label (${Math.round((m.progress || 0) * 100)}%)...`, progress: pct });
      } else if (m.status === 'loading language traineddata') {
        onProgress?.({ stage: 'Mengunduh data bahasa OCR...', progress: 35 });
      }
    },
  });

  onProgress?.({ stage: 'Mengekstrak data resi dan penerima...', progress: 98 });
  const rawText = result?.data?.text || '';
  const parsed = parseIndonesianShippingLabel(rawText, barcodeValue);

  return {
    ...parsed,
    barcodeDetected: barcodeValue,
    confidence: Math.round(result?.data?.confidence || 0),
  };
}

/* ============================================================================
 * 6. KOMPONEN UI PRIMITIF (MINIMALIS, NO AI SLOP, KONSISTEN)
 * ============================================================================ */

function StatusBadge({ type, value, size = 'sm' }) {
  const sizeClass =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[11px]'
      : 'px-2 py-0.5 text-xs';

  let label = value;
  let colorClass = 'bg-slate-100 text-slate-700 border-slate-200';

  if (type === 'shipment') {
    if (value === SHIPMENT_STATUS.SUDAH_DROP_OFF) {
      label = 'Sudah Drop Off';
      colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else {
      label = 'Siap Drop Off';
      colorClass = 'bg-amber-50 text-amber-800 border-amber-200';
    }
  } else if (type === 'order') {
    if (value === ORDER_STATUS.DIBATALKAN) {
      label = 'Dibatalkan';
      colorClass = 'bg-red-50 text-red-700 border-red-200';
    } else {
      label = 'Pesanan Aktif';
      colorClass = 'bg-slate-50 text-slate-600 border-slate-200';
    }
  } else if (type === 'investigation') {
    if (value === INVESTIGATION_STATUS.PERLU_DITELUSURI) {
      label = 'Perlu Ditelusuri';
      colorClass = 'bg-red-50 text-red-700 border-red-200';
    } else if (value === INVESTIGATION_STATUS.SELESAI) {
      label = 'Selesai Ditangani';
      colorClass = 'bg-blue-50 text-blue-700 border-blue-200';
    } else {
      label = 'Normal';
      colorClass = 'bg-slate-50 text-slate-500 border-slate-200';
    }
  }

  return (
    <span
      className={`inline-flex items-center font-medium rounded border whitespace-nowrap ${sizeClass} ${colorClass}`}
    >
      {label}
    </span>
  );
}

function ConfirmModal({
  isOpen,
  title,
  description,
  warningText,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'primary',
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  const btnVariant =
    variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white border-red-600'
      : variant === 'success'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
      : 'bg-blue-700 hover:bg-blue-800 text-white border-blue-700';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-lg border border-slate-200 shadow-lg overflow-hidden">
        <div className="p-5">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>
          {warningText && (
            <div className="mt-3 p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              {warningText}
            </div>
          )}
        </div>
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium rounded-md border transition-colors ${btnVariant}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ImageLightbox({ src, title, onClose }) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 p-4"
      onClick={onClose}
    >
      <div className="flex items-center justify-between text-white pb-3 max-w-4xl w-full mx-auto">
        <span className="text-sm font-medium truncate">{title || 'Dokumentasi Foto'}</span>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 text-white"
          aria-label="Tutup pratinjau"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div
        className="flex-1 flex items-center justify-center overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={title || 'Foto'}
          className="max-h-full max-w-full object-contain rounded border border-slate-700 bg-white"
        />
      </div>
    </div>
  );
}

function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const styles = {
    success: 'bg-emerald-900 text-white border-emerald-800',
    error: 'bg-red-900 text-white border-red-800',
    warning: 'bg-amber-900 text-white border-amber-800',
    info: 'bg-slate-900 text-white border-slate-800',
  };
  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50">
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-md text-sm ${
          styles[toast.type] || styles.info
        }`}
      >
        <div className="flex-1 leading-snug">{toast.message}</div>
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-75 hover:opacity-100 p-0.5"
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. HALAMAN DASHBOARD (BERANDA)
 * ============================================================================ */

function DashboardView({
  packages,
  logs,
  onNavigate,
  onOpenDetail,
  onQuickDropOff,
}) {
  const stats = useMemo(() => {
    const total = packages.length;
    const siapDropOff = packages.filter(
      (p) => p.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF
    ).length;
    const sudahDropOff = packages.filter(
      (p) => p.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF
    ).length;
    const dibatalkan = packages.filter(
      (p) => p.order_status === ORDER_STATUS.DIBATALKAN
    ).length;
    const perluDitelusuri = packages.filter(
      (p) => p.investigation_status === INVESTIGATION_STATUS.PERLU_DITELUSURI
    ).length;
    return { total, siapDropOff, sudahDropOff, dibatalkan, perluDitelusuri };
  }, [packages]);

  // Daftar prioritas PERLU PERHATIAN
  const attentionItems = useMemo(() => {
    const canceledAfterDropOff = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.DIBATALKAN &&
        p.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF &&
        p.investigation_status !== INVESTIGATION_STATUS.SELESAI
    );
    const canceledBeforeDropOff = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.DIBATALKAN &&
        p.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF &&
        p.investigation_status !== INVESTIGATION_STATUS.SELESAI
    );
    const waitingDropOff = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.AKTIF &&
        p.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF
    );

    return {
      canceledAfterDropOff,
      canceledBeforeDropOff,
      waitingDropOff,
      totalAttention:
        canceledAfterDropOff.length +
        canceledBeforeDropOff.length +
        waitingDropOff.length,
    };
  }, [packages]);

  const recentLogs = useMemo(() => {
    return [...logs]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 8);
  }, [logs]);

  return (
    <div className="space-y-6">
      {/* Header Operasional */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Ringkasan Operasional
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Setiap paket tercatat, tidak ada yang terlewat.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors w-full sm:w-auto"
          >
            <ScanLine className="w-4 h-4" />
            <span>Scan Resi Baru</span>
          </button>
        </div>
      </div>

      {/* Strip Metrik Ringkas (1 wadah terpadu, tidak berlebihan) */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-2 sm:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigate('packages')}
          className="p-4 text-left hover:bg-slate-50 transition-colors col-span-2 sm:col-span-1"
        >
          <div className="text-xs font-medium text-slate-500">Total Tercatat</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-slate-400">Semua paket</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('packages', { shipment: SHIPMENT_STATUS.SIAP_DROP_OFF })}
          className="p-4 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="text-xs font-medium text-amber-700">Siap Drop Off</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.siapDropOff}
          </div>
          <div className="mt-1 text-xs text-slate-400">Di toko</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('packages', { shipment: SHIPMENT_STATUS.SUDAH_DROP_OFF })}
          className="p-4 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="text-xs font-medium text-emerald-700">Sudah Drop Off</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.sudahDropOff}
          </div>
          <div className="mt-1 text-xs text-slate-400">Di ekspedisi</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('packages', { order: ORDER_STATUS.DIBATALKAN })}
          className="p-4 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="text-xs font-medium text-red-700">Dibatalkan</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.dibatalkan}
          </div>
          <div className="mt-1 text-xs text-slate-400">Manual check</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('problems')}
          className="p-4 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="text-xs font-medium text-red-700">Perlu Ditelusuri</div>
          <div className="mt-1.5 text-2xl font-semibold text-red-700 tabular-nums">
            {stats.perluDitelusuri}
          </div>
          <div className="mt-1 text-xs text-slate-400">Tindak lanjut</div>
        </button>
      </div>

      {/* Konten 2 Kolom: Perlu Perhatian & Aktivitas Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Bagian PERLU PERHATIAN */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                Perlu Perhatian
              </h2>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-700 tabular-nums">
                {attentionItems.totalAttention}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('problems')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              Kelola Semua
            </button>
          </div>

          {attentionItems.totalAttention === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-800">
                Semua paket terpantau dengan baik
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada paket dibatalkan atau menunggu konfirmasi drop off saat ini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {/* 1. Kritis: Dibatalkan Setelah Drop Off */}
              {attentionItems.canceledAfterDropOff.map((pkg) => (
                <div
                  key={pkg.id}
                  onClick={() => onOpenDetail(pkg.id)}
                  className="p-4 hover:bg-red-50/40 cursor-pointer transition-colors border-l-4 border-l-red-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {pkg.tracking_number}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-red-700 mt-1">
                        DIBATALKAN SETELAH DROP OFF — Segera telusuri ke {pkg.courier}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {pkg.recipient_name} • Drop off: {formatDateTime(pkg.dropped_off_at)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                  </div>
                </div>
              ))}

              {/* 2. Peringatan: Dibatalkan Sebelum Drop Off */}
              {attentionItems.canceledBeforeDropOff.map((pkg) => (
                <div
                  key={pkg.id}
                  onClick={() => onOpenDetail(pkg.id)}
                  className="p-4 hover:bg-amber-50/40 cursor-pointer transition-colors border-l-4 border-l-amber-500"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {pkg.tracking_number}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-amber-800 mt-1">
                        DIBATALKAN SEBELUM DROP OFF — Paket masih di toko, tahan pengiriman
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        {pkg.recipient_name} • {pkg.courier} • Dicatat {formatDateTime(pkg.created_at)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                  </div>
                </div>
              ))}

              {/* 3. Menunggu Konfirmasi Drop Off */}
              {attentionItems.waitingDropOff.map((pkg) => (
                <div
                  key={pkg.id}
                  onClick={() => onOpenDetail(pkg.id)}
                  className="p-4 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-mono text-sm font-medium text-slate-900">
                          {pkg.tracking_number}
                        </span>
                        <StatusBadge type="shipment" value={pkg.shipment_status} size="xs" />
                      </div>
                      <p className="text-xs text-slate-600 mt-1 truncate">
                        {pkg.recipient_name} • {pkg.courier} • Dicatat {formatDateTime(pkg.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickDropOff(pkg);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                      >
                        Sudah Drop Off
                      </button>
                      <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bagian Ringkasan Aktivitas Terbaru */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                Aktivitas Terbaru
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              Lihat Riwayat
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada aktivitas tercatat.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  onClick={() => log.package_id && onOpenDetail(log.package_id)}
                  className="px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">
                      {ACTIVITY_LABELS[log.activity_type] || log.activity_type}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                    {log.description}
                  </p>
                  {log.tracking_number && (
                    <span className="inline-block mt-1 font-mono text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {log.tracking_number}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. HALAMAN SCAN RESI / TAMBAH PAKET (KAMERA + OCR NYATA + VERIFIKASI)
 * ============================================================================ */

function ScanPackageView({
  packages,
  onSavePackage,
  onOpenDetail,
  showToast,
}) {
  const [step, setStep] = useState('capture'); // 'capture' | 'ocr' | 'verify'
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [ocrStatus, setOcrStatus] = useState({ stage: '', progress: 0 });
  const [ocrMeta, setOcrMeta] = useState({
    rawText: '',
    confidence: null,
    barcodeDetected: null,
    error: '',
    isManualMode: false,
  });

  // Data foto & formulir verifikasi
  const [receiptPhoto, setReceiptPhoto] = useState(null);
  const [packagePhoto, setPackagePhoto] = useState(null);
  const [form, setForm] = useState({
    tracking_number: '',
    recipient_name: '',
    recipient_address: '',
    recipient_phone: '',
    courier: 'SPX Express',
    marketplace: 'Shopee',
    notes: '',
  });
  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [showRawOcr, setShowRawOcr] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const pkgPhotoInputRef = useRef(null);

  // Hentikan stream kamera saat unmount
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Cek duplikasi nomor resi secara real-time
  const duplicatePackage = useMemo(() => {
    const cleaned = form.tracking_number.trim().toUpperCase();
    if (!cleaned) return null;
    return packages.find(
      (p) => p.tracking_number.trim().toUpperCase() === cleaned
    );
  }, [form.tracking_number, packages]);

  // Mulai kamera belakang live (Android & Desktop)
  const startLiveCamera = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Browser tidak mendukung akses kamera langsung. Gunakan tombol "Ambil Foto (Kamera HP)" atau unggah dari galeri.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err) {
      setCameraError(
        'Izin kamera ditolak atau kamera tidak ditemukan. Anda tetap dapat menggunakan tombol "Ambil Foto (Kamera HP)" atau unggah dari galeri.'
      );
    }
  };

  // Proses gambar resi (dari kamera live, kamera native HP, galeri, atau contoh uji OCR)
  const processReceiptImage = async (source) => {
    stopCamera();
    setStep('ocr');
    setOcrStatus({ stage: 'Memproses dan menyimpan kualitas gambar...', progress: 5 });
    setOcrMeta({
      rawText: '',
      confidence: null,
      barcodeDetected: null,
      error: '',
      isManualMode: false,
    });
    setVerifiedChecked(false);

    try {
      const compressed = await compressImageToDataUrl(source, 1280, 0.84);
      setReceiptPhoto(compressed);

      const ocrResult = await runRealOCR(compressed, (prog) => {
        setOcrStatus(prog);
      });

      setForm({
        tracking_number: ocrResult.tracking_number || '',
        recipient_name: ocrResult.recipient_name || '',
        recipient_address: ocrResult.recipient_address || '',
        recipient_phone: ocrResult.recipient_phone || '',
        courier: ocrResult.courier || 'SPX Express',
        marketplace: ocrResult.marketplace || 'Shopee',
        notes: '',
      });

      setOcrMeta({
        rawText: ocrResult.raw_text || '',
        confidence: ocrResult.confidence,
        barcodeDetected: ocrResult.barcodeDetected,
        error: '',
        isManualMode: false,
      });

      setStep('verify');
    } catch (err) {
      setOcrMeta({
        rawText: '',
        confidence: null,
        barcodeDetected: null,
        error:
          err?.message ||
          'Pembacaan OCR tidak dapat diselesaikan. Silakan lengkapi data secara manual.',
        isManualMode: true,
      });
      setStep('verify');
    }
  };

  const captureFromLiveCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    processReceiptImage(dataUrl);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processReceiptImage(file);
    e.target.value = '';
  };

  const handlePackagePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 1080, 0.78);
      setPackagePhoto(compressed);
      showToast('Foto fisik paket berhasil ditambahkan.', 'success');
    } catch {
      showToast('Gagal memproses foto paket.', 'error');
    }
    e.target.value = '';
  };

  // Uji OCR nyata menggunakan gambar resi sintetis yang baru dirender
  const handleRunTestLabelOCR = () => {
    const randNum = Math.floor(100000000 + Math.random() * 899999999);
    const sampleImg = generateShippingLabelImage({
      trackingNumber: `SPXID05${randNum}`,
      courier: 'SPX Express',
      marketplace: 'Shopee',
      recipientName: 'Arif Rahman Hakim',
      recipientPhone: '0812-7740-9811',
      recipientAddress: 'Jl. Tuparev No. 82, Kedawung, Kab. Cirebon, Jawa Barat 45153',
    });
    processReceiptImage(sampleImg);
  };

  // Masuk langsung ke form input manual
  const handleManualEntry = () => {
    stopCamera();
    setReceiptPhoto(null);
    setPackagePhoto(null);
    setForm({
      tracking_number: '',
      recipient_name: '',
      recipient_address: '',
      recipient_phone: '',
      courier: 'SPX Express',
      marketplace: 'Shopee',
      notes: '',
    });
    setOcrMeta({
      rawText: '',
      confidence: null,
      barcodeDetected: null,
      error: '',
      isManualMode: true,
    });
    setVerifiedChecked(false);
    setStep('verify');
  };

  const handleReset = () => {
    stopCamera();
    setReceiptPhoto(null);
    setPackagePhoto(null);
    setVerifiedChecked(false);
    setStep('capture');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedResi = form.tracking_number.trim().toUpperCase();
    if (!cleanedResi) {
      showToast('Nomor resi wajib diisi sebelum menyimpan.', 'error');
      return;
    }
    if (duplicatePackage) {
      showToast(
        `Nomor resi ${cleanedResi} sudah tercatat sebelumnya. Duplikasi tidak diperbolehkan.`,
        'error'
      );
      return;
    }
    if (!verifiedChecked) {
      showToast('Centang kotak konfirmasi verifikasi hasil pembacaan terlebih dahulu.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const savedPkg = await onSavePackage({
        tracking_number: cleanedResi,
        recipient_name: form.recipient_name.trim() || 'Tanpa Nama Penerima',
        recipient_address: form.recipient_address.trim(),
        recipient_phone: form.recipient_phone.trim(),
        courier: form.courier,
        marketplace: form.marketplace,
        notes: form.notes.trim(),
        receipt_photo: receiptPhoto,
        package_photo: packagePhoto,
      });
      showToast(`Paket ${savedPkg.tracking_number} berhasil dicatat (Siap Drop Off).`, 'success');
      onOpenDetail(savedPkg.id);
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan paket.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header & Indikator Tahapan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Scan Resi & Catat Paket
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Foto label pengiriman pada paket yang sudah selesai dipacking.
          </p>
        </div>

        {/* Stepper Ringkas */}
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <span
            className={`px-2.5 py-1 rounded-md border ${
              step === 'capture'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            1. Foto
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span
            className={`px-2.5 py-1 rounded-md border ${
              step === 'ocr'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            2. OCR
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span
            className={`px-2.5 py-1 rounded-md border ${
              step === 'verify'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            3. Verifikasi
          </span>
        </div>
      </div>

      {/* TAHAP 1: AMBIL FOTO / UNGGAH RESI */}
      {step === 'capture' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {cameraActive ? (
            <div className="p-4 space-y-4">
              <div className="relative bg-slate-950 rounded-lg overflow-hidden aspect-[3/4] sm:aspect-[4/3] max-h-[65vh] mx-auto flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  className="w-full h-full object-cover"
                />
                {/* Bingkai panduan fokus label resi */}
                <div className="pointer-events-none absolute inset-6 sm:inset-10 border-2 border-dashed border-white/80 rounded-md flex items-end justify-center pb-3">
                  <span className="px-2.5 py-1 bg-slate-950/75 text-white text-xs rounded">
                    Posisikan label resi lurus & terang di dalam bingkai
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={captureFromLiveCamera}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                >
                  <Camera className="w-4 h-4" />
                  <span>Ambil Foto Resi</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              {cameraError && (
                <div className="p-3.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Tombol Utama Kamera & Galeri (Nyaman di HP Android) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Input Kamera Native Android (paling stabil di semua HP Android) */}
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 p-6 rounded-lg border-2 border-blue-700 bg-blue-50/40 hover:bg-blue-50 text-blue-900 transition-colors"
                >
                  <div className="w-11 h-11 rounded-full bg-blue-700 text-white flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-semibold">Foto Resi (Kamera HP)</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Buka kamera perangkat & baca otomatis via OCR
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 p-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition-colors"
                >
                  <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-semibold">Unggah dari Galeri</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Pilih foto label pengiriman yang sudah difoto
                    </div>
                  </div>
                </button>
              </div>

              {/* Input tersembunyi */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* Opsi Sekunder */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={startLiveCamera}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    <span>Kamera Langsung di Browser</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunTestLabelOCR}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors"
                    title="Menghasilkan gambar resi uji dan menjalankannya ke Tesseract.js OCR sungguhan"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Uji OCR dengan Contoh Resi</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleManualEntry}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 px-2 py-1"
                >
                  Input Manual Tanpa Scan
                </button>
              </div>

              {/* Tips Singkat Kualitas Scan */}
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-slate-800">
                  Panduan agar hasil pembacaan OCR akurat:
                </div>
                <p>• Pastikan pencahayaan cukup terang dan teks nomor resi tidak buram.</p>
                <p>• Foto label pengiriman dalam posisi tegak lurus dan tidak terpotong.</p>
                <p>• Status paket baru otomatis tercatat sebagai <strong>SIAP DROP OFF</strong> hingga Anda mengonfirmasi penyerahan secara manual.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAHAP 2: PROSES OCR TESSERACT.JS */}
      {step === 'ocr' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center">
            <Loader2 className="w-8 h-8 text-blue-700 animate-spin mb-3" />
            <h2 className="text-base font-semibold text-slate-900">
              Membaca Informasi Label Pengiriman
            </h2>
            <p className="text-sm text-slate-600 mt-1">{ocrStatus.stage}</p>
          </div>

          <div className="max-w-md mx-auto w-full">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div
                className="h-full bg-blue-700 transition-all duration-300"
                style={{ width: `${ocrStatus.progress}%` }}
              />
            </div>
            <div className="mt-1.5 text-right text-xs font-mono text-slate-500">
              {ocrStatus.progress}%
            </div>
          </div>

          {receiptPhoto && (
            <div className="max-w-xs mx-auto border border-slate-200 rounded-md overflow-hidden bg-slate-50">
              <img
                src={receiptPhoto}
                alt="Foto resi sedang dipindai"
                className="w-full max-h-56 object-contain"
              />
            </div>
          )}

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setOcrMeta((m) => ({
                  ...m,
                  isManualMode: true,
                  error: 'Proses OCR dilewati. Silakan isi data resi secara manual.',
                }));
                setStep('verify');
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              Lewati OCR dan isi manual
            </button>
          </div>
        </div>
      )}

      {/* TAHAP 3: VERIFIKASI & KOREKSI DATA */}
      {step === 'verify' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Status Hasil OCR */}
          {ocrMeta.error ? (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">OCR tidak sepenuhnya berhasil</div>
                <div className="mt-0.5">{ocrMeta.error}</div>
              </div>
            </div>
          ) : !ocrMeta.isManualMode ? (
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Pembacaan OCR selesai.</span>{' '}
                  {ocrMeta.confidence !== null && (
                    <span>Tingkat keyakinan teks: {ocrMeta.confidence}%. </span>
                  )}
                  {ocrMeta.barcodeDetected && (
                    <span className="font-mono font-semibold">
                      Barcode terdeteksi: {ocrMeta.barcodeDetected}.{' '}
                    </span>
                  )}
                  Periksa dan koreksi kolom di bawah sebelum menyimpan.
                </div>
              </div>
              {ocrMeta.rawText && (
                <button
                  type="button"
                  onClick={() => setShowRawOcr((v) => !v)}
                  className="text-blue-800 font-medium underline shrink-0 self-start sm:self-center"
                >
                  {showRawOcr ? 'Tutup Teks Mentah' : 'Lihat Teks Mentah OCR'}
                </button>
              )}
            </div>
          ) : null}

          {showRawOcr && ocrMeta.rawText && (
            <div className="bg-slate-900 text-slate-100 rounded-lg p-3.5 text-xs font-mono whitespace-pre-wrap max-h-44 overflow-auto">
              {ocrMeta.rawText}
            </div>
          )}

          {/* Peringatan Duplikasi Resi (Skenario B) */}
          {duplicatePackage && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-300 text-sm text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    Nomor Resi Duplikat Terdeteksi!
                  </div>
                  <p className="text-xs text-red-800 mt-0.5">
                    Resi <span className="font-mono font-semibold">{duplicatePackage.tracking_number}</span>{' '}
                    atas nama <strong>{duplicatePackage.recipient_name}</strong> sudah dicatat pada{' '}
                    {formatDateTime(duplicatePackage.created_at)}. Sistem mencegah pencatatan ganda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenDetail(duplicatePackage.id)}
                className="px-3 py-1.5 text-xs font-medium bg-white text-red-700 border border-red-300 rounded-md hover:bg-red-100 shrink-0"
              >
                Buka Paket Existing
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Kolom Kiri: Pratinjau Dokumentasi Foto */}
            <div className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Foto Label Resi
                </h3>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  Foto Ulang
                </button>
              </div>

              {receiptPhoto ? (
                <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-50">
                  <img
                    src={receiptPhoto}
                    alt="Foto label resi"
                    className="w-full max-h-72 object-contain"
                  />
                </div>
              ) : (
                <div className="border border-dashed border-slate-300 rounded-md p-6 text-center space-y-2">
                  <ImageIcon className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">Belum ada foto resi</p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    Ambil / Unggah Foto Resi
                  </button>
                </div>
              )}

              {/* Foto Paket Opsional */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    Foto Fisik Paket (Opsional)
                  </span>
                  {packagePhoto && (
                    <button
                      type="button"
                      onClick={() => setPackagePhoto(null)}
                      className="text-xs text-red-600 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                {packagePhoto ? (
                  <img
                    src={packagePhoto}
                    alt="Foto paket"
                    className="w-full max-h-40 object-cover rounded border border-slate-200"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => pkgPhotoInputRef.current?.click()}
                    className="w-full py-2 px-3 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 rounded-md flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Tambah Foto Fisik Paket</span>
                  </button>
                )}
                <input
                  ref={pkgPhotoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePackagePhotoUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Kolom Kanan: Form Verifikasi */}
            <div className="md:col-span-7 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Verifikasi Informasi Pengiriman
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Resi <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.tracking_number}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      tracking_number: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="Contoh: SPXID054829103841"
                  className={`w-full px-3 py-2 text-sm font-mono rounded-md border focus:outline-none focus:ring-2 ${
                    duplicatePackage
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/40'
                      : 'border-slate-300 focus:ring-blue-200 focus:border-blue-600'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ekspedisi
                  </label>
                  <select
                    value={form.courier}
                    onChange={(e) => setForm((f) => ({ ...f, courier: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                  >
                    {COURIERS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Marketplace
                  </label>
                  <select
                    value={form.marketplace}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, marketplace: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                  >
                    {MARKETPLACES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Penerima
                  </label>
                  <input
                    type="text"
                    value={form.recipient_name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, recipient_name: e.target.value }))
                    }
                    placeholder="Nama lengkap penerima"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor Telepon (jika ada)
                  </label>
                  <input
                    type="text"
                    value={form.recipient_phone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, recipient_phone: e.target.value }))
                    }
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Tujuan
                </label>
                <textarea
                  rows={3}
                  value={form.recipient_address}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, recipient_address: e.target.value }))
                  }
                  placeholder="Alamat lengkap penerima sesuai label pengiriman"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Packing (Opsional)
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Contoh: Barang pecah belah, 2 dus, dll"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                />
              </div>

              {/* Checkbox wajib verifikasi */}
              <label className="flex items-start gap-2.5 p-3 rounded-md bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedChecked}
                  onChange={(e) => setVerifiedChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  Saya telah memeriksa nomor resi dan data penerima di atas. Paket ini akan disimpan dengan status <strong>SIAP DROP OFF</strong>.
                </span>
              </label>

              {/* Tombol Simpan */}
              <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !verifiedChecked || !!duplicatePackage || !form.tracking_number.trim()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-md transition-colors"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Simpan Paket</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

/* ============================================================================
 * 9. HALAMAN DAFTAR SEMUA PAKET (TABEL DESKTOP & LIST RINGKAS MOBILE)
 * ============================================================================ */

function PackageListView({
  packages,
  initialFilter,
  onOpenDetail,
  onQuickDropOff,
  onNavigate,
}) {
  const [search, setSearch] = useState('');
  const [shipmentFilter, setShipmentFilter] = useState(initialFilter?.shipment || 'ALL');
  const [orderFilter, setOrderFilter] = useState(initialFilter?.order || 'ALL');
  const [courierFilter, setCourierFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (initialFilter?.shipment) setShipmentFilter(initialFilter.shipment);
    if (initialFilter?.order) setOrderFilter(initialFilter.order);
  }, [initialFilter]);

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages
      .filter((pkg) => {
        if (q) {
          const matchResi = pkg.tracking_number.toLowerCase().includes(q);
          const matchName = (pkg.recipient_name || '').toLowerCase().includes(q);
          const matchPhone = (pkg.recipient_phone || '').toLowerCase().includes(q);
          if (!matchResi && !matchName && !matchPhone) return false;
        }
        if (shipmentFilter !== 'ALL' && pkg.shipment_status !== shipmentFilter) {
          return false;
        }
        if (orderFilter !== 'ALL' && pkg.order_status !== orderFilter) {
          return false;
        }
        if (courierFilter !== 'ALL' && pkg.courier !== courierFilter) {
          return false;
        }
        if (dateFilter) {
          const pkgDate = toDateInputValue(pkg.created_at);
          if (pkgDate !== dateFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.created_at) - new Date(a.created_at);
        return sortOrder === 'newest' ? diff : -diff;
      });
  }, [packages, search, shipmentFilter, orderFilter, courierFilter, dateFilter, sortOrder]);

  const activeFilterCount =
    (shipmentFilter !== 'ALL' ? 1 : 0) +
    (orderFilter !== 'ALL' ? 1 : 0) +
    (courierFilter !== 'ALL' ? 1 : 0) +
    (dateFilter ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setShipmentFilter('ALL');
    setOrderFilter('ALL');
    setCourierFilter('ALL');
    setDateFilter('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Semua Paket
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Menampilkan {filteredPackages.length} dari {packages.length} paket tercatat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md w-full sm:w-auto"
        >
          <ScanLine className="w-4 h-4" />
          <span>Scan Resi</span>
        </button>
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor resi atau nama penerima..."
              className="w-full pl-9 pr-8 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                showFilters || activeFilterCount > 0
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 bg-blue-700 text-white rounded-full text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortOrder === 'newest' ? 'Terbaru' : 'Terlama'}</span>
            </button>
          </div>
        </div>

        {/* Panel Filter Lanjutan */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Status Penyerahan
              </label>
              <select
                value={shipmentFilter}
                onChange={(e) => setShipmentFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">Semua Status Drop Off</option>
                <option value={SHIPMENT_STATUS.SIAP_DROP_OFF}>Siap Drop Off</option>
                <option value={SHIPMENT_STATUS.SUDAH_DROP_OFF}>Sudah Drop Off</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Status Pesanan
              </label>
              <select
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">Semua Status Pesanan</option>
                <option value={ORDER_STATUS.AKTIF}>Pesanan Aktif</option>
                <option value={ORDER_STATUS.DIBATALKAN}>Dibatalkan</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Ekspedisi
              </label>
              <select
                value={courierFilter}
                onChange={(e) => setCourierFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">Semua Ekspedisi</option>
                {COURIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Tanggal Pencatatan
              </label>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 rounded-md shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Daftar Paket */}
      {filteredPackages.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800">
            Tidak ada paket yang cocok
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Ubah kata kunci pencarian atau reset filter untuk melihat paket lainnya.
          </p>
          {activeFilterCount > 0 || search ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-md"
            >
              Reset Pencarian & Filter
            </button>
          ) : null}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Tampilan Tabel Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Nomor Resi</th>
                  <th className="py-3 px-4">Penerima</th>
                  <th className="py-3 px-4">Ekspedisi</th>
                  <th className="py-3 px-4">Dicatat</th>
                  <th className="py-3 px-4">Status Penyerahan</th>
                  <th className="py-3 px-4">Status Pesanan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredPackages.map((pkg) => (
                  <tr
                    key={pkg.id}
                    onClick={() => onOpenDetail(pkg.id)}
                    className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                      pkg.order_status === ORDER_STATUS.DIBATALKAN
                        ? 'bg-red-50/20'
                        : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-slate-900">
                          {pkg.tracking_number}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 max-w-[180px] truncate">
                        {pkg.recipient_name}
                      </div>
                      <div className="text-xs text-slate-500">{pkg.marketplace}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {pkg.courier}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {formatDateTime(pkg.created_at)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge type="shipment" value={pkg.shipment_status} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge type="order" value={pkg.order_status} />
                        {pkg.investigation_status !== INVESTIGATION_STATUS.NORMAL && (
                          <StatusBadge
                            type="investigation"
                            value={pkg.investigation_status}
                            size="xs"
                          />
                        )}
                      </div>
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {pkg.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF &&
                      pkg.order_status === ORDER_STATUS.AKTIF ? (
                        <button
                          type="button"
                          onClick={() => onQuickDropOff(pkg)}
                          className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md"
                        >
                          Sudah Drop Off
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenDetail(pkg.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          Detail
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tampilan Daftar Ringkas Mobile */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg.id}
                onClick={() => onOpenDetail(pkg.id)}
                className={`p-4 active:bg-slate-50 cursor-pointer ${
                  pkg.order_status === ORDER_STATUS.DIBATALKAN
                    ? 'border-l-4 border-l-red-600 bg-red-50/20'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {pkg.tracking_number}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 font-medium mt-0.5 truncate">
                      {pkg.recipient_name}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {pkg.courier} • {pkg.marketplace} • {formatDateTime(pkg.created_at)}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <StatusBadge type="shipment" value={pkg.shipment_status} size="xs" />
                    <StatusBadge type="order" value={pkg.order_status} size="xs" />
                    {pkg.investigation_status !== INVESTIGATION_STATUS.NORMAL && (
                      <StatusBadge
                        type="investigation"
                        value={pkg.investigation_status}
                        size="xs"
                      />
                    )}
                  </div>

                  {pkg.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF &&
                    pkg.order_status === ORDER_STATUS.AKTIF && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickDropOff(pkg);
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md"
                      >
                        Sudah Drop Off
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 10. HALAMAN DETAIL PAKET (LENGKAP + AKSI KONTEKSTUAL + CATATAN + RIWAYAT)
 * ============================================================================ */

function PackageDetailView({
  pkg,
  logs,
  notes,
  onBack,
  onConfirmDropOff,
  onMarkCanceled,
  onMarkInvestigate,
  onMarkResolved,
  onUpdatePackage,
  onAddNote,
  onAddPackagePhoto,
  onOpenLightbox,
  showToast,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [newNote, setNewNote] = useState('');
  const [copied, setCopied] = useState(false);
  const pkgPhotoRef = useRef(null);

  useEffect(() => {
    if (pkg) {
      setEditForm({
        tracking_number: pkg.tracking_number,
        recipient_name: pkg.recipient_name,
        recipient_address: pkg.recipient_address,
        recipient_phone: pkg.recipient_phone,
        courier: pkg.courier,
        marketplace: pkg.marketplace,
        notes: pkg.notes || '',
      });
      setIsEditing(false);
    }
  }, [pkg]);

  if (!pkg) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm text-slate-600">Data paket tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 rounded-md"
        >
          Kembali ke Daftar Paket
        </button>
      </div>
    );
  }

  const pkgLogs = [...logs]
    .filter((l) => l.package_id === pkg.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const pkgNotes = [...notes]
    .filter((n) => n.package_id === pkg.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const isCanceled = pkg.order_status === ORDER_STATUS.DIBATALKAN;
  const isDroppedOff = pkg.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF;
  const isInvestigating =
    pkg.investigation_status === INVESTIGATION_STATUS.PERLU_DITELUSURI;
  const isResolved = pkg.investigation_status === INVESTIGATION_STATUS.SELESAI;

  const handleCopyResi = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(pkg.tracking_number).then(() => {
        setCopied(true);
        showToast('Nomor resi disalin ke clipboard.', 'info');
        setTimeout(() => setCopied(false), 1800);
      });
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.tracking_number.trim()) {
      showToast('Nomor resi tidak boleh kosong.', 'error');
      return;
    }
    await onUpdatePackage(pkg.id, {
      ...editForm,
      tracking_number: editForm.tracking_number.trim().toUpperCase(),
    });
    setIsEditing(false);
  };

  const handleSubmitNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    await onAddNote(pkg.id, newNote.trim());
    setNewNote('');
  };

  const handleUploadPkgPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 1080, 0.8);
      await onAddPackagePhoto(pkg.id, compressed);
    } catch {
      showToast('Gagal menyimpan foto paket.', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Bar Navigasi Kembali */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Data</span>
          </button>
        )}
      </div>

      {/* PERINGATAN PEMBATALAN PESANAN (KONDISI 1 & KONDISI 2) */}
      {isCanceled && !isDroppedOff && (
        <div className="p-4 sm:p-5 rounded-lg bg-amber-50 border-2 border-amber-400 flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-bold text-amber-950 tracking-wide">
              PAKET MASIH BERADA DI TOKO
            </div>
            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
              Pesanan ini telah ditandai <strong>DIBATALKAN</strong> sebelum diserahkan kepada ekspedisi.
              Segera pisahkan dan <strong>tahan paket ini</strong> agar tidak ikut diserahkan ke pihak {pkg.courier}.
            </p>
          </div>
        </div>
      )}

      {isCanceled && isDroppedOff && (
        <div className="p-4 sm:p-5 rounded-lg bg-red-50 border-2 border-red-500 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-bold text-red-950 tracking-wide">
              PAKET SUDAH DISERAHKAN KE EKSPEDISI
            </div>
            <p className="text-xs sm:text-sm text-red-900 leading-relaxed">
              Pesanan ini dibatalkan setelah paket dikonfirmasi <strong>SUDAH DROP OFF</strong> pada{' '}
              <span className="font-mono font-semibold">{formatDateTime(pkg.dropped_off_at)}</span>.
              Segera telusuri keberadaan paket dan hubungi pihak <strong>{pkg.courier}</strong> menggunakan bukti foto resi di bawah.
            </p>
          </div>
        </div>
      )}

      {/* Kartu Header Resi & 3 Status Independen + Tombol Aksi Kontekstual */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Nomor Resi
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-mono font-bold text-slate-900 break-all">
                {pkg.tracking_number}
              </h1>
              <button
                type="button"
                onClick={handleCopyResi}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                title="Salin nomor resi"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* 3 Kelompok Status Independen */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Pesanan:</span>
                <StatusBadge type="order" value={pkg.order_status} />
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Penyerahan:</span>
                <StatusBadge type="shipment" value={pkg.shipment_status} />
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Penanganan:</span>
                <StatusBadge
                  type="investigation"
                  value={pkg.investigation_status}
                />
              </div>
            </div>
          </div>

          {/* Tombol Aksi Kontekstual */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Konfirmasi Drop Off — hanya jika masih SIAP DROP OFF dan pesanan AKTIF */}
            {!isDroppedOff && !isCanceled && (
              <button
                type="button"
                onClick={() => onConfirmDropOff(pkg)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
              >
                <Truck className="w-4 h-4" />
                <span>Konfirmasi Sudah Drop Off</span>
              </button>
            )}

            {/* Tandai Dibatalkan — hanya jika status pesanan masih AKTIF */}
            {!isCanceled && (
              <button
                type="button"
                onClick={() => onMarkCanceled(pkg)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors"
              >
                <XCircle className="w-4 h-4" />
                <span>Tandai Dibatalkan</span>
              </button>
            )}

            {/* Tandai Perlu Ditelusuri — jika belum sedang ditelusuri */}
            {!isInvestigating && !isResolved && (isCanceled || isDroppedOff) && (
              <button
                type="button"
                onClick={() => onMarkInvestigate(pkg)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Tandai Perlu Ditelusuri</span>
              </button>
            )}

            {/* Tandai Selesai — muncul jika paket bermasalah (dibatalkan atau sedang ditelusuri) dan belum selesai */}
            {(isCanceled || isInvestigating) && !isResolved && (
              <button
                type="button"
                onClick={() => onMarkResolved(pkg)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Tandai Selesai</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mode Edit Form */}
      {isEditing ? (
        <form
          onSubmit={handleSaveEdit}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Edit Informasi Paket
            </h2>
            <span className="text-xs text-slate-500">
              Riwayat sebelumnya akan tetap tersimpan
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Resi
              </label>
              <input
                type="text"
                required
                value={editForm.tracking_number}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    tracking_number: e.target.value.toUpperCase(),
                  }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Penerima
              </label>
              <input
                type="text"
                value={editForm.recipient_name}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, recipient_name: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ekspedisi
              </label>
              <select
                value={editForm.courier}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, courier: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                {COURIERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Marketplace
              </label>
              <select
                value={editForm.marketplace}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, marketplace: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                {MARKETPLACES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Telepon
              </label>
              <input
                type="text"
                value={editForm.recipient_phone}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, recipient_phone: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan Paket
              </label>
              <input
                type="text"
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, notes: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Tujuan
            </label>
            <textarea
              rows={3}
              value={editForm.recipient_address}
              onChange={(e) =>
                setEditForm((f) => ({
                  ...f,
                  recipient_address: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      ) : (
        /* Grid Informasi Detail */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Kolom Kiri (7 kolom): Info Penerima, Pengiriman, Catatan, Riwayat */}
          <div className="lg:col-span-7 space-y-5">
            {/* Informasi Penerima & Pengiriman */}
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              <div className="p-5 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Informasi Penerima
                </h2>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-start gap-2.5">
                    <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-slate-900">
                        {pkg.recipient_name || '-'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="font-mono text-slate-700">
                      {pkg.recipient_phone || 'Tidak tersedia'}
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="text-slate-700 leading-relaxed">
                      {pkg.recipient_address || 'Alamat belum dicatat'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Informasi Pengiriman
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Ekspedisi</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">{pkg.courier}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Marketplace</dt>
                    <dd className="font-medium text-slate-900 mt-0.5">{pkg.marketplace}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Waktu Dicatat</dt>
                    <dd className="font-mono text-xs text-slate-800 mt-0.5">
                      {formatDateTime(pkg.created_at)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Waktu Konfirmasi Drop Off</dt>
                    <dd className="font-mono text-xs text-slate-800 mt-0.5">
                      {pkg.dropped_off_at
                        ? formatDateTime(pkg.dropped_off_at)
                        : 'Belum diserahkan'}
                    </dd>
                  </div>
                  {pkg.notes && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-slate-500">Catatan Packing</dt>
                      <dd className="text-slate-700 mt-0.5">{pkg.notes}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Catatan Penanganan & Penelusuran */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Catatan Penanganan & Penelusuran
              </h2>

              <form onSubmit={handleSubmitNote} className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_NOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setNewNote(tpl)}
                      className="px-2 py-1 text-[11px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 text-left transition-colors"
                    >
                      + {tpl}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Tulis progres penelusuran, nama admin ekspedisi, atau hasil retur..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={!newNote.trim()}
                    className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-md shrink-0"
                  >
                    Tambah
                  </button>
                </div>
              </form>

              {pkgNotes.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Belum ada catatan penanganan untuk paket ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                  {pkgNotes.map((n) => (
                    <div key={n.id} className="py-2.5">
                      <p className="text-sm text-slate-800">{n.note}</p>
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatDateTime(n.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Riwayat Paket Kronologis */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Riwayat Paket ({pkgLogs.length})
              </h2>

              <div className="space-y-3">
                {pkgLogs.map((log, idx) => (
                  <div key={log.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-slate-400 mt-1.5" />
                      {idx < pkgLogs.length - 1 && (
                        <div className="w-px flex-1 bg-slate-200 my-1" />
                      )}
                    </div>
                    <div className="pb-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {ACTIVITY_LABELS[log.activity_type] || log.activity_type}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {formatDateTime(log.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {log.description}
                      </p>
                      {log.actor && (
                        <span className="text-[11px] text-slate-400">
                          Oleh: {log.actor}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Kolom Kanan (5 kolom): Dokumentasi Foto */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Dokumentasi
              </h2>

              {/* Foto Label Resi */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Foto Label Resi
                  </span>
                  {pkg.receipt_photo && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLightbox(
                          pkg.receipt_photo,
                          `Label Resi — ${pkg.tracking_number}`
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Perbesar</span>
                    </button>
                  )}
                </div>

                {pkg.receipt_photo ? (
                  <div
                    onClick={() =>
                      onOpenLightbox(
                        pkg.receipt_photo,
                        `Label Resi — ${pkg.tracking_number}`
                      )
                    }
                    className="border border-slate-200 rounded-md overflow-hidden bg-slate-50 cursor-zoom-in"
                  >
                    <img
                      src={pkg.receipt_photo}
                      alt={`Resi ${pkg.tracking_number}`}
                      className="w-full max-h-80 object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-6 border border-dashed border-slate-200 rounded-md text-center text-xs text-slate-400">
                    Tidak ada foto label resi tersimpan.
                  </div>
                )}
              </div>

              {/* Foto Fisik Paket */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Foto Fisik Paket
                  </span>
                  <button
                    type="button"
                    onClick={() => pkgPhotoRef.current?.click()}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800"
                  >
                    {pkg.package_photo ? 'Ganti Foto' : '+ Tambah Foto'}
                  </button>
                </div>

                {pkg.package_photo ? (
                  <div
                    onClick={() =>
                      onOpenLightbox(
                        pkg.package_photo,
                        `Foto Paket — ${pkg.tracking_number}`
                      )
                    }
                    className="border border-slate-200 rounded-md overflow-hidden bg-slate-50 cursor-zoom-in"
                  >
                    <img
                      src={pkg.package_photo}
                      alt="Foto fisik paket"
                      className="w-full max-h-60 object-cover"
                    />
                  </div>
                ) : (
                  <div className="p-5 border border-dashed border-slate-200 rounded-md text-center text-xs text-slate-400">
                    Belum ada foto fisik paket.
                  </div>
                )}

                <input
                  ref={pkgPhotoRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleUploadPkgPhoto}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 11. HALAMAN PAKET BERMASALAH (5 KATEGORI + CATATAN PENANGANAN)
 * ============================================================================ */

function ProblemPackagesView({
  packages,
  notes,
  onOpenDetail,
  onMarkResolved,
  onAddNote,
  onQuickDropOff,
}) {
  const [activeCategory, setActiveCategory] = useState('canceled_after');
  const [quickNotePkgId, setQuickNotePkgId] = useState(null);
  const [quickNoteText, setQuickNoteText] = useState('');

  const categories = useMemo(() => {
    const canceledBefore = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.DIBATALKAN &&
        p.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF &&
        p.investigation_status !== INVESTIGATION_STATUS.SELESAI
    );
    const canceledAfter = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.DIBATALKAN &&
        p.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF &&
        p.investigation_status !== INVESTIGATION_STATUS.SELESAI
    );
    const unconfirmedDropOff = packages.filter(
      (p) =>
        p.order_status === ORDER_STATUS.AKTIF &&
        p.shipment_status === SHIPMENT_STATUS.SIAP_DROP_OFF
    );
    const investigating = packages.filter(
      (p) => p.investigation_status === INVESTIGATION_STATUS.PERLU_DITELUSURI
    );
    const resolved = packages.filter(
      (p) => p.investigation_status === INVESTIGATION_STATUS.SELESAI
    );

    return [
      {
        id: 'canceled_after',
        label: 'Dibatalkan, Sudah Drop Off',
        shortLabel: 'Batal (Di Ekspedisi)',
        items: canceledAfter,
        tone: 'red',
        guidance:
          'Prioritas tinggi: Paket sudah diserahkan ke ekspedisi namun pesanan dibatalkan pembeli. Hubungi ekspedisi dan catat progres pencarian.',
      },
      {
        id: 'canceled_before',
        label: 'Dibatalkan, Belum Drop Off',
        shortLabel: 'Batal (Di Toko)',
        items: canceledBefore,
        tone: 'amber',
        guidance:
          'Paket masih berada di toko. Pisahkan paket dari tumpukan pengiriman agar tidak terkirim ke ekspedisi.',
      },
      {
        id: 'unconfirmed',
        label: 'Belum Dikonfirmasi Drop Off',
        shortLabel: 'Belum Drop Off',
        items: unconfirmedDropOff,
        tone: 'slate',
        guidance:
          'Paket sudah selesai dipacking dan tercatat, menunggu konfirmasi manual setelah diserahkan kepada ekspedisi.',
      },
      {
        id: 'investigating',
        label: 'Sedang Ditelusuri',
        shortLabel: 'Ditelusuri',
        items: investigating,
        tone: 'red',
        guidance:
          'Daftar seluruh paket yang berstatus Perlu Ditelusuri. Catat setiap perkembangan komunikasi hingga paket kembali atau tuntas.',
      },
      {
        id: 'resolved',
        label: 'Sudah Selesai Ditangani',
        shortLabel: 'Selesai',
        items: resolved,
        tone: 'blue',
        guidance:
          'Arsip paket bermasalah yang penanganannya telah dikonfirmasi selesai oleh pengguna.',
      },
    ];
  }, [packages]);

  const currentCat =
    categories.find((c) => c.id === activeCategory) || categories[0];

  const handleSaveQuickNote = async (pkgId) => {
    if (!quickNoteText.trim()) return;
    await onAddNote(pkgId, quickNoteText.trim());
    setQuickNoteText('');
    setQuickNotePkgId(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          Paket Bermasalah & Perlu Perhatian
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Pantau pembatalan, penelusuran ke ekspedisi, dan paket yang belum dikonfirmasi drop off.
        </p>
      </div>

      {/* Tab Kategori */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const isActive = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : cat.items.length > 0 && cat.tone === 'red'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {cat.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Informasi Panduan Kategori */}
      <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-xs text-slate-600">
        {currentCat.guidance}
      </div>

      {/* Daftar Paket dalam Kategori */}
      {currentCat.items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800">
            Tidak ada paket pada kategori "{currentCat.label}"
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {currentCat.items.map((pkg) => {
            const pkgNotes = notes
              .filter((n) => n.package_id === pkg.id)
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            const latestNote = pkgNotes[0];

            return (
              <div
                key={pkg.id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div
                    onClick={() => onOpenDetail(pkg.id)}
                    className="cursor-pointer min-w-0 flex-1"
                  >
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900 hover:text-blue-700">
                        {pkg.tracking_number}
                      </span>
                      <StatusBadge type="shipment" value={pkg.shipment_status} size="xs" />
                      <StatusBadge type="order" value={pkg.order_status} size="xs" />
                      {pkg.investigation_status !== INVESTIGATION_STATUS.NORMAL && (
                        <StatusBadge
                          type="investigation"
                          value={pkg.investigation_status}
                          size="xs"
                        />
                      )}
                    </div>

                    <div className="text-xs text-slate-700 font-medium mt-1">
                      {pkg.recipient_name} • {pkg.courier} ({pkg.marketplace})
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Dicatat: {formatDateTime(pkg.created_at)}
                      {pkg.dropped_off_at &&
                        ` • Drop Off: ${formatDateTime(pkg.dropped_off_at)}`}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {currentCat.id === 'unconfirmed' ? (
                      <button
                        type="button"
                        onClick={() => onQuickDropOff(pkg)}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md"
                      >
                        Konfirmasi Drop Off
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickNotePkgId(
                              quickNotePkgId === pkg.id ? null : pkg.id
                            );
                            setQuickNoteText('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md"
                        >
                          + Catatan
                        </button>
                        {pkg.investigation_status !== INVESTIGATION_STATUS.SELESAI && (
                          <button
                            type="button"
                            onClick={() => onMarkResolved(pkg)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                          >
                            Tandai Selesai
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenDetail(pkg.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      Detail
                    </button>
                  </div>
                </div>

                {/* Catatan Terakhir */}
                {latestNote && (
                  <div className="px-3 py-2 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <span className="font-medium text-slate-500">
                      Catatan terakhir ({formatDateTime(latestNote.created_at)}):{' '}
                    </span>
                    {latestNote.note}
                  </div>
                )}

                {/* Form Catatan Cepat */}
                {quickNotePkgId === pkg.id && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_NOTE_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl}
                          type="button"
                          onClick={() => setQuickNoteText(tpl)}
                          className="px-2 py-1 text-[11px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200"
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={quickNoteText}
                        onChange={(e) => setQuickNoteText(e.target.value)}
                        placeholder="Masukkan catatan penanganan..."
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveQuickNote(pkg.id)}
                        disabled={!quickNoteText.trim()}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 disabled:bg-slate-300 rounded-md"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 12. HALAMAN RIWAYAT AKTIVITAS KRONOLOGIS
 * ============================================================================ */

function ActivityHistoryView({ logs, onOpenDetail }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...logs]
      .filter((log) => {
        if (typeFilter !== 'ALL' && log.activity_type !== typeFilter) return false;
        if (q) {
          const m1 = (log.tracking_number || '').toLowerCase().includes(q);
          const m2 = (log.description || '').toLowerCase().includes(q);
          if (!m1 && !m2) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [logs, search, typeFilter]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          Riwayat Aktivitas
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Catatan kronologis permanen seluruh pencatatan, drop off, pembatalan, dan penanganan.
        </p>
      </div>

      {/* Filter Riwayat */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor resi atau keterangan aktivitas..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-600"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
        >
          <option value="ALL">Semua Jenis Aktivitas</option>
          {Object.entries(ACTIVITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Tabel / List Riwayat */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada riwayat aktivitas yang sesuai.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                onClick={() => log.package_id && onOpenDetail(log.package_id)}
                className="p-4 hover:bg-slate-50 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {ACTIVITY_LABELS[log.activity_type] || log.activity_type}
                    </span>
                    {log.tracking_number && (
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {log.tracking_number}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{log.description}</p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between text-[11px] font-mono text-slate-500 shrink-0">
                  <span>{formatDate(log.created_at)}</span>
                  <span>
                    {formatTime(log.created_at)} WIB
                    {log.actor ? ` • ${log.actor}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 13. HALAMAN LAPORAN & EKSPOR CSV
 * ============================================================================ */

function ReportsView({ packages, showToast }) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [preset, setPreset] = useState('all');

  const applyPreset = (p) => {
    setPreset(p);
    const today = new Date();
    if (p === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (p === 'today') {
      const t = toDateInputValue(today);
      setDateFrom(t);
      setDateTo(t);
    } else if (p === '7d') {
      const past = new Date(today.getTime() - 6 * 86400000);
      setDateFrom(toDateInputValue(past));
      setDateTo(toDateInputValue(today));
    } else if (p === '30d') {
      const past = new Date(today.getTime() - 29 * 86400000);
      setDateFrom(toDateInputValue(past));
      setDateTo(toDateInputValue(today));
    }
  };

  const filtered = useMemo(() => {
    return packages.filter((p) => {
      const d = toDateInputValue(p.created_at);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [packages, dateFrom, dateTo]);

  const summary = useMemo(() => {
    const totalPacked = filtered.length;
    const totalDroppedOff = filtered.filter(
      (p) => p.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF
    ).length;
    const totalCanceled = filtered.filter(
      (p) => p.order_status === ORDER_STATUS.DIBATALKAN
    ).length;
    const totalProblem = filtered.filter(
      (p) =>
        p.order_status === ORDER_STATUS.DIBATALKAN ||
        p.investigation_status === INVESTIGATION_STATUS.PERLU_DITELUSURI
    ).length;
    const totalResolved = filtered.filter(
      (p) => p.investigation_status === INVESTIGATION_STATUS.SELESAI
    ).length;

    // Breakdown per ekspedisi
    const byCourier = {};
    filtered.forEach((p) => {
      if (!byCourier[p.courier]) {
        byCourier[p.courier] = {
          courier: p.courier,
          total: 0,
          dropped: 0,
          canceled: 0,
        };
      }
      byCourier[p.courier].total += 1;
      if (p.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF) {
        byCourier[p.courier].dropped += 1;
      }
      if (p.order_status === ORDER_STATUS.DIBATALKAN) {
        byCourier[p.courier].canceled += 1;
      }
    });

    return {
      totalPacked,
      totalDroppedOff,
      totalCanceled,
      totalProblem,
      totalResolved,
      courierRows: Object.values(byCourier).sort((a, b) => b.total - a.total),
    };
  }, [filtered]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      showToast('Tidak ada data paket pada rentang tanggal ini untuk diekspor.', 'warning');
      return;
    }

    const headers = [
      'Nomor Resi',
      'Nama Penerima',
      'Telepon',
      'Alamat',
      'Ekspedisi',
      'Marketplace',
      'Status Pesanan',
      'Status Penyerahan',
      'Status Penanganan',
      'Waktu Dicatat',
      'Waktu Drop Off',
      'Catatan',
    ];

    const escapeCsv = (val) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filtered.map((p) =>
      [
        p.tracking_number,
        p.recipient_name,
        p.recipient_phone,
        p.recipient_address,
        p.courier,
        p.marketplace,
        p.order_status,
        p.shipment_status,
        p.investigation_status,
        p.created_at,
        p.dropped_off_at || '',
        p.notes || '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-paketku-${toDateInputValue(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengekspor ${filtered.length} data paket ke CSV.`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Laporan Pengiriman
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rekapitulasi paket tercatat, drop off, pembatalan, dan ekspor CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md w-full sm:w-auto"
        >
          <Download className="w-4 h-4" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Filter Rentang Tanggal */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Semua Waktu' },
            { id: 'today', label: 'Hari Ini' },
            { id: '7d', label: '7 Hari Terakhir' },
            { id: '30d', label: '30 Hari Terakhir' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => applyPreset(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                preset === item.id
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Dari:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setPreset('custom');
                setDateFrom(e.target.value);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Sampai:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setPreset('custom');
                setDateTo(e.target.value);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Ringkasan Angka Laporan */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-2 sm:grid-cols-5">
        <div className="p-4 col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-500">Total Dipacking</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summary.totalPacked}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-emerald-700">Sudah Drop Off</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summary.totalDroppedOff}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-red-700">Dibatalkan</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summary.totalCanceled}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-amber-700">Bermasalah</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summary.totalProblem}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-blue-700">Selesai Ditangani</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {summary.totalResolved}
          </div>
        </div>
      </div>

      {/* Tabel Breakdown Per Ekspedisi */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Ringkasan per Ekspedisi
          </h2>
        </div>

        {summary.courierRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Belum ada data pada rentang tanggal yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Ekspedisi</th>
                  <th className="py-2.5 px-4 text-right">Total Paket</th>
                  <th className="py-2.5 px-4 text-right">Sudah Drop Off</th>
                  <th className="py-2.5 px-4 text-right">Belum Drop Off</th>
                  <th className="py-2.5 px-4 text-right">Dibatalkan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.courierRows.map((row) => (
                  <tr key={row.courier}>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {row.courier}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                      {row.dropped}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-amber-700 tabular-nums">
                      {row.total - row.dropped}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-red-700 tabular-nums">
                      {row.canceled}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 14. HALAMAN PENGATURAN (OPERATOR, BACKUP & RESTORE)
 * ============================================================================ */

function SettingsView({
  operatorName,
  onSaveOperatorName,
  packages,
  onExportBackup,
  onImportBackup,
  onClearAllData,
}) {
  const [nameInput, setNameInput] = useState(operatorName);
  const restoreInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportBackup(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          Pengaturan & Data Lokal
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola identitas operator serta cadangan penyimpanan lokal (IndexedDB).
        </p>
      </div>

      {/* Identitas Operator */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Identitas Operator Toko
        </h2>
        <p className="text-xs text-slate-500">
          Nama ini akan otomatis dicatat dalam riwayat aktivitas setiap kali Anda mencatat paket atau mengonfirmasi drop off.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 max-w-md">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Contoh: Admin Gudang / Pemilik Toko"
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
          <button
            type="button"
            onClick={() => onSaveOperatorName(nameInput.trim() || 'Admin Toko')}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
          >
            Simpan Nama
          </button>
        </div>
      </div>

      {/* Backup & Restore IndexedDB */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Backup & Restore Database Lokal
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Seluruh data paket, riwayat, catatan, dan foto dokumentasi disimpan secara permanen di penyimpanan IndexedDB browser ini. Lakukan backup berkala ke file JSON untuk keamanan ekstra.
              </p>
            </div>
          </div>
          <div className="text-right text-xs font-mono shrink-0 text-slate-700 font-semibold">
            {packages.length} Paket
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onLoadDemoData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat 9 Paket Data Demo</span>
          </button>

          {demoCount > 0 && (
            <button
              type="button"
              onClick={onDeleteDemoData}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Semua Data Demo ({demoCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Backup & Restore IndexedDB */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Backup & Restore Database Lokal
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Seluruh data paket, riwayat, catatan, dan foto dokumentasi disimpan secara permanen di penyimpanan IndexedDB browser ini. Lakukan backup berkala ke file JSON untuk keamanan ekstra.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup Data (.JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore dari File Backup</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs font-semibold text-red-700">
              Kosongkan Seluruh Data Lokal
            </div>
            <div className="text-[11px] text-slate-500">
              Menghapus seluruh paket, foto, catatan, dan riwayat di perangkat ini. Pastikan Anda sudah membuat backup.
            </div>
          </div>
          <button
            type="button"
            onClick={onClearAllData}
            className="px-3.5 py-2 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-red-300 rounded-md"
          >
            Hapus Semua Data
          </button>
        </div>
      </div>

      {/* Catatan Transparansi Teknis */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600 space-y-1">
        <div className="font-semibold text-slate-800">
          Informasi Teknis PaketKu
        </div>
        <p>• Penyimpanan: IndexedDB (permanen di browser perangkat, mendukung foto beresolusi baik tanpa batas localStorage).</p>
        <p>• Mesin OCR: Tesseract.js (berjalan langsung di perangkat) + native BarcodeDetector API jika didukung browser.</p>
        <p>• Tanpa integrasi API eksternal marketplace atau ekspedisi — 100% kendali operasional mandiri.</p>
      </div>
    </div>
  );
}

/* ============================================================================
 * 15. KOMPONEN UTAMA APP (STATE GLOBAL, NAVIGASI, MODAL KONFIRMASI)
 * ============================================================================ */

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [previousPage, setPreviousPage] = useState('packages');
  const [packageListFilter, setPackageListFilter] = useState(null);

  const [packages, setPackages] = useState([]);
  const [logs, setLogs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [operatorName, setOperatorName] = useState('Admin Toko');
  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [dbError, setDbError] = useState('');

  const [confirmModal, setConfirmModal] = useState({ isOpen: false });
  const [lightbox, setLightbox] = useState({ src: null, title: '' });
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  // Muat seluruh data dari IndexedDB saat aplikasi dibuka
  const refreshAllFromDb = useCallback(async () => {
    const [allPkgs, allLogs, allNotes, savedOp] = await Promise.all([
      dbService.getAll(STORES.PACKAGES),
      dbService.getAll(STORES.LOGS),
      dbService.getAll(STORES.NOTES),
      dbService.getMeta('operator_name'),
    ]);
    setPackages(allPkgs);
    setLogs(allLogs);
    setNotes(allNotes);
    if (savedOp) setOperatorName(savedOp);
    return { allPkgs, allLogs, allNotes };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await dbService.open();
        // Hapus otomatis sisa data demo yang mungkin tersimpan sebelumnya tanpa memengaruhi data asli
        await dbService.deleteDemoData();
        if (mounted) await refreshAllFromDb();
      } catch (err) {
        if (mounted) {
          setDbError(err?.message || 'Gagal menginisialisasi database lokal.');
        }
      } finally {
        if (mounted) setIsLoadingDb(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAllFromDb]);

  // Helper pencatatan log aktivitas
  const recordLog = useCallback(
    async ({ package_id, tracking_number, activity_type, description, is_demo = false }) => {
      const logEntry = {
        id: generateId('log'),
        package_id,
        tracking_number,
        activity_type,
        description,
        actor: operatorName,
        created_at: new Date().toISOString(),
        is_demo,
      };
      await dbService.put(STORES.LOGS, logEntry);
      setLogs((prev) => [logEntry, ...prev]);
      return logEntry;
    },
    [operatorName]
  );

  // Navigasi terpusat
  const handleNavigate = (page, filterOptions = null) => {
    setPackageListFilter(filterOptions);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDetail = (packageId) => {
    if (activePage !== 'detail') {
      setPreviousPage(activePage);
    }
    setSelectedPackageId(packageId);
    setActivePage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Simpan paket baru dari halaman Scan Resi
  const handleSaveNewPackage = async (data) => {
    const now = new Date().toISOString();
    const newPkg = {
      id: generateId('pkg'),
      tracking_number: data.tracking_number,
      recipient_name: data.recipient_name,
      recipient_address: data.recipient_address,
      recipient_phone: data.recipient_phone,
      courier: data.courier,
      marketplace: data.marketplace,
      package_photo: data.package_photo || null,
      receipt_photo: data.receipt_photo || null,
      order_status: ORDER_STATUS.AKTIF,
      shipment_status: SHIPMENT_STATUS.SIAP_DROP_OFF,
      investigation_status: INVESTIGATION_STATUS.NORMAL,
      created_at: now,
      dropped_off_at: null,
      updated_at: now,
      notes: data.notes || '',
      is_demo: false,
    };

    await dbService.put(STORES.PACKAGES, newPkg);
    setPackages((prev) => [newPkg, ...prev]);

    await recordLog({
      package_id: newPkg.id,
      tracking_number: newPkg.tracking_number,
      activity_type: ACTIVITY_TYPES.PAKET_DICATAT,
      description: `Paket ${newPkg.tracking_number} (${newPkg.courier}) selesai dipacking dan dicatat sebagai SIAP DROP OFF.`,
    });

    if (newPkg.receipt_photo || newPkg.package_photo) {
      await recordLog({
        package_id: newPkg.id,
        tracking_number: newPkg.tracking_number,
        activity_type: ACTIVITY_TYPES.FOTO_DISIMPAN,
        description: `Foto dokumentasi label pengiriman berhasil disimpan ke database lokal.`,
      });
    }

    return newPkg;
  };

  // Konfirmasi Drop Off Manual (dengan dialog konfirmasi wajib)
  const requestConfirmDropOff = (pkg) => {
    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Sudah Drop Off',
      description: `Pastikan paket ini (${pkg.tracking_number} — ${pkg.courier}) benar-benar sudah diserahkan kepada pihak ekspedisi.`,
      warningText:
        'Waktu penyerahan akan dicatat secara otomatis dan status paket akan berubah menjadi SUDAH DROP OFF.',
      confirmLabel: 'Ya, sudah diserahkan',
      cancelLabel: 'Batal',
      variant: 'success',
      onConfirm: async () => {
        setConfirmModal({ isOpen: false });
        const now = new Date().toISOString();
        const updated = {
          ...pkg,
          shipment_status: SHIPMENT_STATUS.SUDAH_DROP_OFF,
          dropped_off_at: now,
          updated_at: now,
        };
        await dbService.put(STORES.PACKAGES, updated);
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));

        await recordLog({
          package_id: pkg.id,
          tracking_number: pkg.tracking_number,
          activity_type: ACTIVITY_TYPES.DROP_OFF_DIKONFIRMASI,
          description: `Paket dikonfirmasi SUDAH DROP OFF ke pihak ${pkg.courier}.`,
          is_demo: pkg.is_demo,
        });

        showToast(`Paket ${pkg.tracking_number} dikonfirmasi Sudah Drop Off.`, 'success');
      },
      onCancel: () => setConfirmModal({ isOpen: false }),
    });
  };

  // Tandai Pesanan Dibatalkan (cek Kondisi 1 vs Kondisi 2 tanpa menghapus data)
  const requestMarkCanceled = (pkg) => {
    const isAlreadyDropped =
      pkg.shipment_status === SHIPMENT_STATUS.SUDAH_DROP_OFF;

    setConfirmModal({
      isOpen: true,
      title: 'Tandai Pesanan Dibatalkan',
      description: `Anda akan menandai pesanan untuk resi ${pkg.tracking_number} sebagai DIBATALKAN berdasarkan pemeriksaan marketplace.`,
      warningText: isAlreadyDropped
        ? 'PERINGATAN: Paket ini berstatus SUDAH DROP OFF. Status penyerahan TIDAK akan diubah agar jejak pengiriman tetap akurat, dan paket akan ditandai PERLU DITELUSURI.'
        : 'INFO: Paket ini masih berstatus SIAP DROP OFF (berada di toko). Setelah dibatalkan, segera tahan paket agar tidak diserahkan ke ekspedisi.',
      confirmLabel: 'Ya, Tandai Dibatalkan',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmModal({ isOpen: false });
        const now = new Date().toISOString();
        const updated = {
          ...pkg,
          order_status: ORDER_STATUS.DIBATALKAN,
          // Status penyerahan TIDAK PERNAH diubah mundur
          investigation_status: INVESTIGATION_STATUS.PERLU_DITELUSURI,
          updated_at: now,
        };

        await dbService.put(STORES.PACKAGES, updated);
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));

        await recordLog({
          package_id: pkg.id,
          tracking_number: pkg.tracking_number,
          activity_type: ACTIVITY_TYPES.PESANAN_DIBATALKAN,
          description: isAlreadyDropped
            ? `Pesanan ditandai DIBATALKAN. KONDISI: PAKET SUDAH DISERAHKAN KE EKSPEDISI (${pkg.courier}) — perlu segera ditelusuri.`
            : `Pesanan ditandai DIBATALKAN. KONDISI: PAKET MASIH BERADA DI TOKO — tahan paket.`,
          is_demo: pkg.is_demo,
        });

        showToast(
          isAlreadyDropped
            ? 'PERHATIAN: Paket sudah diserahkan ke ekspedisi! Segera telusuri.'
            : 'PERHATIAN: Paket masih berada di toko. Tahan pengiriman.',
          isAlreadyDropped ? 'error' : 'warning'
        );
      },
      onCancel: () => setConfirmModal({ isOpen: false }),
    });
  };

  // Tandai Perlu Ditelusuri
  const handleMarkInvestigate = async (pkg) => {
    const now = new Date().toISOString();
    const updated = {
      ...pkg,
      investigation_status: INVESTIGATION_STATUS.PERLU_DITELUSURI,
      updated_at: now,
    };
    await dbService.put(STORES.PACKAGES, updated);
    setPackages((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));

    await recordLog({
      package_id: pkg.id,
      tracking_number: pkg.tracking_number,
      activity_type: ACTIVITY_TYPES.PAKET_DITELUSURI,
      description: `Paket ditandai sebagai PERLU DITELUSURI.`,
      is_demo: pkg.is_demo,
    });

    showToast(`Paket ${pkg.tracking_number} masuk daftar Perlu Ditelusuri.`, 'warning');
  };

  // Tandai Masalah Selesai (wajib konfirmasi)
  const requestMarkResolved = (pkg) => {
    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Masalah Selesai',
      description: `Apakah penanganan untuk paket ${pkg.tracking_number} sudah benar-benar tuntas (misalnya paket sudah ditahan atau diterima kembali)?`,
      confirmLabel: 'Ya, Tandai Selesai',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: async () => {
        setConfirmModal({ isOpen: false });
        const now = new Date().toISOString();
        const updated = {
          ...pkg,
          investigation_status: INVESTIGATION_STATUS.SELESAI,
          updated_at: now,
        };
        await dbService.put(STORES.PACKAGES, updated);
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? updated : p)));

        await recordLog({
          package_id: pkg.id,
          tracking_number: pkg.tracking_number,
          activity_type: ACTIVITY_TYPES.MASALAH_DISELESAIKAN,
          description: `Penanganan masalah untuk paket ${pkg.tracking_number} dikonfirmasi SELESAI.`,
          is_demo: pkg.is_demo,
        });

        showToast(`Paket ${pkg.tracking_number} ditandai selesai ditangani.`, 'success');
      },
      onCancel: () => setConfirmModal({ isOpen: false }),
    });
  };

  // Edit data paket (riwayat lama tetap terjaga — Skenario F)
  const handleUpdatePackage = async (pkgId, patch) => {
    const existing = packages.find((p) => p.id === pkgId);
    if (!existing) return;

    // Cek jika nomor resi diubah menjadi duplikat paket lain
    const duplicate = packages.find(
      (p) =>
        p.id !== pkgId &&
        p.tracking_number.trim().toUpperCase() ===
          patch.tracking_number.trim().toUpperCase()
    );
    if (duplicate) {
      showToast('Nomor resi baru sudah digunakan oleh paket lain.', 'error');
      return;
    }

    const updated = {
      ...existing,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    await dbService.put(STORES.PACKAGES, updated);
    setPackages((prev) => prev.map((p) => (p.id === pkgId ? updated : p)));

    await recordLog({
      package_id: pkgId,
      tracking_number: updated.tracking_number,
      activity_type: ACTIVITY_TYPES.DATA_DIPERBARUI,
      description: `Informasi paket diperbarui (Penerima: ${updated.recipient_name}, Ekspedisi: ${updated.courier}).`,
      is_demo: updated.is_demo,
    });

    showToast('Perubahan data paket berhasil disimpan.', 'success');
  };

  // Tambah foto fisik paket di halaman detail
  const handleAddPackagePhoto = async (pkgId, photoDataUrl) => {
    const existing = packages.find((p) => p.id === pkgId);
    if (!existing) return;
    const updated = {
      ...existing,
      package_photo: photoDataUrl,
      updated_at: new Date().toISOString(),
    };
    await dbService.put(STORES.PACKAGES, updated);
    setPackages((prev) => prev.map((p) => (p.id === pkgId ? updated : p)));

    await recordLog({
      package_id: pkgId,
      tracking_number: updated.tracking_number,
      activity_type: ACTIVITY_TYPES.FOTO_DISIMPAN,
      description: `Foto fisik paket ditambahkan sebagai dokumentasi.`,
      is_demo: updated.is_demo,
    });

    showToast('Foto fisik paket berhasil disimpan.', 'success');
  };

  // Tambah catatan penanganan
  const handleAddNote = async (pkgId, noteText) => {
    const pkg = packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const newNoteObj = {
      id: generateId('note'),
      package_id: pkgId,
      note: noteText,
      created_at: new Date().toISOString(),
      is_demo: pkg.is_demo,
    };
    await dbService.put(STORES.NOTES, newNoteObj);
    setNotes((prev) => [newNoteObj, ...prev]);

    await recordLog({
      package_id: pkgId,
      tracking_number: pkg.tracking_number,
      activity_type: ACTIVITY_TYPES.CATATAN_DITAMBAHKAN,
      description: `Catatan penanganan: "${noteText}"`,
      is_demo: pkg.is_demo,
    });

    showToast('Catatan penanganan tersimpan.', 'success');
  };

  // Pengaturan: Nama Operator
  const handleSaveOperatorName = async (name) => {
    await dbService.setMeta('operator_name', name);
    setOperatorName(name);
    showToast(`Nama operator diperbarui menjadi "${name}".`, 'success');
  };

  // Pengaturan: Backup JSON Lengkap (Skenario H)
  const handleExportBackup = async () => {
    try {
      const [allPkgs, allLogs, allNotes] = await Promise.all([
        dbService.getAll(STORES.PACKAGES),
        dbService.getAll(STORES.LOGS),
        dbService.getAll(STORES.NOTES),
      ]);
      const payload = {
        app: 'PaketKu',
        version: 1,
        exported_at: new Date().toISOString(),
        operator_name: operatorName,
        data: {
          packages: allPkgs,
          package_logs: allLogs,
          package_notes: allNotes,
        },
      };
      const blob = new Blob([JSON.stringify(payload)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paketku-backup-${toDateInputValue(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(
        `Backup berhasil diunduh (${allPkgs.length} paket, ${allLogs.length} riwayat).`,
        'success'
      );
    } catch {
      showToast('Gagal membuat file backup.', 'error');
    }
  };

  // Pengaturan: Restore JSON (Skenario H)
  const handleImportBackup = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (
          !parsed ||
          parsed.app !== 'PaketKu' ||
          !parsed.data ||
          !Array.isArray(parsed.data.packages)
        ) {
          showToast('Format file backup PaketKu tidak valid.', 'error');
          return;
        }

        const pkgCount = parsed.data.packages.length;
        const logCount = parsed.data.package_logs?.length || 0;
        const noteCount = parsed.data.package_notes?.length || 0;

        setConfirmModal({
          isOpen: true,
          title: 'Konfirmasi Restore Data',
          description: `File backup berisi ${pkgCount} paket, ${logCount} riwayat aktivitas, dan ${noteCount} catatan. Data ini akan dipulihkan ke penyimpanan lokal Anda.`,
          confirmLabel: 'Ya, Restore Data',
          cancelLabel: 'Batal',
          variant: 'primary',
          onConfirm: async () => {
            setConfirmModal({ isOpen: false });
            await Promise.all([
              dbService.putMany(STORES.PACKAGES, parsed.data.packages || []),
              dbService.putMany(STORES.LOGS, parsed.data.package_logs || []),
              dbService.putMany(STORES.NOTES, parsed.data.package_notes || []),
            ]);
            if (parsed.operator_name) {
              await dbService.setMeta('operator_name', parsed.operator_name);
            }
            await refreshAllFromDb();
            showToast(
              `Restore selesai: ${pkgCount} paket berhasil dipulihkan.`,
              'success'
            );
          },
          onCancel: () => setConfirmModal({ isOpen: false }),
        });
      } catch {
        showToast('Gagal membaca file JSON backup.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Pengaturan: Hapus Semua Data (untuk reset / uji Skenario H)
  const handleClearAllData = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Seluruh Data Lokal?',
      description:
        'Tindakan ini akan menghapus SELURUH data paket, foto dokumentasi, catatan, dan riwayat dari perangkat ini.',
      warningText:
        'Pastikan Anda sudah mengunduh file Backup (.JSON) jika ingin memulihkan data kembali nanti.',
      confirmLabel: 'Ya, Hapus Semua',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmModal({ isOpen: false });
        await dbService.clearAllOperationalData();
        await refreshAllFromDb();
        showToast('Seluruh data lokal berhasil dikosongkan.', 'info');
      },
      onCancel: () => setConfirmModal({ isOpen: false }),
    });
  };

  // Hitung badge masalah aktif di navigasi
  const urgentProblemCount = useMemo(() => {
    return packages.filter(
      (p) =>
        (p.order_status === ORDER_STATUS.DIBATALKAN ||
          p.investigation_status === INVESTIGATION_STATUS.PERLU_DITELUSURI) &&
        p.investigation_status !== INVESTIGATION_STATUS.SELESAI
    ).length;
  }, [packages]);

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) || null,
    [packages, selectedPackageId]
  );

  // Definisi 7 Navigasi Utama
  const desktopNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'packages', label: 'Semua Paket', icon: Package },
    { id: 'scan', label: 'Scan Resi', icon: ScanLine },
    {
      id: 'problems',
      label: 'Paket Bermasalah',
      icon: AlertTriangle,
      badge: urgentProblemCount,
    },
    { id: 'history', label: 'Riwayat', icon: History },
    { id: 'reports', label: 'Laporan', icon: FileBarChart2 },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  // 5 Menu Bottom Navigation Mobile
  const mobileBottomNav = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'packages', label: 'Paket', icon: Package },
    { id: 'scan', label: 'Scan', icon: ScanLine, primary: true },
    {
      id: 'problems',
      label: 'Masalah',
      icon: AlertTriangle,
      badge: urgentProblemCount,
    },
    { id: 'history', label: 'Riwayat', icon: History },
  ];

  if (isLoadingDb) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="w-7 h-7 animate-spin text-blue-700" />
          <div className="text-sm font-medium">Memuat penyimpanan lokal PaketKu...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans antialiased">
      {/* ================================================================
       * SIDEBAR DESKTOP (lg ke atas)
       * ================================================================ */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:w-60 bg-white border-r border-slate-200 z-30">
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-8 h-8 rounded-md bg-slate-900 text-white flex items-center justify-center">
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900">
              PaketKu
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              Shipment Control System
            </div>
          </div>
        </div>

        {/* Menu Navigasi */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id ||
              (activePage === 'detail' && previousPage === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : item.id === 'scan'
                    ? 'text-blue-700 hover:bg-blue-50'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[11px] font-mono rounded-full ${
                      isActive
                        ? 'bg-red-500 text-white'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Operator */}
        <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
          <div className="font-medium text-slate-800 truncate">{operatorName}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Penyimpanan Lokal Aktif
          </div>
        </div>
      </aside>

      {/* ================================================================
       * TOP BAR MOBILE (< lg)
       * ================================================================ */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2"
        >
          <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center">
            <Package className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900">
            PaketKu
          </span>
        </button>

        {/* Navigasi Tambahan Mobile: Laporan & Pengaturan */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleNavigate('reports')}
            className={`p-2 rounded-md text-xs font-medium flex items-center gap-1 ${
              activePage === 'reports'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            aria-label="Laporan"
          >
            <FileBarChart2 className="w-4 h-4" />
            <span className="hidden xs:inline">Laporan</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className={`p-2 rounded-md text-xs font-medium flex items-center gap-1 ${
              activePage === 'settings'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            aria-label="Pengaturan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ================================================================
       * AREA KONTEN UTAMA
       * ================================================================ */}
      <main className="lg:pl-60 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          {dbError && (
            <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {dbError}
            </div>
          )}

          {activePage === 'dashboard' && (
            <DashboardView
              packages={packages}
              logs={logs}
              onNavigate={handleNavigate}
              onOpenDetail={handleOpenDetail}
              onQuickDropOff={requestConfirmDropOff}
            />
          )}

          {activePage === 'packages' && (
            <PackageListView
              packages={packages}
              initialFilter={packageListFilter}
              onOpenDetail={handleOpenDetail}
              onQuickDropOff={requestConfirmDropOff}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'scan' && (
            <ScanPackageView
              packages={packages}
              onSavePackage={handleSaveNewPackage}
              onOpenDetail={handleOpenDetail}
              showToast={showToast}
            />
          )}

          {activePage === 'detail' && (
            <PackageDetailView
              pkg={selectedPackage}
              logs={logs}
              notes={notes}
              onBack={() => handleNavigate(previousPage || 'packages')}
              onConfirmDropOff={requestConfirmDropOff}
              onMarkCanceled={requestMarkCanceled}
              onMarkInvestigate={handleMarkInvestigate}
              onMarkResolved={requestMarkResolved}
              onUpdatePackage={handleUpdatePackage}
              onAddNote={handleAddNote}
              onAddPackagePhoto={handleAddPackagePhoto}
              onOpenLightbox={(src, title) => setLightbox({ src, title })}
              showToast={showToast}
            />
          )}

          {activePage === 'problems' && (
            <ProblemPackagesView
              packages={packages}
              notes={notes}
              onOpenDetail={handleOpenDetail}
              onMarkResolved={requestMarkResolved}
              onAddNote={handleAddNote}
              onQuickDropOff={requestConfirmDropOff}
            />
          )}

          {activePage === 'history' && (
            <ActivityHistoryView
              logs={logs}
              onOpenDetail={handleOpenDetail}
            />
          )}

          {activePage === 'reports' && (
            <ReportsView packages={packages} showToast={showToast} />
          )}

          {activePage === 'settings' && (
            <SettingsView
              operatorName={operatorName}
              onSaveOperatorName={handleSaveOperatorName}
              packages={packages}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearAllData={handleClearAllData}
            />
          )}
        </div>
      </main>

      {/* ================================================================
       * BOTTOM NAVIGATION MOBILE (< lg)
       * ================================================================ */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 pb-safe">
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.id ||
              (activePage === 'detail' && previousPage === item.id);

            if (item.primary) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className="flex flex-col items-center justify-center gap-0.5"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                      isActive
                        ? 'bg-blue-800 text-white'
                        : 'bg-blue-700 text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 ${
                  isActive ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal Konfirmasi, Lightbox Foto & Toast */}
      <ConfirmModal {...confirmModal} />
      <ImageLightbox
        src={lightbox.src}
        title={lightbox.title}
        onClose={() => setLightbox({ src: null, title: '' })}
      />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
```