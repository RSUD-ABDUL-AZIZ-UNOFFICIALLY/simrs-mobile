import { getCookieValue, claim } from "./cookie.js";
import { setCache, getCache } from "./indexdb.js";
import { renderIDRG, ungroupableIDRG } from './idrg_klaim.js';

let API_URL = getCookieValue('API_URL');
let token = getCookieValue('token');
let diagnosaIDRG = [];

// --- LOGIC DIAGNOSA ---
// --- LOGIC DIAGNOSA ---
let selectedDiagnosaOrder = []; // Menyimpan urutan pilihan user secara akurat

$('#idrg_diagnosa_set').select2({
    multiple: true, // Pastikan multiple aktif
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
                    "metadata": { "method": "search_diagnosis_inagrouper" },
                    "data": { "keyword": q }
                })
            })
                .then(response => response.json())
                .then(data => success(data))
                .catch(err => failure(err));
        },
        dataType: 'json',
        delay: 500,
        processResults: function (data) {
            const items = data.data.response.data;
            if (items === "EMPTY" || !Array.isArray(items)) {
                return { results: [] };
            }
            return {
                results: items.map(item => ({
                    id: item.code,
                    text: `${item.description} (${item.code})`,
                    validcode: item.validcode,
                    accpdx: item.accpdx,
                    disabled: item.validcode === "0"
                }))
            };
        }
    },
    placeholder: 'Cari Diagnosa...',
    minimumInputLength: 2,
    selectOnClose: true,
    selectOnEnter: true,
})
    // 1. Validasi SEBELUM item masuk ke daftar pilihan
    .on('select2:selecting', function (e) {
        const incomingItem = e.params.args.data;

        // Jika belum ada diagnosa terpilih, item ini akan menjadi Primary (index 0)
        if (selectedDiagnosaOrder.length === 0 && incomingItem.accpdx !== "Y") {
            e.preventDefault(); // Batalkan pemilihan agar tidak nyangkut di Select2
            Swal.fire({
                title: `"${incomingItem.id}" Tidak bisa menjadi diagnosa utama`,
                text: 'Silahkan pilih diagnosa utama yang valid terlebih dahulu',
                icon: 'warning',
                confirmButtonText: 'OK'
            });
        }
    })
    // 2. Kunci urutan pilihan saat item dipilih
    .on('select2:select', function (e) {
        const item = e.params.data;

        // Pindahkan option ke paling akhir di DOM agar Select2 tidak mengacak urutan
        const $option = $(this).find(`option[value="${item.id}"]`);
        $option.detach();
        $(this).append($option);

        // Simpan ke state urutan jika belum ada
        if (!selectedDiagnosaOrder.some(d => d.id === item.id)) {
            selectedDiagnosaOrder.push(item);
        }

        renderDiagnosaTable();
    })
    // 3. Hapus dari state urutan saat item di-unselect / dihapus
    .on('select2:unselect', function (e) {
        const removedId = e.params.data.id;
        selectedDiagnosaOrder = selectedDiagnosaOrder.filter(d => d.id !== removedId);

        // Opsional: Cek jika Primary dihapus, apakah item kedua (yang naik jadi Primary) valid accpdx === "Y"
        if (selectedDiagnosaOrder.length > 0 && selectedDiagnosaOrder[0].accpdx !== "Y") {
            Swal.fire({
                title: `"${selectedDiagnosaOrder[0].id}" Tidak bisa menjadi diagnosa utama`,
                text: 'Diagnosa utama dihapus dan penggantinya tidak valid sebagai Primary. Silahkan atur ulang.',
                icon: 'warning',
                confirmButtonText: 'OK'
            });
        }

        renderDiagnosaTable();
    });

