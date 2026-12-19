import { getCookieValue, claim, losCalculator, losCalculator2 } from "./cookie.js";
import { renderIDRG, ungroupableIDRG, formatdate } from './idrg_klaim.js';
import { procedure_set, diagnosa_set, get_idrg_diagnosa, get_idrg_procedure } from './diagnosa.js';
import { inputInacbg, inacbg_diagnosa_set, inacbg_procedure_set, get_inacbg_diagnosa_set, get_inacbg_procedure_set, renderInacbg } from './inacbg.js';

const token = getCookieValue('token');
const API_URL = getCookieValue('API_URL');
const coder = JSON.parse(sessionStorage.getItem('coder') || '{}');
const inacbg_klaim = JSON.parse(sessionStorage.getItem('inacbg_klaim') || 'null');

// Set Coder NIK jika tersedia
const coderNikInput = document.getElementById('coder_nik');
if (coderNikInput && coder?.nik) {
    coderNikInput.value = coder.nik;
}

// Helper: Mengaktifkan tombol Grouping IDRG & Select2 Diagnosa/Prosedur sesuai desain baru
function enableIDRGControls() {
    const btnIdrg = document.getElementById('submit-button-IDRG');
    const diagSelect = document.getElementById('idrg_diagnosa_set');
    const procSelect = document.getElementById('idrg_procedure_set');

    if (btnIdrg) {
        btnIdrg.disabled = false;
        btnIdrg.classList.remove('bg-slate-300/90', 'text-slate-600', 'cursor-not-allowed', 'bg-gray-300', 'text-gray-600');
        btnIdrg.classList.add(
            'bg-gradient-to-r', 'from-blue-600', 'to-blue-700',
            'hover:from-blue-700', 'hover:to-blue-800',
            'text-white', 'shadow-md', 'hover:shadow-lg',
            'transform', 'hover:-translate-y-0.5', 'cursor-pointer'
        );
    }

    if (diagSelect) diagSelect.disabled = false;
    if (procSelect) procSelect.disabled = false;
}

// Helper: Mengisi diagnosa & prosedur bawaan SIMRS
function loadDefaultDiagnosaProsedur() {
    if (!inacbg_klaim) return;

    const diagnosaIDRG = (inacbg_klaim.diagnosa_pasien || []).map(item => item.kd_penyakit);
    diagnosa_set(diagnosaIDRG);

    const procedureIDRG = (inacbg_klaim.prosedur_pasien || []).map(item => item.kode);
    procedure_set(procedureIDRG);
}

