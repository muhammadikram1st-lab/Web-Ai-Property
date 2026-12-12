import React from 'react';
import { GraduationCap, Code2, Database } from 'lucide-react';

export default function AboutTab({ isNight = false }) {
  const cardCls = isNight
    ? 'bg-slate-900/75 border-slate-800 text-slate-200'
    : 'bg-white border-violet-200/80 text-slate-900 shadow-xs';

  return (
    <div className="space-y-10 py-6 max-w-4xl mx-auto">
      <div className="text-center space-y-3">
        <img
          src="/logo.png"
          alt="AI Property Jakarta Logo"
          className="w-20 h-20 mx-auto object-contain drop-shadow-md"
        />
        <h1 className={`text-3xl font-extrabold tracking-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
          Tentang Pengembang &amp; Proyek
        </h1>
        <p className={`text-sm max-w-xl mx-auto ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
          Pengembangan Platform Smart Web Interaktif Prediksi Valuasi Rumah di Jakarta Menggunakan Algoritma Machine Learning, 3D Digital Twin, dan Analisis Geospasial.
        </p>
      </div>

      {/* Developer Profile Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Muhammad Ikram */}
        <div className={`rounded-3xl p-6 sm:p-7 border space-y-4 transition-colors ${cardCls}`}>
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-700 to-purple-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-violet-600/25">
            MI
          </div>
          <div>
            <h2 className={`text-lg font-bold ${isNight ? 'text-white' : 'text-slate-900'}`}>Muhammad Ikram</h2>
            <p className={`text-xs font-mono font-semibold ${isNight ? 'text-violet-400' : 'text-violet-700'}`}>
              NIM: 41523010113
            </p>
          </div>
          <div className={`space-y-2 text-xs ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-violet-500" />
              <span>Data Engineer &amp; Spatial Feature Engineer</span>
            </div>
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-violet-500" />
              <span>AI Developer (XGBoost Regressor &amp; TreeSHAP)</span>
            </div>
          </div>
          <p
            className={`text-xs leading-relaxed pt-2 border-t ${
              isNight ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-100'
            }`}
          >
            Bertanggung jawab atas pipeline pengumpulan dataset pasar DKI Jakarta, rekayasa fitur spasial mikro, dan pengembangan model regresi XGBoost penentu nilai wajar properti.
          </p>
        </div>

        {/* Kia Restu Nugraha */}
        <div className={`rounded-3xl p-6 sm:p-7 border space-y-4 transition-colors ${cardCls}`}>
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-700 to-violet-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-indigo-600/25">
            KR
          </div>
          <div>
            <h2 className={`text-lg font-bold ${isNight ? 'text-white' : 'text-slate-900'}`}>Kia Restu Nugraha</h2>
            <p className={`text-xs font-mono font-semibold ${isNight ? 'text-indigo-400' : 'text-indigo-700'}`}>
              NIM: 41523010117
            </p>
          </div>
          <div className={`space-y-2 text-xs ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-500" />
              <span>Fullstack Web &amp; 3D Interactive Developer (Laravel 11, React &amp; Three.js)</span>
            </div>
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-500" />
              <span>AI Developer (Model Klasifikasi Risiko &amp; KPR)</span>
            </div>
          </div>
          <p
            className={`text-xs leading-relaxed pt-2 border-t ${
              isNight ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-100'
            }`}
          >
            Bertanggung jawab atas arsitektur web interaktif 3D decoupled fullstack, integrasi API pembanding pasar, dan pengembangan fitur analisis kelayakan.
          </p>
        </div>
      </div>

      {/* Capstone Info Box */}
      <div
        className={`p-6 rounded-3xl border space-y-3 text-xs transition-colors ${
          isNight
            ? 'bg-violet-950/25 border-violet-500/30 text-slate-300'
            : 'bg-violet-50/60 border-violet-200 text-slate-600'
        }`}
      >
        <div
          className={`flex items-center gap-2 font-bold text-sm ${
            isNight ? 'text-violet-300' : 'text-violet-950'
          }`}
        >
          <GraduationCap className={`w-4 h-4 ${isNight ? 'text-violet-400' : 'text-violet-700'}`} />
          <span>Konteks Proyek Capstone (2026/2027)</span>
        </div>
        <p className="leading-relaxed">
          Proyek ini dirancang sebagai tugas akhir Capstone Project dengan pendekatan Interactive 3D &amp; Machine Learning Geospasial. Seluruh estimasi yang dikeluarkan sistem merupakan hasil kalkulasi komputasi statistik sebagai opini pembanding (second opinion), bukan dokumen penaksiran legal Kantor Jasa Penilai Publik (KJPP).
        </p>
      </div>
    </div>
  );
}