// Fungsi terpisah untuk merender tabel berdasarkan urutan pilihan
function renderDiagnosaTable() {
    const container = $('#diagnosa-list-container');
    const tableBody = $('#idrg_diagnosa_tags');

    diagnosaIDRG = [];
    tableBody.empty();

    if (selectedDiagnosaOrder.length > 0) {
        container.removeClass('hidden');

        selectedDiagnosaOrder.forEach((item, index) => {
            const isPrimary = index === 0;
            const label = isPrimary ? 'Primary' : 'Secondary';
            const badgeClass = isPrimary
                ? 'text-blue-700 bg-blue-100 px-2 py-0.5 rounded'
                : 'text-gray-600 bg-gray-100 px-2 py-0.5 rounded';

            tableBody.append(`
                <tr>
                    <td class="underline px-4 py-3 font-medium text-gray-700">
                        <span data-code="${item.id}" class="text-yellow-800 px-2 py-1 rounded-full">${item.text}</span>
                        <span class="bg-stone-100 px-1">${item.id}</span>
                        <span class="text-xs font-semibold ml-2 ${badgeClass}">${label}</span>
                    </td>
                </tr>
            `);

            diagnosaIDRG.push(item.id);
        });
    } else {
        container.addClass('hidden');
    }

    console.log('Urutan diagnosaIDRG:', diagnosaIDRG);
}

// --- FUNGSI LOAD DEFAULT DIAGNOSA ---
async function diagnosa_set(params) {
    const selectEl = $('#idrg_diagnosa_set');
    for (const code of params) {
        try {
            let rawData = await getCache('search_diagnosis_inagrouper:' + code, 60 * 60 * 24 * 7);
            if (!rawData) {
                let res = await fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        "metadata": { "method": "search_diagnosis_inagrouper" },
                        "data": { "keyword": code }
                    })
                });

                const response = await res.json();
                rawData = response.data.response.data;
                setCache('search_diagnosis_inagrouper:' + code, rawData);
            }

            if (rawData !== "EMPTY" && rawData.length > 0) {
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
            console.error("Error loading default diagnosa:", err);
        }
    }
    selectEl.trigger('change');
}
async function get_idrg_diagnosa(no_sep) {
    let res = await fetch(API_URL + '/api/inacbg/ws', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
            "metadata": { "method": "idrg_diagnosa_get" },
            "data": { "nomor_sep": no_sep }
        })
    });
    const response = await res.json();
    let rawData = response.data.data;
    const container = $('#diagnosa-list-container');
    const tableBody = $('#idrg_diagnosa_tags');
    const $select_diagnosa_idrg = $('#idrg_diagnosa_set');


    diagnosaIDRG = [];
    tableBody.empty();

    if (rawData.expanded.length > 0) {
        container.removeClass('hidden');

        rawData.expanded.forEach((item, index) => {
            if ($select_diagnosa_idrg.find(`option[value="${item.code}"]`).length === 0) {
                const opt = new Option(`${item.display} (${item.code})`, item.code, true, true);
                $select_diagnosa_idrg.append(opt);
            }
            const isPrimary = index === 0;
            const label = isPrimary ? 'Primary' : 'Secondary';
            const badgeClass = isPrimary
                ? 'text-blue-700 bg-blue-100 px-2 py-0.5 rounded'
                : 'text-gray-600 bg-gray-100 px-2 py-0.5 rounded';

            tableBody.append(`
                <tr>
                    <td class="underline px-4 py-3 font-medium text-gray-700">
                        <span data-code="${item.code}" class="text-yellow-800 px-2 py-1 rounded-full">${item.display}</span>
                        <span class="bg-stone-100 px-1">${item.code}</span>
                        <span class="text-xs font-semibold ml-2 ${badgeClass}">${label}</span>
                    </td>
                </tr>
            `);

            diagnosaIDRG.push(item.id);
        });
        $select_diagnosa_idrg.trigger('change');
    } else {
        container.addClass('hidden');
    }
}