// Inisialisasi data baru dari SIMRS jika klaim belum ada di E-Klaim (code 400)
async function intal() {
    if (!inacbg_klaim) return;

    document.getElementById('nomor_sep').value = inacbg_klaim.bridging_sep?.no_sep || '';
    document.getElementById('nomor_rm').value = inacbg_klaim.no_rkm_medis || '';
    document.getElementById('nomor_kartu').value = inacbg_klaim.pasien?.no_peserta || '';
    document.getElementById('nama_pasien').value = inacbg_klaim.pasien?.nm_pasien || '';
    document.getElementById('tgl_lahir').value = inacbg_klaim.pasien?.tgl_lahir || '';
    document.getElementById('gender').value = inacbg_klaim.pasien?.jk === "Perempuan" ? "2" : "1";
    document.getElementById('jenis_rawat').value = inacbg_klaim.status_lanjut === "Ranap" ? "1" : "2";

    const kelas_rawat = document.getElementById('kelas_rawat');
    const tgl_masuk = document.getElementById('tgl_masuk');
    const tgl_pulang = document.getElementById('tgl_pulang');
    const los = document.getElementById('los');
    const nama_dokter = document.getElementById('nama_dokter');
    const sistole = document.getElementById('sistole');
    const diastole = document.getElementById('diastole');

    if (inacbg_klaim.bridging_sep?.no_sep && inacbg_klaim.bridging_sep.no_sep !== '-') {
        kelas_rawat.value = inacbg_klaim.bridging_sep.klsrawat;
    }

    const endpoint = inacbg_klaim.status_lanjut === 'Ralan'
        ? `${API_URL}/api/inacbg/ralan/dpjp?no_rawat=${encodeURIComponent(inacbg_klaim.no_rawat)}`
        : `${API_URL}/api/inacbg/ranap/dpjp?no_rawat=${encodeURIComponent(inacbg_klaim.no_rawat)}`;

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        const resJson = await response.json();
        const data = resJson?.data;

        if (inacbg_klaim.status_lanjut === 'Ralan') {
            tgl_masuk.value = inacbg_klaim.tgl_registrasi || '';
            tgl_pulang.value = inacbg_klaim.tgl_registrasi || '';
            los.value = 1;
            nama_dokter.value = inacbg_klaim.dokter?.nm_dokter || '';
        } else if (data?.sttrawat) {
            nama_dokter.value = data.nmDPJP || '';
            tgl_masuk.value = data.sttrawat.tgl_masuk || '';
            tgl_pulang.value = data.sttrawat.tgl_keluar || '';
            los.value = losCalculator(data.sttrawat.tgl_masuk, data.sttrawat.tgl_keluar);
        }

        if (data?.biaya) {
            const b = data.biaya;
            document.getElementById('prosedur_non_bedah').value = b.totalBiayaNonBedah ?? 0;
            document.getElementById('prosedur_bedah').value = b.prosedur_bedah ?? 0;
            document.getElementById('konsultasi').value = b.konsultasi ?? 0;
            document.getElementById('tenaga_ahli').value = b.tenaga_ahli ?? 0;
            document.getElementById('keperawatan').value = b.keperawatan ?? 0;
            document.getElementById('penunjang').value = 0;
            document.getElementById('radiologi').value = b.radiologi ?? 0;
            document.getElementById('rehabilitasi').value = b.rehabilitasi ?? 0;
            document.getElementById('laboratorium').value = b.laboratorium ?? 0;
            document.getElementById('kamar').value = b.kamar ?? 0;
            document.getElementById('obat').value = b.obat ?? 0;
            document.getElementById('alkes').value = b.sewa_alat ?? 0;
            document.getElementById('bmhp').value = b.bmhp ?? 0;
        }

        if (data?.hasilTensi && data.hasilTensi !== '-') {
            const [sys, dia] = data.hasilTensi.split('/');
            if (sys) sistole.value = sys.trim();
            if (dia) diastole.value = dia.trim();
        }
    } catch (error) {
        console.error('Gagal memuat rincian biaya/DPJP:', error);
    }

    loadDefaultDiagnosaProsedur();
}

