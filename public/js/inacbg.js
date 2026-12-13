import { getCookieValue, claim } from "./cookie.js";
import { setCache, getCache } from "./indexdb.js";

const API_URL = getCookieValue('API_URL');
const token = getCookieValue('token');

let diagnosaINACBG = [];
let procedureINACBG = [];

async function inputInacbg() {
    const container = document.getElementById('inacbg-diagnosa-container');
    if (!container) return;

    const html = `
    <div class="bg-white/75 backdrop-blur-xl border border-white/70 rounded-2xl shadow-lg shadow-blue-950/10 overflow-hidden">
        <!-- Header -->
        <div class="bg-gradient-to-r from-slate-900 to-blue-950 px-6 py-4 border-b border-white/20 flex items-center gap-3.5">
            <span class="w-1.5 h-7 bg-gradient-to-b from-blue-500 to-red-500 rounded-full flex-shrink-0"></span>
            <h2 class="text-lg sm:text-xl font-bold text-white">Input Diagnosa & Prosedur INACBG</h2>
        </div>

        <form id="form_diagnosa_inacbg" class="p-6 md:p-8 space-y-6">
            <!-- SEKSI DIAGNOSA -->
            <div class="space-y-4">
                <div class="space-y-2">
                    <label for="incabg_diagnosa_set" class="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        Cari INACBG Diagnosa
                    </label>
                    <select id="incabg_diagnosa_set" name="incabg_diagnosa_set[]" class="w-full" multiple="multiple">
                    </select>
                </div>

                <!-- Hasil List Diagnosa -->
                <div id="diagnosa_inacbg_list_container" class="hidden bg-white/60 backdrop-blur-md p-4 rounded-xl border border-white/80">
                    <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">Diagnosa Terpilih:</h3>
                    <div id="inacbg_diagnosa_tags" class="flex flex-col gap-1.5">
                        <!-- Rendered by JS -->
                    </div>
                </div>
            </div>

            <hr class="border-slate-200/80">

            <!-- SEKSI PROSEDUR -->
            <div class="space-y-4">
                <div class="space-y-2">
                    <label for="incabg_procedure_set" class="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        Cari INACBG Procedure
                    </label>
                    <select id="incabg_procedure_set" name="incabg_procedure_set[]" class="w-full" multiple="multiple">
                    </select>
                </div>

                <!-- Hasil List Procedure -->
                <div id="procedure_inacbg_list_container" class="hidden bg-white/60 backdrop-blur-md p-4 rounded-xl border border-white/80">
                    <h3 class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">Prosedur Terpilih:</h3>
                    <div id="incabg_procedure_tags" class="flex flex-col gap-1.5">
                        <!-- Rendered by JS -->
                    </div>
                </div>
            </div>

            <div class="pt-6 border-t border-slate-200/80 flex flex-wrap justify-end gap-3">
                <button type="button" id="btn-IMPORT" name="btn-IMPORT"
                        class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer">
                    IMPORT CODING
                </button>
                <button type="button" id="btn-INACBG"
                        class="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-2.5 px-8 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer">
                    GROUPING INACBG
                </button>
            </div>
        </form>
    </div>
    `;

    container.innerHTML = html;
    diagnosaINACBG = [];
    procedureINACBG = [];

    // --- SELECT2 DIAGNOSA INACBG ---
    $('#incabg_diagnosa_set').select2({
        ajax: {
            transport: function (params, success, failure) {
                const q = (params && params.data && params.data.q) || '';
                if (q === '') return;

                fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        metadata: { method: "search_diagnosis" },
                        data: { keyword: q }
                    })
                })
                    .then(response => {
                        if (!response.ok) throw new Error('Network response was not ok');
                        return response.json();
                    })
                    .then(data => success(data))
                    .catch(err => failure(err));
            },
            dataType: 'json',
            delay: 500,
            processResults: function (res) {
                // Cek status wrapper & ambil array dari res.data.response.data
                if (!res?.status) return { results: [] };

                const items = res?.data?.response?.data;
                if (!Array.isArray(items) || items.length === 0 || items === "EMPTY") {
                    return { results: [] };
                }

                return {
                    results: items.map(item => {
                        // Handle format array [description, code] maupun object (jika nanti switch ke inagrouper)
                        const isArray = Array.isArray(item);
                        const description = isArray ? item[0] : item.description;
                        const code = isArray ? item[1] : item.code;


                        return {
                            id: code,
                            text: `${description} (${code})`
                        };
                    })
                };
            }
        },
        placeholder: 'Cari Diagnosa INACBG...',
        minimumInputLength: 2,
        width: '100%',
        selectOnClose: true
    }).on('change', function () {
        const $select = $(this);
        const selectedData = $select.select2('data');
        const listContainer = $('#diagnosa_inacbg_list_container');
        const tagsContainer = $('#inacbg_diagnosa_tags');

        diagnosaINACBG = [];
        tagsContainer.empty();

        if (selectedData.length > 0) {


            listContainer.removeClass('hidden');
            selectedData.forEach((item, index) => {
                const isPrimary = index === 0;
                const badgeClass = isPrimary
                    ? 'bg-blue-100 text-blue-800 font-bold'
                    : 'bg-slate-100 text-slate-600 font-semibold';
                const badgeText = isPrimary ? 'Primary' : 'Secondary';

                tagsContainer.append(`
                <div class="flex items-center justify-between px-3.5 py-2 rounded-lg bg-white/80 border border-slate-200/80 text-sm">
                    <span data-code="${item.id}" class="font-medium text-slate-800">${item.text}</span>
                    <span class="text-xs px-2.5 py-0.5 rounded-full ${badgeClass}">${badgeText}</span>
                </div>
            `);
                diagnosaINACBG.push(item.id);
            });
        } else {
            listContainer.addClass('hidden');
        }
    });

    // --- SELECT2 PROSEDUR INACBG ---
    $('#incabg_procedure_set').select2({
        ajax: {
            transport: function (params, success, failure) {
                const q = (params && params.data && params.data.q) || '';
                if (q === '') return;

                fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        metadata: { method: "search_procedures" },
                        data: { keyword: q }
                    })
                })
                    .then(response => {
                        if (!response.ok) throw new Error('Network response was not ok');
                        return response.json();
                    })
                    .then(data => success(data))
                    .catch(err => failure(err));
            },
            dataType: 'json',
            delay: 500,
            processResults: function (res) {
                if (!res?.status) return { results: [] };

                const items = res?.data?.response?.data;
                if (!Array.isArray(items) || items.length === 0 || items === "EMPTY") {
                    return { results: [] };
                }

                return {
                    results: items.map(item => {
                        const isArray = Array.isArray(item);
                        const description = isArray ? item[0] : item.description;
                        const code = isArray ? item[1] : item.code;
                        const validcode = isArray ? "1" : (item.validcode ?? "1");

                        return {
                            id: code,
                            text: `${description} (${code})`,
                            validcode: validcode,
                            disabled: validcode === "0"
                        };
                    })
                };
            }
        },
        placeholder: 'Cari Prosedur INACBG...',
        minimumInputLength: 2,
        width: '100%',
        selectOnClose: true
    }).on('change', function () {
        const selectedData = $(this).select2('data');
        const listContainer = $('#procedure_inacbg_list_container');
        const tagsContainer = $('#incabg_procedure_tags');
        procedureINACBG = [];
        tagsContainer.empty();

        if (selectedData.length > 0) {
            listContainer.removeClass('hidden');
            selectedData.forEach((item, index) => {
                const badge = index === 0
                    ? `<span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Primary</span>`
                    : `<span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">Secondary</span>`;

                tagsContainer.append(`
                <div class="flex items-center justify-between px-3.5 py-2 rounded-lg bg-white/80 border border-slate-200/80 text-sm">
                    <span data-code="${item.id}" class="font-medium text-slate-800">${item.text}</span>
                    ${badge}
                </div>
            `);
                procedureINACBG.push(item.id);
            });
        } else {
            listContainer.addClass('hidden');
        }
    });

    // --- EVENT: IMPORT CODING DARI IDRG KE INACBG ---
    document.getElementById('btn-IMPORT').addEventListener('click', async function () {
        const no_sep = document.getElementById('nomor_sep')?.value;
        if (!no_sep) return;

        try {
            const res = await claim({
                metadata: { method: "idrg_to_inacbg_import" },
                data: { nomor_sep: no_sep }
            });

            if (res?.data?.metadata?.code == "200") {
                const diagData = res.data.data?.diagnosa?.expanded || [];
                const procData = res.data.data?.procedure?.expanded || [];

                $('#incabg_diagnosa_set').empty();
                $('#incabg_procedure_set').empty();

                if (diagData.length > 0) {
                    await inacbg_diagnosa_set(diagData.map(d => d.code));
                }
                if (procData.length > 0) {
                    await inacbg_procedure_set(procData.map(p => p.code));
                }

                Swal.fire({
                    title: 'Import Coding Berhasil',
                    text: 'Diagnosa & prosedur IDRG berhasil diimpor ke INACBG.',
                    icon: 'success',
                    timer: 1800,
                    showConfirmButton: false
                });
            } else {
                Swal.fire({
                    title: 'Gagal Import Coding',
                    text: res?.data?.metadata?.message || 'Tidak dapat mengimpor coding IDRG.',
                    icon: 'warning'
                });
            }
        } catch (err) {
            console.error('Error import coding:', err);
        }
    });

    // --- EVENT: GROUPING INACBG ---
    document.getElementById('btn-INACBG').addEventListener('click', async function () {
        const no_sep = document.getElementById('nomor_sep')?.value;
        if (!no_sep) return;

        try {
            await claim({
                metadata: {
                    method: "inacbg_diagnosa_set",
                    nomor_sep: no_sep
                },
                data: {
                    diagnosa: diagnosaINACBG.join('#')
                }
            });

            await claim({
                metadata: {
                    method: "inacbg_procedure_set",
                    nomor_sep: no_sep
                },
                data: {
                    procedure: procedureINACBG.join('#')
                }
            });

            const grouperInacbg = await claim({
                metadata: {
                    method: "grouper",
                    stage: "1",
                    grouper: "inacbg"
                },
                data: {
                    nomor_sep: no_sep
                }
            });

            if (grouperInacbg?.data?.metadata?.code == "400") {
                Swal.fire({
                    title: 'Grouping INACBG Gagal',
                    text: grouperInacbg.data.metadata.message,
                    icon: 'warning'
                });
                return;
            }

            const responseInacbg = grouperInacbg.data.response_inacbg;
            renderInacbg(grouperInacbg.data.response_inacbg, no_sep);

            console.log(grouperInacbg.data.response_inacbg);
            Swal.fire({
                title: 'Grouping INACBG Berhasil',
                text: grouperInacbg.data.response_inacbg.cbg?.description,
                icon: 'success',
                timer: 1500,
                showConfirmButton: false
            });
        } catch (err) {
            console.log(err)
            console.error('Error grouping INACBG:', err);
        }
    });
}