async function get_idrg_procedure(no_sep) {
    let res = await fetch(API_URL + '/api/inacbg/ws', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
            "metadata": { "method": "idrg_procedure_get" },
            "data": { "nomor_sep": no_sep }
        })
    });
    const response = await res.json();
    let rawData = response.data.data;
    const container = $('#procedure-table-container');
    const tableBody = $('#procedure-list-body');
    const $select_procedure_idrg = $('#idrg_procedure_set');
    const existingQty = {};
    tableBody.find('input').each(function () {
        existingQty[$(this).attr('data-unique-id')] = $(this).val();
    });

    tableBody.empty();

    if (rawData.expanded.length > 0) {
        container.removeClass('hidden');
        rawData.expanded.forEach(item => {
            if ($select_procedure_idrg.find(`option[value="${item.code}"]`).length === 0) {
                const opt = new Option(`${item.display} (${item.code})`, item.no, true, true);
                $select_procedure_idrg.append(opt);
            }


            tableBody.append(`
                <tr>
                    <td class="px-4 py-3 font-medium text-gray-700">
                        ${item.display} (${item.code})
                        <input type="hidden" name="procedure_code[]" value="${item.code}">
                    </td>
                    <td class="px-4 py-3">
                        <input type="number" 
                               name="procedure_qty[]" 
                               data-unique-id="${item.no}"
                               value="${item.multiplicity}" 
                               min="1" 
                               class="w-20 rounded border-gray-300 p-1 text-center border">
                    </td>
                    <td class="px-4 py-3 text-right">
                        <button type="button" class="text-red-500 hover:text-red-700 remove-proc" data-id="${item.no}">
                            Hapus
                        </button>
                    </td>
                </tr>
            `);
        });
        $select_procedure_idrg.trigger('change');
    } else {
        container.addClass('hidden');
    }
}
// --- LOGIC PROSEDUR ---
$('#idrg_procedure_set').select2({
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
                    "metadata": { "method": "search_procedures_inagrouper" },
                    "data": { "keyword": q }
                })
            })
                .then(response => response.json())
                .then(data => success(data))
                .catch(err => failure(err));
        },
        dataType: 'json',
        delay: 500,
        processResults: function (data) {
            const items = data.data.response.data;
            if (items == "EMPTY") return { results: [] };

            return {
                results: items.map(item => ({
                    id: item.code,
                    text: `${item.description} (${item.code})`,
                    validcode: item.validcode,
                    disabled: item.validcode === "0"
                }))
            };
        }
    },
    placeholder: "Ketik kode atau nama prosedur...",
    minimumInputLength: 2,
    multiple: true,
    width: '100%',
    closeOnSelect: true
}).on('select2:selecting', function (e) {
    const data = e.params.args.data;
    const uniqueId = data.id + '_idx_' + Date.now();
    const newOption = new Option(data.text, uniqueId, true, true);

    $(newOption).attr('data-original-code', data.id);
    $(newOption).data('full-data', data);

    $(this).append(newOption).trigger('change');

    e.preventDefault();
    $(this).select2('close');
}).on('change', function () {
    const selectedData = $(this).select2('data');
    const container = $('#procedure-table-container');
    const tableBody = $('#procedure-list-body');

    const existingQty = {};
    tableBody.find('input').each(function () {
        existingQty[$(this).attr('data-unique-id')] = $(this).val();
    });

    tableBody.empty();

    if (selectedData.length > 0) {
        container.removeClass('hidden');
        selectedData.forEach(item => {
            const originalCode = item.id.split('_idx_')[0];

            let val = 1;
            if (existingQty[item.id]) {
                val = existingQty[item.id];
            } else if ($(this).find(`option[value="${item.id}"]`).data('procedure_qty')) {
                val = $(this).find(`option[value="${item.id}"]`).data('procedure_qty');
            }

            tableBody.append(`
                <tr>
                    <td class="px-4 py-3 font-medium text-gray-700">
                        ${item.text}
                        <input type="hidden" name="procedure_code[]" value="${originalCode}">
                    </td>
                    <td class="px-4 py-3">
                        <input type="number" 
                               name="procedure_qty[]" 
                               data-unique-id="${item.id}"
                               value="${val}" 
                               min="1" 
                               class="w-20 rounded border-gray-300 p-1 text-center border">
                    </td>
                    <td class="px-4 py-3 text-right">
                        <button type="button" class="text-red-500 hover:text-red-700 remove-proc" data-id="${item.id}">
                            Hapus
                        </button>
                    </td>
                </tr>
            `);
        });
    } else {
        container.addClass('hidden');
    }
});

$(document).on('click', '.remove-proc', function () {
    const id = $(this).data('id');
    const selectEl = $('#idrg_procedure_set');
    const currentVal = selectEl.val() || [];
    const newVal = currentVal.filter(v => v !== id);
    selectEl.val(newVal).trigger('change');
    selectEl.find(`option[value="${id}"]`).remove();
});

