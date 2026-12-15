'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Printer,
  PlusCircle,
  Trash2,
  BookOpen,
  LogOut,
  Settings,
  UserCheck,
  Calendar,
  FileText,
  X,
  Filter,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';

interface Jurnal {
  id: string;
  tanggal: string;
  jam_ke: string;
  kelas: string;
  mapel: string;
  materi: string;
  absensi_ringkas: string;
  catatan: string;
  semester: string;
}

interface ProfilGuru {
  nama_lengkap: string;
  nip: string;
  mapel_utama: string;
  nama_sekolah: string;
  alamat_sekolah: string;
  kota_sekolah: string;
  nama_kepsek: string;
  nip_kepsek: string;
  tahun_ajaran: string;
  semester: string;
  logo_url: string;
}

export default function JurnalApp() {
  // State Auth
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [namaDaftar, setNamaDaftar] = useState('');
  const [authError, setAuthError] = useState('');

  // State Branding Publik (Untuk Halaman Login)
  const [publicLogo, setPublicLogo] = useState('');
  const [publicSchoolName, setPublicSchoolName] = useState('');

  // State Data Jurnal & Profil
  const [jurnals, setJurnals] = useState<Jurnal[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [savingJurnal, setSavingJurnal] = useState(false);
  const [showProfilModal, setShowProfilModal] = useState(false);

  // State Filter Cetak
  const [filterKelas, setFilterKelas] = useState('SEMUA');
  const [filterSemester, setFilterSemester] = useState('SEMUA');

  const [profil, setProfil] = useState<ProfilGuru>({
    nama_lengkap: 'Nama Guru, S.Pd.',
    nip: '-',
    mapel_utama: '',
    nama_sekolah: 'SMP NEGERI 3 GANGGA',
    alamat_sekolah: 'Jl. Pendidikan No. 1, Kecamatan Gangga',
    kota_sekolah: 'Gondang',
    nama_kepsek: 'Nama Kepala Sekolah, M.Pd.',
    nip_kepsek: '-',
    tahun_ajaran: '2026/2027',
    semester: 'Ganjil',
    logo_url: '',
  });

  // State Form Input Jurnal & Tanggal Cetak (diisi di useEffect agar lolos build Next.js 16)
  const [tanggal, setTanggal] = useState('');
  const [tanggalCetak, setTanggalCetak] = useState('');
  const [jamKe, setJamKe] = useState('1 - 2');
  const [kelas, setKelas] = useState('');
  const [mapel, setMapel] = useState('');
  const [materi, setMateri] = useState('');
  const [absensi, setAbsensi] = useState('Hadir Semua');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    const now = new Date();
    setTanggal(now.toISOString().split('T')[0]);
    setTanggalCetak(
      now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    );

    supabase.rpc('get_school_branding').then(({ data }) => {
      if (data && data.length > 0) {
        setPublicLogo(data[0].logo_url || '');
        setPublicSchoolName(data[0].nama_sekolah || '');
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (session?.user) loadUserData(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadUserData(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadUserData(userId: string) {
    setLoadingData(true);
    const { data: profData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profData) {
      setProfil({
        nama_lengkap: profData.nama_lengkap || '',
        nip: profData.nip || '-',
        mapel_utama: profData.mapel_utama || '',
        nama_sekolah: profData.nama_sekolah || publicSchoolName || 'SMP NEGERI 3 GANGGA',
        alamat_sekolah: profData.alamat_sekolah || 'Jl. Pendidikan No. 1, Kecamatan Gangga',
        kota_sekolah: profData.kota_sekolah || 'Gondang',
        nama_kepsek: profData.nama_kepsek || '',
        nip_kepsek: profData.nip_kepsek || '-',
        tahun_ajaran: profData.tahun_ajaran || '2026/2027',
        semester: profData.semester || 'Ganjil',
        logo_url: profData.logo_url || publicLogo || '',
      });
      if (profData.mapel_utama) setMapel(profData.mapel_utama);
      if (profData.semester) setFilterSemester(profData.semester);
    }

    const { data: jurnalData } = await supabase
      .from('jurnal_mengajar')
      .select('*')
      .order('tanggal', { ascending: true });

    if (jurnalData) setJurnals(jurnalData);
    setLoadingData(false);
  }

  function handleUploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 220;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/png');
        setProfil((prev) => ({ ...prev, logo_url: dataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAuth) return;
    setSubmittingAuth(true);
    setAuthError('');

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          setAuthError(error.message);
        } else if (data.user) {
          await supabase.from('profiles').insert([
            {
              id: data.user.id,
              nama_lengkap: namaDaftar || email.split('@')[0],
              nama_sekolah: publicSchoolName || 'SMP NEGERI 3 GANGGA',
              logo_url: publicLogo || '',
            },
          ]);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setAuthError(error.message);
      }
    } finally {
      setSubmittingAuth(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setJurnals([]);
  }

  async function handleSimpanProfil(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      nama_lengkap: profil.nama_lengkap,
      nip: profil.nip,
      mapel_utama: profil.mapel_utama,
      nama_sekolah: profil.nama_sekolah,
      alamat_sekolah: profil.alamat_sekolah,
      kota_sekolah: profil.kota_sekolah,
      nama_kepsek: profil.nama_kepsek,
      nip_kepsek: profil.nip_kepsek,
      tahun_ajaran: profil.tahun_ajaran,
      semester: profil.semester,
      logo_url: profil.logo_url,
    });

    if (!error) {
      setPublicLogo(profil.logo_url);
      setPublicSchoolName(profil.nama_sekolah);
      setFilterSemester(profil.semester);
      setShowProfilModal(false);
      alert('Profil, Logo, dan pengaturan cetak F4 berhasil disimpan!');
    } else {
      alert('Gagal menyimpan profil: ' + error.message);
    }
  }

  async function handleTambahJurnal(e: React.FormEvent) {
    e.preventDefault();
    if (!user || savingJurnal) return;
    setSavingJurnal(true);

    try {
      const { error } = await supabase.from('jurnal_mengajar').insert([
        {
          user_id: user.id,
          tanggal,
          jam_ke: jamKe,
          kelas: kelas.trim().toUpperCase(),
          mapel,
          materi,
          absensi_ringkas: absensi,
          catatan,
          semester: profil.semester,
        },
      ]);

      if (!error) {
        setMateri('');
        setCatatan('');
        await loadUserData(user.id);
      } else {
        alert('Gagal menyimpan: ' + error.message);
      }
    } finally {
      setSavingJurnal(false);
    }
  }

  async function handleHapus(id: string) {
    if (!confirm('Hapus catatan jurnal ini?')) return;
    await supabase.from('jurnal_mengajar').delete().eq('id', id);
    if (user) loadUserData(user.id);
  }

  const daftarKelas = Array.from(new Set(jurnals.map((j) => j.kelas)));

  const jurnalsTersaring = jurnals.filter((item) => {
    const cocokKelas = filterKelas === 'SEMUA' || item.kelas === filterKelas;
    const cocokSemester =
      filterSemester === 'SEMUA' || (item.semester || 'Ganjil') === filterSemester;
    return cocokKelas && cocokSemester;
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600">
        Memuat aplikasi...
      </div>
    );
  }

  // ==========================================
  // TAMPILAN 1: HALAMAN LOGIN / DAFTAR GURU
  // ==========================================
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 p-8">
          <div className="flex flex-col items-center text-center mb-8">
            {publicLogo ? (
              <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100 shadow-md flex items-center justify-center p-2 mb-4">
                <img
                  src={publicLogo}
                  alt="Logo Sekolah"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-14 h-14 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 mb-4">
                <BookOpen className="w-7 h-7" />
              </div>
            )}

            <h1 className="text-2xl font-bold text-slate-900">E-Jurnal Mengajar Guru</h1>
            {publicSchoolName && (
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mt-1">
                {publicSchoolName}
              </p>
            )}
            <p className="text-sm text-slate-500 mt-1.5">
              Catat aktivitas mengajar harian & cetak rekap akhir semester ukuran F4
            </p>
          </div>

          {authError && (
            <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg mb-4 border border-red-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap & Gelar
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso, S.Pd."
                  value={namaDaftar}
                  onChange={(e) => setNamaDaftar(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Guru</label>
              <input
                type="email"
                required
                placeholder="nama@sekolah.sch.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-blue-200 cursor-pointer"
            >
              {submittingAuth
                ? 'Memproses...'
                : isRegister
                ? 'Daftar Akun Guru'
                : 'Masuk ke Aplikasi'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-600">
            {isRegister ? 'Sudah punya akun guru?' : 'Belum memiliki akun?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setAuthError('');
              }}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              {isRegister ? 'Masuk di sini' : 'Daftar sekarang'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // TAMPILAN 2: DASHBOARD UTAMA & CETAK F4
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-12">
      {/* NAVBAR ATAS */}
      <nav className="no-print bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {profil.logo_url ? (
              <img
                src={profil.logo_url}
                alt="Logo Sekolah"
                className="w-10 h-10 object-contain rounded-lg border border-slate-100 bg-white p-0.5"
              />
            ) : (
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
            )}
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">E-Jurnal Guru</h1>
              <p className="text-xs text-slate-500">{profil.nama_sekolah}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowProfilModal(true)}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer"
            >
              <Settings className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Profil, Logo & Kop</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak F4 ({jurnalsTersaring.length})</span>
            </button>

            <button
              onClick={handleLogout}
              title="Keluar"
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* KARTU RINGKASAN GURU */}
        <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Guru Pengampu</p>
              <p className="font-bold text-slate-900">{profil.nama_lengkap}</p>
              <p className="text-xs text-slate-400">NIP. {profil.nip}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Periode Aktif</p>
              <p className="font-bold text-slate-900">Semester {profil.semester}</p>
              <p className="text-xs text-slate-400">Tahun Ajaran {profil.tahun_ajaran}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Format Cetak Siap</p>
              <p className="font-bold text-slate-900 text-xl">{jurnalsTersaring.length} Pertemuan</p>
              <p className="text-xs text-emerald-600">Kertas F4 Landscape (215 × 330 mm)</p>
            </div>
          </div>
        </div>

        {/* FORM INPUT JURNAL */}
        <section className="no-print bg-white p-6 rounded-2xl shadow-xs border border-slate-200/80 mb-8">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-blue-600" />
            Input Jurnal Mengajar Baru (Semester {profil.semester})
          </h2>

          <form onSubmit={handleTambahJurnal} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tanggal</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Jam Pelajaran Ke-</label>
              <input
                type="text"
                placeholder="Contoh: 1 - 2"
                required
                value={jamKe}
                onChange={(e) => setJamKe(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Kelas</label>
              <input
                type="text"
                placeholder="Contoh: VII A"
                required
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Mata Pelajaran</label>
              <input
                type="text"
                placeholder="Contoh: IPA"
                required
                value={mapel}
                onChange={(e) => setMapel(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Materi Pokok / Tujuan Pembelajaran
              </label>
              <textarea
                rows={2}
                required
                placeholder="Ringkasan materi dan kegiatan pembelajaran di kelas..."
                value={materi}
                onChange={(e) => setMateri(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Absensi Siswa</label>
              <textarea
                rows={2}
                placeholder="Contoh: S: 1 (Andi), I: 0, A: 0"
                value={absensi}
                onChange={(e) => setAbsensi(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Catatan / Refleksi</label>
              <textarea
                rows={2}
                placeholder="Kendala atau catatan khusus..."
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingJurnal}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm cursor-pointer"
              >
                {savingJurnal ? 'Menyimpan...' : '+ Simpan Catatan Jurnal'}
              </button>
            </div>
          </form>
        </section>

        {/* TABEL JURNAL & DOKUMEN CETAK F4 */}
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200/80 print:shadow-none print:border-none print:p-0">
          {/* KOP SURAT RESMI DENGAN LOGO (Hanya muncul saat cetak F4) */}
          <div className="hidden print-only mb-5">
            <div className="flex items-center justify-center gap-5 border-b-[3px] border-double border-black pb-3">
              {profil.logo_url && (
                <img
                  src={profil.logo_url}
                  alt="Logo Kop"
                  className="w-16 h-16 object-contain"
                />
              )}
              <div className="text-center">
                <h2 className="text-xl font-bold uppercase tracking-wide">{profil.nama_sekolah}</h2>
                <p className="text-xs mt-0.5">{profil.alamat_sekolah}</p>
              </div>
            </div>

            <div className="text-center mt-4">
              <h3 className="text-base font-bold underline uppercase">
                JURNAL KEGIATAN MENGAJAR GURU
              </h3>
            </div>

            {/* IDENTITAS GURU & SEMESTER (TITIK DUA SEJAJAR LURUS) */}
            <table className="w-full border-none text-xs mt-4">
              <tbody>
                <tr>
                  <td className="w-[55%] align-top border-none p-0">
                    <table className="border-none">
                      <tbody>
                        <tr>
                          <td className="font-bold py-0.5 pr-2 w-24 border-none">Nama Guru</td>
                          <td className="py-0.5 pr-2 w-3 border-none">:</td>
                          <td className="py-0.5 border-none">{profil.nama_lengkap}</td>
                        </tr>
                        <tr>
                          <td className="font-bold py-0.5 pr-2 border-none">NIP</td>
                          <td className="py-0.5 pr-2 border-none">:</td>
                          <td className="py-0.5 border-none">{profil.nip}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>

                  <td className="w-[45%] align-top border-none p-0">
                    <table className="border-none">
                      <tbody>
                        <tr>
                          <td className="font-bold py-0.5 pr-2 w-28 border-none">Tahun Ajaran</td>
                          <td className="py-0.5 pr-2 w-3 border-none">:</td>
                          <td className="py-0.5 border-none">{profil.tahun_ajaran}</td>
                        </tr>
                        <tr>
                          <td className="font-bold py-0.5 pr-2 border-none">Semester</td>
                          <td className="py-0.5 pr-2 border-none">:</td>
                          <td className="py-0.5 border-none">
                            {filterSemester === 'SEMUA' ? profil.semester : filterSemester}
                            {filterKelas !== 'SEMUA' ? ` • Kelas ${filterKelas}` : ''}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* BAR FILTER SEBELUM CETAK */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500" />
              <h3 className="font-bold text-slate-900">Filter Data & Cetak</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-medium bg-slate-50"
              >
                <option value="SEMUA">Semua Semester</option>
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>

              <select
                value={filterKelas}
                onChange={(e) => setFilterKelas(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-medium bg-slate-50"
              >
                <option value="SEMUA">Semua Kelas</option>
                {daftarKelas.map((kls) => (
                  <option key={kls} value={kls}>
                    Kelas {kls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 print:bg-slate-200 text-slate-700 print:text-black border-y border-slate-200 print:border-black">
                  <th className="print:border print:border-black py-2.5 px-2.5 text-center w-11">No</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left w-28">Tanggal</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-center w-20">Jam</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left w-24">Kelas</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left w-36">Mapel</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left">Materi Pokok / Kegiatan</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left w-36">Absensi</th>
                  <th className="print:border print:border-black py-2.5 px-2.5 text-left w-40">Catatan</th>
                  <th className="no-print py-2.5 px-2.5 text-center w-16">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-black">
                {loadingData ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">Memuat data...</td>
                  </tr>
                ) : jurnalsTersaring.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-400">
                      Belum ada catatan jurnal untuk filter yang dipilih.
                    </td>
                  </tr>
                ) : (
                  jurnalsTersaring.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="print:border print:border-black py-2.5 px-2.5 text-center text-slate-500 print:text-black">
                        {idx + 1}
                      </td>
                      <td className="print:border print:border-black py-2.5 px-2.5 whitespace-nowrap">
                        {item.tanggal}
                      </td>
                      <td className="print:border print:border-black py-2.5 px-2.5 text-center">
                        {item.jam_ke}
                      </td>
                      <td className="print:border print:border-black py-2.5 px-2.5 font-medium">
                        {item.kelas}
                      </td>
                      <td className="print:border print:border-black py-2.5 px-2.5">{item.mapel}</td>
                      <td className="print:border print:border-black py-2.5 px-2.5">{item.materi}</td>
                      <td className="print:border print:border-black py-2.5 px-2.5 text-xs">
                        {item.absensi_ringkas}
                      </td>
                      <td className="print:border print:border-black py-2.5 px-2.5 text-xs text-slate-600 print:text-black">
                        {item.catatan || '-'}
                      </td>
                      <td className="no-print py-2.5 px-2.5 text-center">
                        <button
                          onClick={() => handleHapus(item.id)}
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* TANDA TANGAN SEJAJAR KIRI & KANAN (Hanya muncul saat cetak F4) */}
          <div className="hidden print-only mt-10">
            <table className="w-full border-none text-sm" style={{ pageBreakInside: 'avoid' }}>
              <tbody>
                <tr>
                  <td className="w-1/2 text-center align-top border-none p-2">
                    <p>Mengetahui,</p>
                    <p>Kepala Sekolah</p>
                    <div className="h-20"></div>
                    <p className="font-bold underline">{profil.nama_kepsek}</p>
                    <p>NIP. {profil.nip_kepsek}</p>
                  </td>
                  <td className="w-1/2 text-center align-top border-none p-2">
                    <p>
                      {profil.kota_sekolah}, {tanggalCetak}
                    </p>
                    <p>Guru Mata Pelajaran</p>
                    <div className="h-20"></div>
                    <p className="font-bold underline">{profil.nama_lengkap}</p>
                    <p>NIP. {profil.nip}</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* MODAL PENGATURAN PROFIL, LOGO & KOP CETAK */}
      {showProfilModal && (
        <div className="no-print fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="font-bold text-lg text-slate-900">Pengaturan Profil, Logo & Kop F4</h3>
              <button
                onClick={() => setShowProfilModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSimpanProfil} className="space-y-3 text-sm">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {profil.logo_url ? (
                    <img
                      src={profil.logo_url}
                      alt="Preview Logo"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-slate-300" />
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-700">Logo Sekolah / Instansi</p>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Muncul di halaman Login, pojok aplikasi, dan Kop Surat cetakan F4.
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pilih Gambar Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadLogo}
                        className="hidden"
                      />
                    </label>
                    {profil.logo_url && (
                      <button
                        type="button"
                        onClick={() => setProfil({ ...profil, logo_url: '' })}
                        className="text-xs text-red-600 hover:underline px-2 py-1 cursor-pointer"
                      >
                        Hapus Logo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Guru & Gelar</label>
                  <input
                    type="text"
                    required
                    value={profil.nama_lengkap}
                    onChange={(e) => setProfil({ ...profil, nama_lengkap: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">NIP Guru</label>
                  <input
                    type="text"
                    value={profil.nip}
                    onChange={(e) => setProfil({ ...profil, nip: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Sekolah (Kop Cetak)</label>
                  <input
                    type="text"
                    required
                    value={profil.nama_sekolah}
                    onChange={(e) => setProfil({ ...profil, nama_sekolah: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kota/Kecamatan</label>
                  <input
                    type="text"
                    required
                    value={profil.kota_sekolah}
                    onChange={(e) => setProfil({ ...profil, kota_sekolah: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat Lengkap Sekolah (Kop Cetak)</label>
                <input
                  type="text"
                  value={profil.alamat_sekolah}
                  onChange={(e) => setProfil({ ...profil, alamat_sekolah: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Kepala Sekolah</label>
                  <input
                    type="text"
                    required
                    value={profil.nama_kepsek}
                    onChange={(e) => setProfil({ ...profil, nama_kepsek: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">NIP Kepala Sekolah</label>
                  <input
                    type="text"
                    value={profil.nip_kepsek}
                    onChange={(e) => setProfil({ ...profil, nip_kepsek: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Ajaran</label>
                  <input
                    type="text"
                    value={profil.tahun_ajaran}
                    onChange={(e) => setProfil({ ...profil, tahun_ajaran: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Semester Aktif</label>
                  <select
                    value={profil.semester}
                    onChange={(e) => setProfil({ ...profil, semester: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowProfilModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl cursor-pointer"
                >
                  Simpan Pengaturan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
