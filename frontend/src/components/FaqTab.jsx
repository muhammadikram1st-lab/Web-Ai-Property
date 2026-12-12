import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

export default function FaqTab({ isNight = false }) {
  const [openIdx, setOpenIdx] = useState(0);

  const faqs = [
    {
      q: 'Bagaimana cara menggunakan tampilan Rumah 3D?',
      a: 'Anda dapat memutar rumah 360° dengan klik-tahan & geser, zoom menggunakan scroll, mengganti suasana Siang/Malam, serta mengklik langsung bagian atap/lantai, garasi mobil, jalan depan, listrik, atau sertifikat untuk mengubah spesifikasi rumah secara interaktif.',
    },
    {
      q: 'Dari mana asal data harga rumah & pembandingnya?',
      a: 'Data diambil dari ribuan iklan rumah riil di seluruh 5 Kota Administrasi DKI Jakarta (Jakarta Selatan, Pusat, Barat, Timur, dan Utara) yang telah dibersihkan, lengkap dengan lokasi peta, spesifikasi bangunan, serta 11.267 titik fasilitas kota.',
    },
    {
      q: 'Apa arti status Harga Wajar, Di Atas Pasaran, dan Di Bawah Pasaran?',
      a: 'Status ini membandingkan harga penawaran penjual terhadap estimasi nilai wajar pasar di lokasi tersebut:\n• Harga Wajar: Harga penawaran masih berada dalam batas wajar pasar (±15%).\n• Di Atas Pasaran: Harga penawaran lebih dari 15% di atas estimasi pasar.\n• Di Bawah Pasaran: Harga penawaran lebih dari 15% di bawah pasaran sekitar (peluang menarik, tetap cek kondisi fisik & legalitas).',
    },
    {
      q: 'Bagaimana sistem menjelaskan alasan naik-turunnya harga rumah?',
      a: 'Sistem menghitung kontribusi masing-masing faktor (seperti luas tanah & bangunan, jumlah lantai, kapasitas garasi, pasaran lingkungan, serta jarak ke transportasi & fasilitas umum) sehingga Anda bisa melihat langsung faktor mana yang menambah atau mengurangi nilai rumah dalam Rupiah.',
    },
    {
      q: 'Apakah saya bisa langsung menguji harga rumah nyata dari daftar pembanding?',
      a: 'Ya! Klik tombol "Simulasikan di Kalkulator 3D" pada kartu rumah mana pun di halaman Data Pasar maupun daftar Properti Pembanding, maka ukuran rumah, jumlah lantai, lokasi peta, dan harga tawarnya akan otomatis terisi ke kalkulator.',
    },
  ];

  return (
    <div className="space-y-8 py-6 max-w-3xl mx-auto">
      <div className="text-center space-y-2">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isNight ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30' : 'bg-violet-100 text-violet-900'
          }`}
        >
          <HelpCircle className={`w-3.5 h-3.5 ${isNight ? 'text-violet-400' : 'text-violet-700'}`} />
          <span>Pusat Bantuan &amp; FAQ</span>
        </div>
        <h1 className={`text-3xl font-extrabold tracking-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
          Pertanyaan yang Sering Diajukan
        </h1>
        <p className={`text-sm ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
          Panduan singkat cara memakai simulasi rumah 3D, membaca estimasi harga wajar, dan melihat rumah pembanding.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border overflow-hidden transition-all ${
                isNight
                  ? 'bg-slate-900/75 border-slate-800'
                  : 'bg-white border-violet-100 shadow-2xs'
              }`}
            >
              <button
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className={`w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm transition-colors cursor-pointer ${
                  isNight ? 'text-white hover:text-violet-400' : 'text-slate-900 hover:text-violet-700'
                }`}
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-violet-500' : 'text-slate-400'
                  }`}
                />
              </button>

              {isOpen && (
                <div
                  className={`px-5 pb-5 text-xs leading-relaxed border-t pt-3 whitespace-pre-line ${
                    isNight ? 'text-slate-300 border-slate-800' : 'text-slate-600 border-slate-100'
                  }`}
                >
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