// --- FUNGSI LOAD DEFAULT PROSEDUR ---
async function procedure_set(data) {
    const selectEl = $('#idrg_procedure_set');

    for (let i = 0; i < data.length; i++) {
        try {
            let dataSplit = data[i].split('+');
            let rawData = await getCache('search_procedures_inagrouper:' + dataSplit[0], 60 * 60 * 24 * 7);
            if (!rawData) {
                let res = await fetch(API_URL + '/api/inacbg/ws', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        "metadata": { "method": "search_procedures_inagrouper" },
                        "data": { "keyword": dataSplit[0] }
                    })
                });

                const response = await res.json();
                rawData = response.data.response.data;
                setCache('search_procedures_inagrouper:' + dataSplit[0], rawData);
            }

            if (rawData !== "EMPTY" && rawData.length > 0) {
                const item = rawData[0];
                const displayText = `${item.description} (${item.code})`;
                const uniqueId = item.code + '_idx_' + (Date.now() + i);
                const newOption = new Option(displayText, uniqueId, true, true);

                $(newOption).data('data', {
                    ...item,
                    id: uniqueId,
                    text: displayText
                });

                selectEl.append(newOption);
                if (dataSplit[1] > 0) {
                    $(newOption).data('procedure_qty', dataSplit[1]);
                }
            }
        } catch (err) {
            console.error("Gagal load prosedur:", err);
        }
    }
    selectEl.trigger('change');
}

// --- SUBMIT GROUPING IDRG ---
$('#form_diagnosa_IDRG').on('submit', async function (e) {
    e.preventDefault();
    e.stopPropagation();

    const procedureIDRG = [];
    $('#procedure-list-body tr').each(function () {
        const code = $(this).find('input[name="procedure_code[]"]').val();
        const qty = $(this).find('input[name="procedure_qty[]"]').val();
        procedureIDRG.push({ code, qty });
    });

    const no_sep = $('#nomor_sep').val();
    const listDiagnosaIDRG = diagnosaIDRG.join('#');
    const listProcedureIDRG = procedureIDRG
        .map(i => (Number(i.qty) > 1 ? `${i.code}+${i.qty}` : i.code))
        .join('#');
    console.log(listDiagnosaIDRG)
    console.log(listProcedureIDRG)
    // try {
    //     await claim({
    //         metadata: {
    //             method: "idrg_diagnosa_set",
    //             nomor_sep: no_sep
    //         },
    //         data: {
    //             diagnosa: listDiagnosaIDRG
    //         }
    //     });

    //     await claim({
    //         metadata: {
    //             method: "idrg_procedure_set",
    //             nomor_sep: no_sep
    //         },
    //         data: {
    //             procedure: listProcedureIDRG
    //         }
    //     });

    //     const gruper_IDRG = await claim({
    //         metadata: {
    //             method: "grouper",
    //             stage: "1",
    //             grouper: "idrg"
    //         },
    //         data: {
    //             nomor_sep: no_sep
    //         }
    //     });

    //     console.log(gruper_IDRG.data);

    //     if (gruper_IDRG?.data?.metadata?.code == "400") {
    //         Swal.fire({
    //             title: 'Nomor SEP: ' + no_sep + ' gagal di proses',
    //             text: gruper_IDRG.data.metadata.message,
    //             icon: 'warning',
    //             confirmButtonText: 'OK'
    //         });
    //         return;
    //     }

    //     const responseIdrg = gruper_IDRG?.data?.response_idrg;
    //     if (responseIdrg) {
    //         if (responseIdrg.mdc_number == "36") {
    //             ungroupableIDRG(responseIdrg, no_sep);
    //         } else {
    //             renderIDRG(responseIdrg, no_sep);
    //         }
    //     }
    // } catch (error) {
    //     console.error("Error grouping IDRG:", error);
    //     Swal.fire({
    //         title: 'Terjadi Kesalahan',
    //         text: 'Gagal memproses Grouping IDRG.',
    //         icon: 'error'
    //     });
    // }
});

export { procedure_set, diagnosa_set, get_idrg_diagnosa, get_idrg_procedure };