async function inacbg_diagnosa_set(params) {
    const selectEl = $('#incabg_diagnosa_set');
    for (const code of params) {
        if (!code) continue;
        try {
            let rawData = await getCache('search_diagnosis_inagrouper:' + code, 60 * 60 * 24 * 7);
            if (!rawData) {
                const res = await fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        metadata: { method: "search_diagnosis_inagrouper" },
                        data: { keyword: code }
                    })
                });

                const response = await res.json();
                rawData = response?.data?.response?.data;
                setCache('search_diagnosis_inagrouper:' + code, rawData);
            }

            if (rawData && rawData !== "EMPTY" && rawData.length > 0) {
                const item = rawData[0];
                const displayText = `${item.description} (${item.code})`;
                const newOption = new Option(displayText, item.code, true, true);

                $(newOption).data('data', {
                    ...item,
                    id: item.code,
                    text: displayText
                });
                selectEl.append(newOption);
            }
        } catch (err) {
            console.error("Error loading default INACBG diagnosa:", err);
        }
    }
    selectEl.trigger('change');
}

async function inacbg_procedure_set(params) {
    const selectEl = $('#incabg_procedure_set');
    for (const rawCode of params) {
        if (!rawCode) continue;
        const code = rawCode.split('+')[0];
        try {
            let rawData = await getCache('search_procedures_inagrouper:' + code, 60 * 60 * 24 * 7);
            if (!rawData) {
                const res = await fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        metadata: { method: "search_procedures_inagrouper" },
                        data: { keyword: code }
                    })
                });

                const response = await res.json();
                rawData = response?.data?.response?.data;
                setCache('search_procedures_inagrouper:' + code, rawData);
            }

            if (rawData && rawData !== "EMPTY" && rawData.length > 0) {
                const item = rawData[0];
                const displayText = `${item.description} (${item.code})`;
                const newOption = new Option(displayText, item.code, true, true);

                $(newOption).data('data', {
                    ...item,
                    id: item.code,
                    text: displayText
                });
                selectEl.append(newOption);
            }
        } catch (err) {
            console.error("Error loading default INACBG procedure:", err);
        }
    }
    selectEl.trigger('change');
}
function formatRupiah(angka) {
    const num = Number(angka) || 0;
    return num.toLocaleString('id-ID');
}
const KODE_TARIF_MAP = {
    AP: 'TARIF RS KELAS A PEMERINTAH',
    AS: 'TARIF RS KELAS A SWASTA',
    BP: 'TARIF RS KELAS B PEMERINTAH',
    BS: 'TARIF RS KELAS B SWASTA',
    CP: 'TARIF RS KELAS C PEMERINTAH',
    CS: 'TARIF RS KELAS C SWASTA',
    DP: 'TARIF RS KELAS D PEMERINTAH',
    DS: 'TARIF RS KELAS D SWASTA',
    RSCM: 'TARIF RSUPN CIPTO MANGUNKUSUMO',
    RSJP: 'TARIF RSJPD HARAPAN KITA',
    RSD: 'TARIF RSK DHARMAIS',
    RSAB: 'TARIF RSAB HARAPAN KITA'
};
function renderInacbg(responseInacbg, no_sep, metaInfo = {}) {
    const container = document.getElementById('inacbg-container');
    if (!container) return;

    // Izinkan passing metaInfo langsung meskipun responseInacbg kosong (ambil dari grouper)
    const inacbgData = responseInacbg || metaInfo?.grouper?.response_inacbg || {};
    const cbg = inacbgData?.cbg || {};
    const subAcute = inacbgData?.sub_acute || {};
    const chronic = inacbgData?.chronic || {};
    const specialCmgList = inacbgData?.special_cmg || [];

    // Ambil masing-masing Special CMG berdasarkan tipe
    const getSpecial = (type) =>
        specialCmgList.find(item => item.type?.toLowerCase() === type.toLowerCase()) || {
            code: '',
            description: '',
            tariff: 0
        };

    const spProcedure = getSpecial('Special Procedure');
    const spProsthesis = getSpecial('Special Prosthesis');
    const spInvestigation = getSpecial('Special Investigation');
    const spDrug = getSpecial('Special Drug');

    // Hitung total tarif (normalisasi string ke Number)
    const baseTariff = Number(inacbgData.base_tariff ?? cbg.tariff) || 0;
    const subAcuteTariff = Number(subAcute.tariff) || 0;
    const chronicTariff = Number(chronic.tariff) || 0;
    const totalSpecialTariff = specialCmgList.reduce((acc, item) => acc + (Number(item.tariff) || 0), 0);
    const calculatedTotal = baseTariff + subAcuteTariff + chronicTariff + totalSpecialTariff;
    const finalTotalTariff = inacbgData.tariff !== undefined ? Number(inacbgData.tariff) : calculatedTotal;

    // Info & Jenis Rawat (prioritaskan metaInfo dari API E-Klaim, fallback ke sessionStorage / DOM)
    const sessionCoder = JSON.parse(sessionStorage.getItem('coder') || '{}')?.fullname;
    const coderNik = JSON.parse(sessionStorage.getItem('coder') || '{}')?.nik;
    const coderName = metaInfo.coderName || metaInfo.coder_nm || sessionCoder || 'CODER';

    const waktuGrouping = metaInfo.waktu || new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).replace('.', ':');

    const rawKelas = inacbgData?.kelas || (metaInfo.kelas_rawat ? `kelas_${metaInfo.kelas_rawat}` : '');
    const kelasLabel = rawKelas.replace('_', ' ').toUpperCase();

    const rawKodeTarif = metaInfo.kodeTarif || metaInfo.kode_tarif || 'BP';
    const kodeTarifLabel = KODE_TARIF_MAP[rawKodeTarif.toUpperCase()] || rawKodeTarif;

    const jenisRawatVal = metaInfo.jenis_rawat ?? document.getElementById('jenis_rawat')?.value;
    const losVal = metaInfo.los ?? document.getElementById('los')?.value ?? 1;
    const jenisRawatText = metaInfo.jenisRawat || (
        String(jenisRawatVal) === '1'
            ? `Rawat Inap Regular (${losVal} Hari)`
            : `Rawat Jalan Regular`
    );

    const displaySep = no_sep || metaInfo.nomor_sep || '';
    const isFailed = cbg.code === 'X-0-99-X' || (cbg.description || '').includes('FAILED');

    // Helper render baris Special CMG dengan dropdown None
    const renderSpecialRow = (label, idSelect, item) => {
        const hasValue = Boolean(item.code);
        return `
        <tr class="hover:bg-white/50 transition-colors">
            <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                ${label}
            </td>
            <td class="px-4 py-2">
                <select id="${idSelect}" ${hasValue ? '' : 'disabled'}
                        class="w-full max-w-xs rounded border border-slate-300 bg-slate-100/80 px-3 py-1.5 text-sm text-slate-500 focus:outline-none disabled:cursor-not-allowed">
                    ${hasValue
                ? `<option value="${item.code}" selected>${item.description} (${item.code})</option>`
                : `<option value="" selected>None</option>`
            }
                </select>
            </td>
            <td class="w-28 px-4 py-2.5 text-right font-mono text-slate-800 whitespace-nowrap">
                ${item.code || '-'}
            </td>
            <td class="w-10 px-2 py-2.5 text-right text-slate-600">
                Rp
            </td>
            <td class="w-32 px-4 py-2.5 text-right font-mono text-slate-900 whitespace-nowrap">
                ${hasValue ? formatRupiah(Number(item.tariff) || 0) : ''}
            </td>
        </tr>
        `;
    };

    function formatStatusDcKemkes(statusCd, sentDttm) {
        if (statusCd === 'sent') {
            return `<span class="text-emerald-700 font-medium">Terkirim ke Pusat Data Kementerian Kesehatan ${sentDttm && sentDttm !== '-' ? `(${sentDttm})` : ''}</span>`;
        }
        if (statusCd === 'unsent') {
            return `<span class="text-red-600 font-medium">Klaim belum terkirim ke Pusat Data Kementerian Kesehatan</span>`;
        }
        return `<span class="text-slate-700">${statusCd || '-'}</span>`;
    }

    function formatStatusDcBpjs(dcStatusCd, dcSentDttm, klaimStatusCd, klaimStatusNm) {
        if (dcStatusCd === 'sent') {
            const bpjsInfo = (klaimStatusNm && klaimStatusNm !== '-')
                ? ` &bull; Status Klaim BPJS: ${klaimStatusNm} (${klaimStatusCd || '-'})`
                : '';
            const waktuInfo = (dcSentDttm && dcSentDttm !== '-') ? ` (${dcSentDttm})` : '';
            return `<span class="text-emerald-700 font-medium">Terkirim ke Data Center BPJS Kesehatan${waktuInfo}${bpjsInfo}</span>`;
        }
        if ((!dcStatusCd || dcStatusCd === 'unsent') && (!klaimStatusNm || klaimStatusNm === '-')) {
            return `<span class="text-slate-800">-</span>`;
        }
        return `<span class="text-slate-800">${klaimStatusNm !== '-' ? klaimStatusNm : (dcStatusCd || '-')}</span>`;
    }

    function formatStatusKlaimLabel(klaimStatusCd) {
        if (!klaimStatusCd || klaimStatusCd === '-') return '-';
        if (klaimStatusCd.toLowerCase() === 'final') return 'Final';
        if (klaimStatusCd.toLowerCase() === 'normal') return 'Normal';
        return klaimStatusCd.charAt(0).toUpperCase() + klaimStatusCd.slice(1);
    }

    // FIX: klaim_status_cd berada di metaInfo, bukan di responseInacbg
    const isFinal = inacbgData?.status_cd === 'final';
    const isClaimFinal = (metaInfo?.klaim_status_cd || inacbgData?.klaim_status_cd) === 'final';


    container.innerHTML = `
<div class="space-y-4">
    <!-- CARD 1: Hasil Grouping INACBG -->
    <div class="bg-white/85 backdrop-blur-xl border border-white/80 rounded-2xl shadow-lg shadow-blue-950/10 overflow-hidden">
        <div class="bg-white/90 px-6 py-3.5 border-b border-slate-300/80 text-center relative">
            <h3 class="text-base sm:text-lg font-bold text-slate-900 tracking-wide">
                Hasil Grouping INACBG
            </h3>
            ${displaySep ? `<span class="text-xs font-mono text-slate-500">No. SEP: ${displaySep}</span>` : ''}
        </div>

        <div class="overflow-x-auto">
            <table class="w-full border-collapse text-sm">
                <tbody class="divide-y divide-slate-300/80">
                    <!-- Info -->
                    <tr class="hover:bg-white/50 transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Info
                        </td>
                        <td colspan="4" class="px-4 py-2.5 font-medium text-slate-900">
                            ${coderName} @ ${waktuGrouping} &bull;&bull; ${kelasLabel || 'Kelas'} &bull;&bull; Tarif : ${kodeTarifLabel}
                        </td>
                    </tr>

                    <!-- Jenis Rawat -->
                    <tr class="hover:bg-white/50 transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Jenis Rawat
                        </td>
                        <td colspan="4" class="px-4 py-2.5 text-slate-900">
                            ${jenisRawatText}
                        </td>
                    </tr>

                    <!-- Group -->
                    <tr class="${isFailed ? 'bg-red-50/60' : 'hover:bg-white/50'} transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Group
                        </td>
                        <td class="px-4 py-2.5 font-semibold ${isFailed ? 'text-red-700' : 'text-slate-900'}">
                            ${cbg.description || '-'}
                        </td>
                        <td class="w-28 px-4 py-2.5 text-right font-mono font-semibold ${isFailed ? 'text-red-700' : 'text-slate-900'} whitespace-nowrap">
                            ${cbg.code || '-'}
                        </td>
                        <td class="w-10 px-2 py-2.5 text-right text-slate-700">
                            Rp
                        </td>
                        <td class="w-32 px-4 py-2.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
                            ${formatRupiah(baseTariff)}
                        </td>
                    </tr>

                    <!-- Sub Acute -->
                    <tr class="hover:bg-white/50 transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Sub Acute
                        </td>
                        <td class="px-4 py-2.5 text-slate-800">
                            ${subAcute.code ? subAcute.description : '-'}
                        </td>
                        <td class="w-28 px-4 py-2.5 text-right font-mono text-slate-800 whitespace-nowrap">
                            ${subAcute.code || '-'}
                        </td>
                        <td class="w-10 px-2 py-2.5 text-right text-slate-600">
                            Rp
                        </td>
                        <td class="w-32 px-4 py-2.5 text-right font-mono text-slate-900 whitespace-nowrap">
                            ${subAcute.code ? formatRupiah(subAcuteTariff) : ''}
                        </td>
                    </tr>

                    <!-- Chronic -->
                    <tr class="hover:bg-white/50 transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Chronic
                        </td>
                        <td class="px-4 py-2.5 text-slate-800">
                            ${chronic.code ? chronic.description : '-'}
                        </td>
                        <td class="w-28 px-4 py-2.5 text-right font-mono text-slate-800 whitespace-nowrap">
                            ${chronic.code || '-'}
                        </td>
                        <td class="w-10 px-2 py-2.5 text-right text-slate-600">
                            Rp
                        </td>
                        <td class="w-32 px-4 py-2.5 text-right font-mono text-slate-900 whitespace-nowrap">
                            ${chronic.code ? formatRupiah(chronicTariff) : ''}
                        </td>
                    </tr>

                    <!-- Special CMG Rows -->
                    ${renderSpecialRow('Special Procedure', 'special_procedure', spProcedure)}
                    ${renderSpecialRow('Special Prosthesis', 'special_prosthesis', spProsthesis)}
                    ${renderSpecialRow('Special Investigation', 'special_investigation', spInvestigation)}
                    ${renderSpecialRow('Special Drug', 'special_drug', spDrug)}

                    <!-- Total Klaim -->
                    <tr class="bg-slate-50/70 font-bold text-slate-900">
                        <td class="w-44 sm:w-52 px-4 py-3 text-right font-semibold text-slate-800 border-r border-slate-300/80">
                            Total Klaim
                        </td>
                        <td colspan="2" class="px-4 py-3"></td>
                        <td class="w-10 px-2 py-3 text-right font-bold text-slate-900">
                            Rp
                        </td>
                        <td class="w-32 px-4 py-3 text-right font-mono font-bold text-base text-slate-950 whitespace-nowrap">
                            ${formatRupiah(finalTotalTariff)}
                        </td>
                    </tr>

                    <!-- Status Grouper -->
                    <tr class="hover:bg-white/50 transition-colors">
                        <td class="w-44 sm:w-52 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                            Status
                        </td>
                        <td colspan="4" id="inacbg-status-text" class="px-4 py-2.5 font-medium text-slate-800">
                            ${inacbgData?.status_cd || 'normal'}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- CARD 2: Status Klaim (Tampil HANYA saat Status Klaim Final) & Bar Tombol Aksi -->
    ${!isFailed ? `
    <div class="bg-white/85 backdrop-blur-xl border border-white/80 rounded-2xl shadow-lg shadow-blue-950/10 overflow-hidden">
        <div id="claim-status-table-wrapper" class="${isClaimFinal ? '' : 'hidden'}">
            <div class="bg-white/90 px-6 py-3 border-b border-slate-300/80 text-center">
                <h4 class="text-sm sm:text-base font-bold text-slate-900 tracking-wide">
                    Status Klaim
                </h4>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full border-collapse text-sm">
                    <tbody class="divide-y divide-slate-300/80">
                        <tr class="hover:bg-white/50 transition-colors">
                            <td class="w-52 sm:w-64 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                                Status Klaim
                            </td>
                            <td id="claim-status-display" class="px-4 py-2.5 font-semibold text-slate-900">
                                ${formatStatusKlaimLabel(metaInfo.klaim_status_cd)}
                            </td>
                        </tr>

                        <tr class="hover:bg-white/50 transition-colors">
                            <td class="w-52 sm:w-64 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                                <span class="inline-flex items-center justify-end gap-1.5">
                                    <span title="Status pengiriman data klaim ke Pusat Data Kementerian Kesehatan"
                                          class="inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold text-sky-600 bg-sky-50 border border-sky-300 rounded cursor-help">?</span>
                                    <span>Status DC Kemkes</span>
                                </span>
                            </td>
                            <td id="kemkes-dc-status-display" class="px-4 py-2.5">
                                ${formatStatusDcKemkes(metaInfo.kemenkes_dc_status_cd, metaInfo.kemenkes_dc_sent_dttm)}
                            </td>
                        </tr>

                        <tr class="hover:bg-white/50 transition-colors">
                            <td class="w-52 sm:w-64 px-4 py-2.5 text-right font-medium text-slate-700 border-r border-slate-300/80 bg-slate-50/50">
                                <span class="inline-flex items-center justify-end gap-1.5">
                                    <span title="Status pengiriman data klaim ke Data Center BPJS Kesehatan"
                                          class="inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold text-sky-600 bg-sky-50 border border-sky-300 rounded cursor-help">?</span>
                                    <span>Status DC BPJS Kesehatan</span>
                                </span>
                            </td>
                            <td id="bpjs-dc-status-display" class="px-4 py-2.5">
                                ${formatStatusDcBpjs(
        metaInfo.bpjs_dc_status_cd,
        metaInfo.bpjs_dc_sent_dttm,
        metaInfo.bpjs_klaim_status_cd,
        metaInfo.bpjs_klaim_status_nm
    )}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Bar Tombol Bawah -->
        <div class="bg-slate-200/80 px-5 py-3 border-t border-slate-300 flex flex-wrap justify-between items-center gap-3">
            <div class="flex flex-wrap items-center gap-2.5">
                <button type="button" id="btn-cetak-klaim"
                    class="${isClaimFinal ? 'inline-flex' : 'hidden'} items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                    Cetak Klaim
                </button>

                <button type="button" id="btn-kirim-klaim"
                    class="${isClaimFinal ? 'inline-flex' : 'hidden'} items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                    Kirim Klaim Online
                </button>
            </div>

            <div class="flex flex-wrap items-center gap-2.5 ml-auto">
                <button type="button" id="btn-final-inacbg"
                    class="${isFinal ? 'hidden' : 'inline-flex'} items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                    Final INACBG
                </button>

                <button type="button" id="btn-final-klaim"
                    class="${isFinal && !isClaimFinal ? 'inline-flex' : 'hidden'} items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                    Final Klaim
                </button>

                <button type="button" id="btn-reedit-inacbg"
                    class="${isFinal ? 'inline-flex' : 'hidden'} items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold text-white bg-slate-700 hover:bg-slate-800 active:scale-[0.98] shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                    RE-EDIT INACBG
                </button>
            </div>
        </div>
    </div>
    ` : ''}
</div>
`;

    const btnFinalInacbg = container.querySelector('#btn-final-inacbg');
    const btnReeditInacbg = container.querySelector('#btn-reedit-inacbg');
    const btnFinalKlaim = container.querySelector('#btn-final-klaim');
    const btnKirimKlaim = container.querySelector('#btn-kirim-klaim');
    const btnCetakKlaim = container.querySelector('#btn-cetak-klaim');

    const statusTextEl = container.querySelector('#inacbg-status-text');
    const claimStatusWrapperEl = container.querySelector('#claim-status-table-wrapper');
    const claimStatusDisplayEl = container.querySelector('#claim-status-display');
    const kemkesDcDisplayEl = container.querySelector('#kemkes-dc-status-display');

    function toggleBtn(el, show) {
        if (!el) return;
        el.classList.toggle('hidden', !show);
        el.classList.toggle('inline-flex', show);
    }

    function updateWorkflowState(state) {
        const btnImport = document.getElementById('btn-IMPORT');
        const btnInacbg = document.getElementById('btn-INACBG');

        if (state === 'inacbg_final') {
            toggleBtn(btnFinalInacbg, false);
            toggleBtn(btnFinalKlaim, true);
            toggleBtn(btnReeditInacbg, true);
            toggleBtn(btnKirimKlaim, false);
            toggleBtn(btnCetakKlaim, false);

            claimStatusWrapperEl?.classList.add('hidden');
            if (statusTextEl) statusTextEl.textContent = 'final';
            if (btnImport) btnImport.disabled = true;
            if (btnInacbg) btnInacbg.disabled = true;

        } else if (state === 'claim_final') {
            toggleBtn(btnFinalInacbg, false);
            toggleBtn(btnFinalKlaim, false);
            toggleBtn(btnReeditInacbg, true);
            toggleBtn(btnKirimKlaim, true);
            toggleBtn(btnCetakKlaim, true);

            claimStatusWrapperEl?.classList.remove('hidden');
            if (statusTextEl) statusTextEl.textContent = 'final';
            if (claimStatusDisplayEl) claimStatusDisplayEl.textContent = 'Final';
            if (kemkesDcDisplayEl && !kemkesDcDisplayEl.textContent.trim()) {
                kemkesDcDisplayEl.innerHTML = formatStatusDcKemkes('unsent', '-');
            }
            if (btnImport) btnImport.disabled = true;
            if (btnInacbg) btnInacbg.disabled = true;

        } else {
            toggleBtn(btnFinalInacbg, true);
            toggleBtn(btnFinalKlaim, false);
            toggleBtn(btnReeditInacbg, false);
            toggleBtn(btnKirimKlaim, false);
            toggleBtn(btnCetakKlaim, false);

            claimStatusWrapperEl?.classList.add('hidden');
            if (statusTextEl) statusTextEl.textContent = 'normal';
            if (claimStatusDisplayEl) claimStatusDisplayEl.textContent = 'Normal';
            if (btnImport) btnImport.disabled = false;
            if (btnInacbg) btnInacbg.disabled = false;
        }
    }
    // Helper mengonversi Base64 menjadi file PDF dan memicu download otomatis
    function downloadPdfFromBase64(base64Data, filename) {
        // Bersihkan prefix data URI jika ada
        const cleanBase64 = base64Data.replace(/^data:application\/pdf;base64,/, '');
        const byteCharacters = atob(cleanBase64);
        const byteNumbers = new Array(byteCharacters.length);

        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }

        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Bebaskan memori URL object setelah download dipicu
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    // Sinkronisasi state awal saat render pertama kali
    if (isClaimFinal) {
        updateWorkflowState('claim_final');
    } else if (isFinal) {
        updateWorkflowState('inacbg_final');
    }

    // 1. Handler Tombol Final INACBG
    btnFinalInacbg?.addEventListener('click', async () => {
        if (!no_sep) return;
        const originalText = btnFinalInacbg.textContent;
        btnFinalInacbg.disabled = true;
        btnFinalInacbg.textContent = 'Memproses...';

        try {
            const res = await fetch(API_URL + '/api/inacbg/ws', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    metadata: { method: "inacbg_grouper_final" },
                    data: { nomor_sep: no_sep }
                })
            });

            const response = await res.json();

            if (response?.data?.metadata?.code === 200) {
                updateWorkflowState('inacbg_final');
            } else {
                alert(response?.data?.metadata?.message || 'Gagal melakukan Final INACBG');
            }
        } catch (error) {
            console.error('Error Final INACBG:', error);
            alert('Terjadi kesalahan jaringan saat Final INACBG');
        } finally {
            btnFinalInacbg.disabled = false;
            btnFinalInacbg.textContent = originalText;
        }
    });

    // 2. Handler Tombol RE-EDIT INACBG
    btnReeditInacbg?.addEventListener('click', async () => {
        if (!no_sep) return;
        const originalText = btnReeditInacbg.textContent;
        btnReeditInacbg.disabled = true;
        btnReeditInacbg.textContent = 'Memproses...';

        try {
            const res = await fetch(API_URL + '/api/inacbg/ws', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    metadata: { method: "inacbg_grouper_reedit" },
                    data: { nomor_sep: no_sep }
                })
            });

            const response = await res.json();

            if (response?.data?.metadata?.code === 200) {
                updateWorkflowState('normal');
            } else {
                alert(response?.data?.metadata?.message || 'Gagal melakukan Re-edit INACBG');
            }
        } catch (error) {
            console.error('Error Re-edit INACBG:', error);
            alert('Terjadi kesalahan jaringan saat Re-edit INACBG');
        } finally {
            btnReeditInacbg.disabled = false;
            btnReeditInacbg.textContent = originalText;
        }
    });

    // 3. Handler Tombol Final Klaim
    btnFinalKlaim?.addEventListener('click', async () => {
        if (!no_sep) return;
        const originalText = btnFinalKlaim.textContent;
        btnFinalKlaim.disabled = true;
        btnFinalKlaim.textContent = 'Memproses...';

        try {
            const res = await fetch(API_URL + '/api/inacbg/ws', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    metadata: { method: "claim_final" },
                    data: {
                        nomor_sep: no_sep,
                        coder_nik: coderNik
                    }
                })
            });

            const response = await res.json();

            if (response?.data?.metadata?.code === 200) {
                updateWorkflowState('claim_final');
            } else {
                alert(response?.data?.metadata?.message || 'Gagal melakukan Final Klaim');
            }
        } catch (error) {
            console.error('Error Final Klaim:', error);
            alert('Terjadi kesalahan jaringan saat Final Klaim');
        } finally {
            btnFinalKlaim.disabled = false;
            btnFinalKlaim.textContent = originalText;
        }
    });

    // 4. Handler Tombol Kirim Klaim Online
    btnKirimKlaim?.addEventListener('click', async () => {
        if (!no_sep) return;
        const originalText = btnKirimKlaim.textContent;
        btnKirimKlaim.disabled = true;
        btnKirimKlaim.textContent = 'Mengirim...';

        try {
            const res = await fetch(API_URL + '/api/inacbg/ws', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    metadata: { method: "send_claim_individual" },
                    data: { nomor_sep: no_sep }
                })
            });

            const response = await res.json();

            if (response?.data?.metadata?.code === 200) {
                alert(response?.data?.metadata?.message || 'Klaim online berhasil dikirim');
                btnKirimKlaim.textContent = 'Terkirim';
            } else {
                alert(response?.data?.metadata?.message || 'Gagal mengirim klaim online');
                btnKirimKlaim.textContent = originalText;
            }
        } catch (error) {
            console.error('Error Kirim Klaim Online:', error);
            alert('Terjadi kesalahan jaringan saat mengirim klaim');
            btnKirimKlaim.textContent = originalText;
        } finally {
            btnKirimKlaim.disabled = false;
        }
    });

    // 5. Handler Tombol Cetak Klaim (Download PDF Base64)
    btnCetakKlaim?.addEventListener('click', async () => {
        if (!no_sep) return;
        const originalText = btnCetakKlaim.textContent;
        btnCetakKlaim.disabled = true;
        btnCetakKlaim.textContent = 'Mengunduh PDF...';

        try {
            const res = await fetch(API_URL + '/api/inacbg/ws', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    metadata: { method: "claim_print" },
                    data: { nomor_sep: no_sep }
                })
            });

            const response = await res.json();

            if (response?.data?.metadata?.code === 200 && response?.data?.data) {
                downloadPdfFromBase64(response.data.data, `Klaim_INACBG_${no_sep}.pdf`);
            } else {
                alert(response?.data?.metadata?.message || 'Gagal mencetak klaim / data PDF kosong');
            }
        } catch (error) {
            console.error('Error Cetak Klaim:', error);
            alert('Terjadi kesalahan jaringan saat mengunduh PDF klaim');
        } finally {
            btnCetakKlaim.disabled = false;
            btnCetakKlaim.textContent = originalText;
        }
    });

    // Sinkronisasi state awal saat render pertama kali
    if (isClaimFinal) {
        updateWorkflowState('claim_final');
    } else if (isFinal) {
        updateWorkflowState('inacbg_final');
    } else {
        updateWorkflowState('normal');
    }

    container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    // Kembalikan controller agar event listener eksternal bisa memanggil updateWorkflowState
    return { updateWorkflowState };
}

export { inputInacbg, inacbg_diagnosa_set, inacbg_procedure_set, renderInacbg };