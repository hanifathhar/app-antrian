import Link from "next/link";
import { Monitor, UserCheck, ShieldCheck, Activity } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between p-6 md:p-12">
      <header className="flex items-center justify-between border-b border-slate-800 pb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-xl shadow-lg">
            +
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Queue SIMRS</h1>
            <p className="text-xs text-slate-400">UPT RSUD Pintu Padang (RSUD Tapanuli Selatan)</p>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs bg-slate-800/80 px-3 py-1.5 rounded-full border border-slate-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-slate-300">Sistem Aktif (v1.1.0)</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto my-auto w-full py-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-3 bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            Aplikasi Pemanggilan Antrian Loket
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm md:text-base">
            Sistem pemanggilan antrian loket pendaftaran terintegrasi langsung dengan database SIMRS secara aman, real-time, dan andal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/dashboard"
            className="group p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 hover:border-blue-500/80 hover:bg-slate-800 transition duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1 group-hover:text-blue-400 transition">
                Dashboard Operator
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Antarmuka pemanggilan antrian bagi petugas loket pendaftaran dan customer service.
              </p>
            </div>
            <div className="mt-6 text-xs text-blue-400 font-semibold flex items-center">
              Masuk Loket &rarr;
            </div>
          </Link>

          <Link
            href="/display/TV-1"
            className="group p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 hover:border-amber-500/80 hover:bg-slate-800 transition duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <Monitor className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1 group-hover:text-amber-400 transition">
                Display Layar TV
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tampilan 16:9 monitor ruang tunggu dengan video edukasi 70% dan panel antrian 30%.
              </p>
            </div>
            <div className="mt-6 text-xs text-amber-400 font-semibold flex items-center">
              Buka Layar TV &rarr;
            </div>
          </Link>

          <Link
            href="/admin"
            className="group p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 hover:border-emerald-500/80 hover:bg-slate-800 transition duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1 group-hover:text-emerald-400 transition">
                Administrasi & Audit
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Manajemen akun, konfigurasi loket, riwayat pemanggilan, dan pengaturan audio/video.
              </p>
            </div>
            <div className="mt-6 text-xs text-emerald-400 font-semibold flex items-center">
              Kelola Sistem &rarr;
            </div>
          </Link>
        </div>
      </main>

      <footer className="border-t border-slate-800 pt-6 text-center text-xs text-slate-500 flex flex-col md:flex-row items-center justify-between">
        <div>&copy; 2026 UPT RSUD Pintu Padang. Hak Cipta Dilindungi.</div>
        <div className="flex items-center space-x-4 mt-2 md:mt-0">
          <Link href="/api/health" className="hover:text-slate-300 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5" /> API Health Check
          </Link>
        </div>
      </footer>
    </div>
  );
}