// Submit Form Kirim Data Klaim
document.getElementById('form_kirim_klaim').addEventListener('submit', async function (event) {
    event.preventDefault();
    const formData = new FormData(event.target);
    const dataFrom = Object.fromEntries(formData);

    Swal.fire({
        title: 'Mengirim Data Klaim...',
        text: 'Mohon tunggu sebentar',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const new_claim = {
            metadata: { method: "new_claim" },
            data: {
                nomor_kartu: dataFrom.nomor_kartu,
                nomor_sep: dataFrom.nomor_sep,
                nomor_rm: dataFrom.nomor_rm,
                nama_pasien: dataFrom.nama_pasien,
                tgl_lahir: dataFrom.tgl_lahir,
                gender: dataFrom.gender
            }
        };
        await claim(new_claim);

        const set_claim_data = {
            metadata: {
                method: "set_claim_data",
                nomor_sep: dataFrom.nomor_sep
            },
            data: {
                nomor_sep: dataFrom.nomor_sep,
                nomor_kartu: dataFrom.nomor_kartu,
                tgl_masuk: dataFrom.tgl_masuk,
                tgl_pulang: dataFrom.tgl_pulang,
                cara_masuk: dataFrom.cara_masuk,
                jenis_rawat: dataFrom.jenis_rawat,
                kelas_rawat: dataFrom.kelas_rawat,
                adl_sub_acute: dataFrom.adl_sub_acute,
                adl_chronic: dataFrom.adl_chronic,
                icu_indikator: dataFrom.icu_indikator,
                icu_los: dataFrom.icu_los,
                upgrade_class_ind: dataFrom.upgrade_class_ind || "0",
                add_payment_pct: 0,
                add_payment_amt: 0,
                birth_weight: dataFrom.birth_weight,
                sistole: dataFrom.sistole,
                diastole: dataFrom.diastole,
                discharge_status: dataFrom.discharge_status,
                tarif_rs: {
                    prosedur_non_bedah: dataFrom.tarif_rs_prosedur_non_bedah,
                    prosedur_bedah: dataFrom.tarif_rs_prosedur_bedah,
                    konsultasi: dataFrom.tarif_rs_konsultasi,
                    tenaga_ahli: dataFrom.tarif_rs_tenaga_ahli,
                    keperawatan: dataFrom.tarif_rs_keperawatan,
                    penunjang: dataFrom.tarif_rs_penunjang,
                    radiologi: dataFrom.tarif_rs_radiologi,
                    laboratorium: dataFrom.tarif_rs_laboratorium,
                    pelayanan_darah: dataFrom.tarif_rs_pelayanan_darah,
                    rehabilitasi: dataFrom.tarif_rs_rehabilitasi,
                    kamar: dataFrom.tarif_rs_kamar,
                    rawat_intensif: dataFrom.tarif_rs_rawat_intensif,
                    obat: dataFrom.tarif_rs_obat,
                    obat_kronis: dataFrom.tarif_rs_obat_kronis,
                    obat_kemoterapi: dataFrom.tarif_rs_obat_kemoterapi,
                    alkes: dataFrom.tarif_rs_alkes,
                    bmhp: dataFrom.tarif_rs_bmhp,
                    sewa_alat: dataFrom.tarif_rs_sewa_alat
                },
                nomor_kartu_t: dataFrom.nomor_kartu_t || "",
                dializer_single_use: dataFrom.dializer_single_use,
                kantong_darah: dataFrom.kantong_darah,
                alteplase_ind: dataFrom.alteplase_ind || "0",
                tarif_poli_eks: dataFrom.tarif_poli_eks || "0",
                nama_dokter: dataFrom.nama_dokter,
                kode_tarif: dataFrom.kode_tarif || "BP",
                payor_id: 3,
                payor_cd: dataFrom.payor_cd,
                cob_cd: "003",
                coder_nik: coder?.nik || dataFrom.coder_nik
            }
        };

        const set_claim_data_send = await claim(set_claim_data);

        if (set_claim_data_send?.data?.metadata?.code == '200') {
            Swal.fire({
                title: 'Data berhasil dikirim',
                text: 'Silahkan lanjutkan proses Grouping IDRG',
                icon: 'success',
                timer: 2000,
                showConfirmButton: false
            });
            enableIDRGControls();
        } else {
            const errMsg = set_claim_data_send?.data?.metadata?.message || 'Gagal mengirim data, silahkan coba lagi';
            Swal.fire({
                title: 'Gagal Mengirim Data',
                text: errMsg,
                icon: 'error'
            });
        }
    } catch (error) {
        console.error('Error submit klaim:', error);
        Swal.fire({
            title: 'Terjadi Kesalahan',
            text: 'Tidak dapat terhubung ke server E-Klaim.',
            icon: 'error'
        });
    }
});

// Cek ulang ketika Nomor SEP diubah manual
document.getElementById('nomor_sep').addEventListener('change', function (e) {
    const no_sep = e.target.value.trim();
    if (no_sep) {
        cekclaim(no_sep);
    }
});

// Cek status klaim di E-Klaim
async function cekclaim(no_sep) {
    if (!no_sep || no_sep === '-') {
        intal();
        return;
    }

    try {
        const res = await claim({
            metadata: { method: "get_claim_data" },
            data: { nomor_sep: no_sep }
        });

        const code = res?.data?.metadata?.code;

        if (code == '400') {
            await intal();
            return;
        }

        if (code == '200') {
            const data = res.data.response.data;

            document.getElementById('nomor_sep').value = data.nomor_sep || '';
            document.getElementById('nomor_rm').value = data.nomor_rm || '';
            document.getElementById('nomor_kartu').value = data.nomor_kartu || '';
            document.getElementById('nama_pasien').value = data.nama_pasien || '';
            document.getElementById('tgl_lahir').value = formatdate(data.tgl_lahir);
            document.getElementById('gender').value = data.gender;
            document.getElementById('jenis_rawat').value = data.jenis_rawat;
            document.getElementById('kelas_rawat').value = data.kelas_rawat;
            document.getElementById('tgl_masuk').value = formatdate(data.tgl_masuk);
            document.getElementById('tgl_pulang').value = formatdate(data.tgl_pulang);
            document.getElementById('los').value = losCalculator2(data.tgl_masuk, data.tgl_pulang);
            document.getElementById('nama_dokter').value = data.nama_dokter || '';

            if (data.cara_masuk) document.getElementById('cara_masuk').value = data.cara_masuk;
            if (data.discharge_status) document.getElementById('discharge_status').value = data.discharge_status;
            if (data.adl_sub_acute !== undefined) document.getElementById('adl_sub_acute').value = data.adl_sub_acute;
            if (data.adl_chronic !== undefined) document.getElementById('adl_chronic').value = data.adl_chronic;
            if (data.icu_indikator !== undefined) document.getElementById('icu_indikator').value = data.icu_indikator;
            if (data.icu_los !== undefined) document.getElementById('icu_los').value = data.icu_los;
            if (data.birth_weight !== undefined) document.getElementById('birth_weight').value = data.birth_weight;
            if (data.dializer_single_use !== undefined) document.getElementById('dializer_single_use').value = data.dializer_single_use;

            if (data.tarif_rs) {
                const t = data.tarif_rs;
                document.getElementById('prosedur_non_bedah').value = t.prosedur_non_bedah ?? 0;
                document.getElementById('prosedur_bedah').value = t.prosedur_bedah ?? 0;
                document.getElementById('konsultasi').value = t.konsultasi ?? 0;
                document.getElementById('tenaga_ahli').value = t.tenaga_ahli ?? 0;
                document.getElementById('keperawatan').value = t.keperawatan ?? 0;
                document.getElementById('penunjang').value = t.penunjang ?? 0;
                document.getElementById('radiologi').value = t.radiologi ?? 0;
                document.getElementById('rehabilitasi').value = t.rehabilitasi ?? 0;
                document.getElementById('laboratorium').value = t.laboratorium ?? 0;
                document.getElementById('pelayanan_darah').value = t.pelayanan_darah ?? 0;
                document.getElementById('rawat_intensif').value = t.rawat_intensif ?? 0;
                document.getElementById('obat_kronis').value = t.obat_kronis ?? 0;
                document.getElementById('obat_kemoterapi').value = t.obat_kemoterapi ?? 0;
                document.getElementById('sewa_alat').value = t.sewa_alat ?? 0;
                document.getElementById('kamar').value = t.kamar ?? 0;
                document.getElementById('obat').value = t.obat ?? 0;
                document.getElementById('alkes').value = t.alkes ?? 0;
                document.getElementById('bmhp').value = t.bmhp ?? 0;
            }

            document.getElementById('sistole').value = data.sistole ?? 110;
            document.getElementById('diastole').value = data.diastole ?? 60;
            document.getElementById('kantong_darah').value = data.kantong_darah ?? 0;

            // Aktifkan form IDRG karena data klaim sudah tersimpan di E-Klaim
            enableIDRGControls();

            if (data.diagnosa_inagrouper) {
                // diagnosa_set(data.diagnosa_inagrouper.split('#'));
                get_idrg_diagnosa(no_sep)
            } else {
                const diagnosaIDRG = (inacbg_klaim?.diagnosa_pasien || []).map(item => item.kd_penyakit);
                diagnosa_set(diagnosaIDRG);
            }

            if (data.procedure_inagrouper) {
                // procedure_set(data.procedure_inagrouper.split('#'));
                get_idrg_procedure(no_sep)
            } else {
                const procedureIDRG = (inacbg_klaim?.prosedur_pasien || []).map(item => item.kode);
                procedure_set(procedureIDRG);
            }

            if (data.grouper?.response_idrg) {
                if (data.grouper.response_idrg.mdc_number == "36") {
                    ungroupableIDRG(data.grouper.response_idrg, no_sep);
                } else {
                    renderIDRG(data.grouper.response_idrg, no_sep);
                }
            }
            if (data.diagnosa) {
                get_inacbg_diagnosa_set(no_sep)
                // inacbg_diagnosa_set(data.diagnosa.split('#'));
            }
            if (data.procedure) {
                // inacbg_procedure_set(data.procedure.split('#'));
                get_inacbg_procedure_set(no_sep)
            }
            if (data.grouper?.response_inacbg) {
                renderInacbg(data.grouper.response_inacbg, data.nomor_sep, data)

            }
        }
    } catch (error) {
        console.log(error)
        console.error('Error cekclaim:', error);
    }
}

// Jalankan pengecekan awal saat halaman dimuat
if (inacbg_klaim?.bridging_sep?.no_sep) {
    cekclaim(inacbg_klaim.bridging_sep.no_sep);
} else {
    intal();
}