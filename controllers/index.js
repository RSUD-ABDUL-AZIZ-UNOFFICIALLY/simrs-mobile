const Users = require('../modelsMongoose/Users');
const Menus = require('../modelsMongoose/Menus');
const { head } = require('../routes');
module.exports = {
    login: (req, res) => {
        let data = {
            title: "login | SIMRS",
        };
        res.render("./auth/login", data);
    },
    dashboard: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
        };

        res.render("./dashboard/index", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering dashboard/index.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    menu: async (req, res) => {
        let findUser = await await Users.aggregate([
            {
                // 1. Cari user yang sesuai
                $match: {
                    username: req.user.username,
                    'akses': { $exists: true, $ne: {} }
                }
            },
            {
                // 2. Ubah objek 'akses' menjadi array [ {k: "penyakit", v: "true"}, ... ]
                $project: {
                    aksesArray: { $objectToArray: "$akses" }
                }
            },
            {
                // 3. Filter array tersebut, ambil yang value-nya (v) adalah "true"
                $project: {
                    aksesFiltered: {
                        $filter: {
                            input: "$aksesArray",
                            as: "item",
                            cond: { $eq: ["$$item.v", "true"] }
                        }
                    }
                }
            },
            {
                // 4. Ubah kembali array yang sudah difilter menjadi objek
                $project: {
                    _id: 0,
                    akses: { $arrayToObject: "$aksesFiltered" }
                }
            }
        ]);
        let findMenu = await Menus.find({ hak_akses: Object.keys(findUser[0].akses) });
        let data = {
            title: "Menu Utama | SIMRS",
        };
        data.dataMenu = findMenu.map(x => x.menu).join('');
        data.menus = findMenu.map(x => x.dataMenu);
        res.render("./menus/menu-grid", data, (err, menuGridHtml) => {
            if (err) {
                console.error("Error rendering menu-grid.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = menuGridHtml;
            res.render("./layouts/main", data);
        });
    },
    inacbg_klaim: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            script: ["/asset/js/inacbg_klaim.js"]
        };

        res.render("./dashboard/inacbg_klaim", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering dashboard/inacbg_klaim.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },

    inacbg_klaim: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            script: ["/asset/js/inacbg_klaim.js"]
        };

        res.render("./dashboard/inacbg_klaim", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering dashboard/inacbg_klaim.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    inacbg_klaim_kirim: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            hrefhead: ["https://cdn.jsdelivr.net/npm/select2@4.2.0/dist/css/select2.min.css", "/asset/css/diagnosa.css", "/asset/css/idrg.css"],
            script: ["/asset/js/inacbg_klaim_kirim.js", "/asset/js/diagnosa.js", "/asset/js/idrg_klaim.js", "/asset/js/inacbg.js"]
        };

        res.render("./dashboard/inacbg_klaim_kirim", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering dashboard/inacbg_klaim_kirim.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    diagnosa: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            hrefhead: ["https://cdn.jsdelivr.net/npm/select2@4.2.0/dist/css/select2.min.css", "/asset/css/idrg.css"],
            script: []
        };

        res.render("./dashboard/idrg_klaim", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering dashboard/inacbg_klaim_kirim.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    rajal: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            script: ["/asset/js/rajal.js"]
        };

        res.render("./dashboard/rajal_list", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    rajal_soap: (req, res) => {
        let data = {
            title: "Dashboard | SIMRS",
            script: ["/asset/js/soap.js"]
        };

        res.render("./rajal/soap", data, (err, dashboardHtml) => {
            if (err) {
                console.error("Error rendering:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = dashboardHtml;
            res.render("./layouts/main", data);
        });
    },
    rajal_visus: (req, res) => {
        let data = {
            title: "Pemeriksaan Visus dan Refraksi | SIMRS",
            script: ["/asset/js/visus.js"] // Add any specific JS for visus page if needed
        };

        res.render("./rajal/visus", data, (err, visusHtml) => {
            if (err) {
                console.error("Error rendering views/rajal/visus.ejs:", err);
                return res.status(500).send("Internal Server Error");
            }

            data.body = visusHtml;
            res.render("./layouts/main", data);
        });
    }
}