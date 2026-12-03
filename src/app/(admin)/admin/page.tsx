"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Monitor,
  Settings,
  FileText,
  Plus,
  Save,
  Download,
  ArrowLeft,
  CheckCircle,
  Clock,
  ShieldCheck,
  Megaphone,
  Upload,
  Video,
  Link2,
} from "lucide-react";

type AdminTab = "overview" | "users" | "counters" | "devices" | "settings" | "reports";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Data States
  const [users, setUsers] = useState<any[]>([]);
  const [counters, setCounters] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [reportData, setReportData] = useState<any>(null);

  // Form States
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newRole, setNewRole] = useState("OPERATOR");

  const [newCounterCode, setNewCounterCode] = useState("");
  const [newCounterName, setNewCounterName] = useState("");
  const [newCounterType, setNewCounterType] = useState("Loket");

  const [newDeviceCode, setNewDeviceCode] = useState("");
  const [newDeviceName, setNewDeviceName] = useState("");
  const [newCounterScope, setNewCounterScope] = useState("*");

  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);

  // Video Upload State
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadData = useCallback(async () => {
    try {
      const [uRes, cRes, dRes, sRes, rRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/counters"),
        fetch("/api/admin/devices"),
        fetch("/api/admin/settings"),
        fetch(`/api/admin/reports?startDate=${startDate}&endDate=${endDate}`),
      ]);

      if (uRes.ok) {
        const json = await uRes.json();
        if (json.success) setUsers(json.data);
      }
      if (cRes.ok) {
        const json = await cRes.json();
        if (json.success) setCounters(json.data);
      }
      if (dRes.ok) {
        const json = await dRes.json();
        if (json.success) setDevices(json.data);
      }
      if (sRes.ok) {
        const json = await sRes.json();
        if (json.success) setSettings(json.data);
      }
      if (rRes.ok) {
        const json = await rRes.json();
        if (json.success) setReportData(json.data);
      }
    } catch (err) {
      console.error("[LOAD_ADMIN_ERROR]", err);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername,
          password: newPassword,
          fullName: newFullName,
          role: newRole,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Gagal membuat user");

      showToast(`Pengguna "${newFullName}" berhasil didaftarkan.`);
      setNewUsername("");
      setNewPassword("");
      setNewFullName("");
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal membuat user");
    }
  };

  const handleCreateCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/counters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counterCode: newCounterCode,
          counterName: newCounterName,
          queueType: newCounterType,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Gagal membuat loket");

      showToast(`Loket "${newCounterName}" berhasil ditambahkan.`);
      setNewCounterCode("");
      setNewCounterName("");
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal membuat loket");
    }
  };

  const handleCreateDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceCode: newDeviceCode,
          displayName: newDeviceName,
          counterScope: newCounterScope,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Gagal mendaftarkan display");

      showToast(`Perangkat "${newDeviceName}" berhasil didaftarkan.`);
      setNewDeviceCode("");
      setNewDeviceName("");
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal membuat device");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Gagal menyimpan pengaturan");

      showToast("Pengaturan aplikasi berhasil disimpan.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menyimpan pengaturan");
    }
  };

  const handleUploadVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      alert("Pilih berkas video terlebih dahulu (MP4, WebM, atau OGG).");
      return;
    }

    try {
      setIsUploadingVideo(true);
      const formData = new FormData();
      formData.append("video", videoFile);

      const res = await fetch("/api/admin/upload-video", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Gagal mengunggah video");

      showToast("Video lokal berhasil diunggah dan diterapkan ke Layar TV!");
      setSettings((prev) => ({
        ...prev,
        videoUrl: json.data.url,
        videoType: "UPLOAD",
      }));
      setVideoFile(null);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah video");
    } finally {
      setIsUploadingVideo(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-800 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="bg-[#0c2340] text-white px-8 py-4 flex items-center justify-between border-b border-slate-800 shadow-md">
        <div className="flex items-center space-x-4">
          <Link
            href="/dashboard"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
            title="Kembali ke Dashboard Operator"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-xl text-white">
              +
            </div>
            <div>
              <h1 className="font-extrabold text-lg text-white leading-tight">
                Konsol Administrasi &amp; Audit
              </h1>
              <p className="text-xs text-sky-200">UPT RSUD Pintu Padang &mdash; Queue SIMRS</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs font-bold">
          <Link
            href="/dashboard"
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            Dashboard Operator
          </Link>
          <Link
            href="/display/TV-1"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black transition"
          >
            Layar TV
          </Link>
        </div>
      </header>

      {/* Toast Banner */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl font-black text-xs shadow-xl animate-in fade-in duration-150 flex items-center space-x-2">
          <CheckCircle className="w-4 h-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 flex max-w-7xl mx-auto w-full p-8 gap-8 items-start">
        {/* Navigation Tabs (Sidebar Tab) */}
        <nav className="w-64 bg-white rounded-2xl border border-slate-200/80 p-3 shadow-sm space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "overview"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
            <span>Ringkasan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "users"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Manajemen Pengguna</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("counters")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "counters"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Megaphone className="w-5 h-5" />
            <span>Manajemen Loket</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("devices")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "devices"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Monitor className="w-5 h-5" />
            <span>Perangkat Display TV</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "settings"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Pengaturan Aplikasi</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === "reports"
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <FileText className="w-5 h-5" />
            <span>Laporan Operasional</span>
          </button>
        </nav>

        {/* Tab Content Panels */}
        <main className="flex-1 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm">
          {/* 1. OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Ringkasan Operasional Antrian
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Status infrastruktur dan metrik pemanggilan antrian loket terpadu.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-200/80">
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
                    Pengguna Terdaftar
                  </span>
                  <span className="text-3xl font-black text-blue-900 mt-2 block">
                    {users.length}
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
                    Loket Aktif
                  </span>
                  <span className="text-3xl font-black text-emerald-900 mt-2 block">
                    {counters.length}
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200/80">
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
                    Smart TV Display
                  </span>
                  <span className="text-3xl font-black text-amber-900 mt-2 block">
                    {devices.length}
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-purple-50/60 border border-purple-200/80">
                  <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block">
                    Total Event Hari Ini
                  </span>
                  <span className="text-3xl font-black text-purple-900 mt-2 block">
                    {reportData?.summary?.totalEvents || 0}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 2. USERS */}
          {activeTab === "users" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800">
                    Manajemen Akun Pengguna
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Kelola peran operator loket, administrator, dan auditor.
                  </p>
                </div>
              </div>

              {/* Form Tambah Pengguna */}
              <form
                onSubmit={handleCreateUser}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: operator1"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: Budi Santoso"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs flex items-center justify-center space-x-2 shadow-md shadow-blue-600/30"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Pengguna</span>
                </button>
              </form>

              {/* Table Users */}
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold text-xs uppercase tracking-wider">
                    <th className="py-3 px-4">Nama Lengkap</th>
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Peran (Role)</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-bold text-slate-800">{u.fullName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{u.username}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                          Aktif
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. COUNTERS */}
          {activeTab === "counters" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Manajemen Loket Pelayanan
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Atur nomor loket, kategori antrian (Loket, CS), dan urutan tampilan.
                </p>
              </div>

              <form
                onSubmit={handleCreateCounter}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Kode Loket
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: 1, 2, atau CS"
                    value={newCounterCode}
                    onChange={(e) => setNewCounterCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Nama Loket
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: Loket Pendaftaran 1"
                    value={newCounterName}
                    onChange={(e) => setNewCounterName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Tipe Antrian
                  </label>
                  <select
                    value={newCounterType}
                    onChange={(e) => setNewCounterType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  >
                    <option value="Loket">Loket</option>
                    <option value="CS">CS (Customer Service)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center space-x-2 shadow-md shadow-emerald-600/30"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Loket</span>
                </button>
              </form>

              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold text-xs uppercase tracking-wider">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Nama Loket</th>
                    <th className="py-3 px-4">Tipe Antrian</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {counters.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-black text-slate-900">{c.counterCode}</td>
                      <td className="py-3 px-4 font-bold text-slate-700">{c.counterName}</td>
                      <td className="py-3 px-4 font-semibold text-slate-600">{c.queueType}</td>
                      <td className="py-3 px-4 text-right">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                          Aktif
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. DEVICES */}
          {activeTab === "devices" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Perangkat Display Layar TV
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Daftarkan monitor Smart TV ruang tunggu dan atur cakupan loket yang ditampilkan.
                </p>
              </div>

              <form
                onSubmit={handleCreateDevice}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Kode TV (URL)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: TV-1 atau RUANG-TUNGGU"
                    value={newDeviceCode}
                    onChange={(e) => setNewDeviceCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Nama Display
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="misal: Layar Ruang Tunggu Utama"
                    value={newDeviceName}
                    onChange={(e) => setNewDeviceName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Cakupan Loket (* = Semua)
                  </label>
                  <input
                    type="text"
                    value={newCounterScope}
                    onChange={(e) => setNewCounterScope(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs flex items-center justify-center space-x-2 shadow-md shadow-amber-600/30"
                >
                  <Plus className="w-4 h-4" />
                  <span>Daftarkan TV</span>
                </button>
              </form>

              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold text-xs uppercase tracking-wider">
                    <th className="py-3 px-4">Kode TV</th>
                    <th className="py-3 px-4">Nama Perangkat</th>
                    <th className="py-3 px-4">Cakupan Loket</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {devices.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-mono font-black text-slate-900">{d.deviceCode}</td>
                      <td className="py-3 px-4 font-bold text-slate-700">{d.displayName}</td>
                      <td className="py-3 px-4 text-slate-600">{d.counterScope}</td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/display/${d.deviceCode}`}
                          target="_blank"
                          className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold transition"
                        >
                          Buka Layar
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. SETTINGS */}
          {activeTab === "settings" && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  Pengaturan Institusi &amp; Tampilan
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Atur identitas rumah sakit, video edukasi, dan teks berjalan.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Institusi Rumah Sakit
                  </label>
                  <input
                    type="text"
                    value={settings.hospitalName || ""}
                    onChange={(e) => setSettings({ ...settings, hospitalName: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Subjudul Institusi
                  </label>
                  <input
                    type="text"
                    value={settings.hospitalSubtitle || ""}
                    onChange={(e) => setSettings({ ...settings, hospitalSubtitle: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
                  />
                </div>

                {/* Pilihan 1: Tautan / Link Video */}
                <div className="md:col-span-2 bg-slate-50 border border-slate-200/80 rounded-2xl p-5">
                  <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm mb-3">
                    <Link2 className="w-4 h-4 text-blue-600" />
                    <span>Opsi 1: Tautan Video (YouTube atau Link Video Langsung)</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        ID atau URL Lengkap YouTube
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: G4im8_n0OoI atau https://youtu.be/..."
                        value={settings.videoId || ""}
                        onChange={(e) => setSettings({ ...settings, videoId: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-800 bg-white"
                      />
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        Dapat diisi ID YouTube atau URL lengkap YouTube.
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Tautan Video Direct (MP4 / WebM External)
                      </label>
                      <input
                        type="text"
                        placeholder="https://.../video.mp4 atau /uploads/videos/..."
                        value={settings.videoUrl || ""}
                        onChange={(e) => setSettings({ ...settings, videoUrl: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-800 bg-white"
                      />
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        Kosongkan jika ingin menggunakan video YouTube di samping.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pilihan 2: Unggah Video Lokal */}
                <div className="md:col-span-2 bg-blue-50/50 border border-blue-200/60 rounded-2xl p-5">
                  <div className="flex items-center space-x-2 text-blue-900 font-bold text-sm mb-2">
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Opsi 2: Unggah Berkas Video Lokal (MP4 / WebM)</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Unggah video profil atau edukasi langsung ke server antrian rumah sakit (maksimal 200 MB).
                  </p>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/ogg,video/quicktime"
                      onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer cursor-pointer border border-slate-300 rounded-xl bg-white p-1"
                    />
                    <button
                      type="button"
                      onClick={handleUploadVideo}
                      disabled={isUploadingVideo || !videoFile}
                      className="w-full sm:w-auto shrink-0 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{isUploadingVideo ? "Mengunggah..." : "Unggah Video"}</span>
                    </button>
                  </div>

                  {settings.videoUrl && (
                    <div className="mt-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">
                        Video aktif saat ini: <strong>{settings.videoUrl}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Zona Waktu Operasional
                  </label>
                  <input
                    type="text"
                    value={settings.timezone || "Asia/Jakarta"}
                    onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Teks Berjalan Layar TV (Running Text Footer)
                  </label>
                  <textarea
                    rows={3}
                    value={settings.runningText || ""}
                    onChange={(e) => setSettings({ ...settings, runningText: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 leading-relaxed"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md shadow-blue-600/30 flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Pengaturan</span>
                </button>
              </div>
            </form>
          )}

          {/* 6. REPORTS */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800">
                    Laporan Operasional Antrian
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Jejak audit dan rekapitulasi pemanggilan antrian rumah sakit.
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
                  />
                  <span className="text-xs text-slate-400">s/d</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
                  />
                  <a
                    href={`/api/admin/reports?startDate=${startDate}&endDate=${endDate}&format=csv`}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-2 shadow-xs"
                    download
                  >
                    <Download className="w-4 h-4" />
                    <span>Ekspor CSV</span>
                  </a>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Dipanggil</span>
                  <span className="text-2xl font-black text-blue-600 block mt-1">
                    {reportData?.summary?.totalCalled || 0}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Dipanggil Ulang</span>
                  <span className="text-2xl font-black text-amber-600 block mt-1">
                    {reportData?.summary?.totalRecalled || 0}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Selesai</span>
                  <span className="text-2xl font-black text-emerald-600 block mt-1">
                    {reportData?.summary?.totalCompleted || 0}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">Dilewati</span>
                  <span className="text-2xl font-black text-rose-600 block mt-1">
                    {reportData?.summary?.totalSkipped || 0}
                  </span>
                </div>
              </div>

              {/* Table Events */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-2.5 px-3">Waktu</th>
                      <th className="py-2.5 px-3">Aksi</th>
                      <th className="py-2.5 px-3">No Antrian</th>
                      <th className="py-2.5 px-3">Loket</th>
                      <th className="py-2.5 px-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData?.events?.map((ev: any) => (
                      <tr key={ev.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono text-slate-600">
                          {new Date(ev.occurredAt).toLocaleTimeString("id-ID")}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-800">{ev.eventType}</td>
                        <td className="py-2 px-3 font-black text-slate-900">{ev.queueNumberSnapshot}</td>
                        <td className="py-2 px-3 text-slate-600">Loket {ev.counterSnapshot}</td>
                        <td className="py-2 px-3 text-slate-500">{ev.actorUser?.fullName || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

