const API_URL =
    "https://script.google.com/macros/s/AKfycbyOLDLBDk0vP6K4LxWnidAnul4VC9FPdEkqt038KL533phce_Eg3WPZYdvWrv465ZGqzQ/exec";


const App = {

    state: {
        data: null
    },


    toastTimer: null,


    /* =========================
       INIT
    ========================== */

    async init() {

        const session =
            this.getSession();


        if (!session) {

            window.location.replace(
                "index.html"
            );

            return;

        }


        const welcome =
            document.getElementById(
                "adminWelcome"
            );


        if (welcome) {

            welcome.textContent =
                `Login sebagai ${
                    session.name ||
                    session.username ||
                    "Admin"
                }`;

        }


        this.bindCommon();
        this.bindAdminNavigation();
        this.bindAdminForms();
        this.bindLogout();
        this.bindMobileMenu();


        await this.refreshAdmin();

    },


    /* =========================
       COMMON
    ========================== */

    bindCommon() {

        document
            .querySelectorAll("[data-close]")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => {

                        this.closeModal(
                            button.dataset.close
                        );

                    }
                );

            });


        document
            .querySelectorAll(".admin-modal")
            .forEach(modal => {

                modal.addEventListener(
                    "click",
                    event => {

                        if (
                            event.target ===
                            modal
                        ) {

                            modal.classList.remove(
                                "open"
                            );

                        }

                    }
                );

            });

    },


    /* =========================
       MOBILE
    ========================== */

    bindMobileMenu() {

        const button =
            document.getElementById(
                "adminMobileMenu"
            );


        const sidebar =
            document.getElementById(
                "adminSidebar"
            );


        if (
            !button ||
            !sidebar
        ) return;


        button.addEventListener(
            "click",
            () => {

                sidebar.classList.toggle(
                    "open"
                );

            }
        );

    },


    /* =========================
       API
    ========================== */

    async request(
        action,
        payload = {}
    ) {

        /*
         * SEMUA request dari halaman admin wajib membawa token sesi.
         * Sebelumnya hanya login yang menghasilkan token, tetapi
         * adminDashboard / createPeriod / transaksi / dll dikirim
         * tanpa token. Akibatnya backend menjalankan requireSession_()
         * lalu mengembalikan "Sesi login tidak ditemukan", dan halaman
         * admin melempar user kembali ke index.html.
         */
        const session = this.getSession();
        const token = session?.token || "";

        if (!token) {
            throw new Error(
                "Sesi login tidak ditemukan. Silakan login kembali."
            );
        }

        const requestPayload = {
            ...(payload || {}),
            token
        };

        const response =
            await fetch(
                API_URL,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "text/plain;charset=utf-8"
                    },

                    body: JSON.stringify({
                        action,
                        payload: requestPayload
                    })
                }
            );


        if (!response.ok) {

            throw new Error(
                `Server error (${response.status})`
            );

        }


        let result;


        try {

            result =
                await response.json();

        } catch {

            throw new Error(
                "Respons server tidak valid. Pastikan Apps Script mengembalikan JSON."
            );

        }


        if (
            !result ||
            result.success !== true
        ) {

            throw new Error(
                result?.message ||
                "Permintaan gagal."
            );

        }


        return result.data;

    },


    /* =========================
       SESSION
    ========================== */

    getSession() {

        try {

            const raw =
                sessionStorage.getItem(
                    "adminSession"
                );


            if (!raw) {

                return null;

            }


            const session =
                JSON.parse(raw);


            if (
                !session ||
                typeof session !== "object"
            ) {

                sessionStorage.removeItem(
                    "adminSession"
                );

                return null;

            }


            return session;

        } catch (error) {

            console.error(
                "SESSION ERROR:",
                error
            );


            sessionStorage.removeItem(
                "adminSession"
            );


            return null;

        }

    },


    /* =========================
       FORMAT
    ========================== */

    formatCurrency(value) {

        return new Intl.NumberFormat(
            "id-ID",
            {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0
            }
        ).format(
            Number(value || 0)
        );

    },


    formatNumber(value) {

        return new Intl.NumberFormat(
            "id-ID"
        ).format(
            Number(value || 0)
        );

    },


    formatDate(value) {

        if (!value) return "-";


        const date =
            new Date(value);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return value;

        }


        return date.toLocaleDateString(
            "id-ID",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );

    },


    escape(value) {

        return String(value ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");

    },


    escapeAttribute(value) {

        return this.escape(value);

    },


    /* =========================
       MODAL
    ========================== */

    openModal(id) {

        const modal =
            document.getElementById(id);


        if (modal) {

            modal.classList.add(
                "open"
            );

        }

    },


    closeModal(id) {

        const modal =
            document.getElementById(id);


        if (modal) {

            modal.classList.remove(
                "open"
            );

        }

    },


    /* =========================
       TOAST
    ========================== */

    showToast(message) {

        const toast =
            document.getElementById(
                "toast"
            );


        if (!toast) return;


        toast.textContent =
            message || "Selesai.";


        toast.classList.add(
            "show"
        );


        clearTimeout(
            this.toastTimer
        );


        this.toastTimer =
            setTimeout(
                () => {

                    toast.classList.remove(
                        "show"
                    );

                },
                3000
            );

    },


    /* =========================
       NAVIGATION
    ========================== */

    bindAdminNavigation() {

        document
            .querySelectorAll(
                "[data-admin-section]"
            )
            .forEach(link => {

                link.addEventListener(
                    "click",
                    event => {

                        event.preventDefault();


                        const section =
                            link.dataset
                                .adminSection;


                        document
                            .querySelectorAll(
                                ".admin-section"
                            )
                            .forEach(item => {

                                item.classList.remove(
                                    "active"
                                );

                            });


                        document
                            .querySelectorAll(
                                "[data-admin-section]"
                            )
                            .forEach(item => {

                                item.classList.remove(
                                    "active"
                                );

                            });


                        const target =
                            document.getElementById(
                                section
                            );


                        if (target) {

                            target.classList.add(
                                "active"
                            );

                        }


                        link.classList.add(
                            "active"
                        );


                        const sidebar =
                            document.getElementById(
                                "adminSidebar"
                            );


                        if (sidebar) {

                            sidebar.classList.remove(
                                "open"
                            );

                        }


                        window.scrollTo({
                            top: 0,
                            behavior: "smooth"
                        });

                    }
                );

            });

    },


    /* =========================
       LOGOUT
    ========================== */

    bindLogout() {

        const button =
            document.getElementById(
                "logoutButton"
            );


        if (!button) return;


        button.addEventListener(
            "click",
            () => {

                const ok =
                    window.confirm(
                        "Yakin ingin logout?"
                    );


                if (!ok) return;


                sessionStorage.removeItem(
                    "adminSession"
                );


                window.location.replace(
                    "index.html"
                );

            }
        );

    },


    /* =========================
       ADMIN FORMS
    ========================== */

    bindAdminForms() {

        /* PERIOD */

        const periodForm =
            document.getElementById(
                "periodForm"
            );


        if (periodForm) {

            periodForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createPeriod",
                            {
                                name:
                                    document
                                        .getElementById(
                                            "periodName"
                                        )
                                        .value
                                        .trim(),

                                startDate:
                                    document
                                        .getElementById(
                                            "periodStart"
                                        )
                                        .value,

                                endDate:
                                    document
                                        .getElementById(
                                            "periodEnd"
                                        )
                                        .value
                            }
                        );


                        periodForm.reset();


                        this.showToast(
                            "Periode berhasil dibuat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* ANIMAL TYPE */

        const animalTypeForm =
            document.getElementById(
                "animalTypeForm"
            );


        if (animalTypeForm) {

            animalTypeForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createAnimalType",
                            {
                                name:
                                    document
                                        .getElementById(
                                            "animalTypeName"
                                        )
                                        .value
                                        .trim(),

                                description:
                                    document
                                        .getElementById(
                                            "animalTypeDescription"
                                        )
                                        .value
                                        .trim()
                            }
                        );


                        animalTypeForm.reset();


                        this.showToast(
                            "Jenis ternak berhasil disimpan."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* PERIOD ANIMAL */

        const periodAnimalForm =
            document.getElementById(
                "periodAnimalForm"
            );


        if (periodAnimalForm) {

            periodAnimalForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "addPeriodAnimal",
                            {
                                periodId:
                                    document
                                        .getElementById(
                                            "periodAnimalPeriodId"
                                        )
                                        .value,

                                animalTypeId:
                                    document
                                        .getElementById(
                                            "periodAnimalType"
                                        )
                                        .value,

                                quantity:
                                    Number(
                                        document
                                            .getElementById(
                                                "periodAnimalQuantity"
                                            )
                                            .value
                                    ),

                                costPerHead:
                                    Number(
                                        document
                                            .getElementById(
                                                "periodAnimalCost"
                                            )
                                            .value
                                    )
                            }
                        );


                        this.closeModal(
                            "periodAnimalModal"
                        );


                        periodAnimalForm.reset();


                        this.showToast(
                            "Ternak berhasil ditambahkan ke periode."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* SALE */

        const saleForm =
            document.getElementById(
                "saleForm"
            );


        if (saleForm) {

            saleForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createSale",
                            {
                                buyerName:
                                    document
                                        .getElementById(
                                            "buyerName"
                                        )
                                        .value
                                        .trim(),

                                buyerPhone:
                                    document
                                        .getElementById(
                                            "buyerPhone"
                                        )
                                        .value
                                        .trim(),

                                quantity:
                                    Number(
                                        document
                                            .getElementById(
                                                "saleQuantity"
                                            )
                                            .value
                                    ),

                                pricePerHead:
                                    Number(
                                        document
                                            .getElementById(
                                                "salePrice"
                                            )
                                            .value
                                    )
                            }
                        );


                        saleForm.reset();


                        this.showToast(
                            "Penjualan berhasil dicatat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* ADJUSTMENT */

        const adjustmentForm =
            document.getElementById(
                "animalAdjustmentForm"
            );


        if (adjustmentForm) {

            adjustmentForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createAnimalAdjustment",
                            {
                                type:
                                    document
                                        .getElementById(
                                            "animalAdjustmentType"
                                        )
                                        .value
                                        .trim(),

                                quantity:
                                    Number(
                                        document
                                            .getElementById(
                                                "animalAdjustmentQuantity"
                                            )
                                            .value
                                    ),

                                note:
                                    document
                                        .getElementById(
                                            "animalAdjustmentNote"
                                        )
                                        .value
                                        .trim()
                            }
                        );


                        adjustmentForm.reset();


                        this.showToast(
                            "Pengurangan ternak berhasil dicatat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* OPERATIONAL */

        const operationalForm =
            document.getElementById(
                "operationalForm"
            );


        if (operationalForm) {

            operationalForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createOperational",
                            {
                                category:
                                    document
                                        .getElementById(
                                            "operationalCategory"
                                        )
                                        .value
                                        .trim(),

                                amount:
                                    Number(
                                        document
                                            .getElementById(
                                                "operationalAmount"
                                            )
                                            .value
                                    ),

                                note:
                                    document
                                        .getElementById(
                                            "operationalNote"
                                        )
                                        .value
                                        .trim()
                            }
                        );


                        operationalForm.reset();


                        this.showToast(
                            "Operasional berhasil dicatat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* OTHER SALE */

        const otherSaleForm =
            document.getElementById(
                "otherSaleForm"
            );


        if (otherSaleForm) {

            otherSaleForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createOtherSale",
                            {
                                name:
                                    document
                                        .getElementById(
                                            "otherSaleName"
                                        )
                                        .value
                                        .trim(),

                                quantity:
                                    Number(
                                        document
                                            .getElementById(
                                                "otherSaleQuantity"
                                            )
                                            .value
                                    ),

                                amount:
                                    Number(
                                        document
                                            .getElementById(
                                                "otherSaleAmount"
                                            )
                                            .value
                                    ),

                                note:
                                    document
                                        .getElementById(
                                            "otherSaleNote"
                                        )
                                        .value
                                        .trim()
                            }
                        );


                        otherSaleForm.reset();


                        const quantity =
                            document.getElementById(
                                "otherSaleQuantity"
                            );


                        if (quantity) {

                            quantity.value = 1;

                        }


                        this.showToast(
                            "Penjualan lainnya berhasil dicatat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* EMPLOYEE */

        const employeeForm =
            document.getElementById(
                "employeeForm"
            );


        if (employeeForm) {

            employeeForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createEmployee",
                            {
                                name:
                                    document
                                        .getElementById(
                                            "employeeName"
                                        )
                                        .value
                                        .trim(),

                                position:
                                    document
                                        .getElementById(
                                            "employeePosition"
                                        )
                                        .value
                                        .trim(),

                                phone:
                                    document
                                        .getElementById(
                                            "employeePhone"
                                        )
                                        .value
                                        .trim()
                            }
                        );


                        employeeForm.reset();


                        this.showToast(
                            "Karyawan berhasil ditambahkan."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* SALARY */

        const salaryForm =
            document.getElementById(
                "salaryForm"
            );


        if (salaryForm) {

            salaryForm.addEventListener(
                "submit",
                async event => {

                    event.preventDefault();


                    try {

                        await this.request(
                            "createSalary",
                            {
                                employeeId:
                                    document
                                        .getElementById(
                                            "salaryEmployee"
                                        )
                                        .value,

                                amount:
                                    Number(
                                        document
                                            .getElementById(
                                                "salaryAmount"
                                            )
                                            .value
                                    )
                            }
                        );


                        salaryForm.reset();


                        this.showToast(
                            "Gaji berhasil dicatat."
                        );


                        await this.refreshAdmin();

                    } catch (error) {

                        this.showToast(
                            error.message
                        );

                    }

                }
            );

        }


        /* OPEN ADD ANIMAL MODAL */

        const openAnimal =
            document.getElementById(
                "openAnimalModalButton"
            );


        if (openAnimal) {

            openAnimal.addEventListener(
                "click",
                () => {

                    const active =
                        (
                            this.state.data?.periods ||
                            []
                        ).find(
                            item =>
                                item.status ===
                                "OPEN"
                        );


                    if (!active) {

                        this.showToast(
                            "Tidak ada periode yang sedang berjalan."
                        );

                        return;

                    }


                    this.openAddAnimal(
                        active.id
                    );

                }
            );

        }

    },


    /* =========================
       REFRESH
    ========================== */

    async refreshAdmin() {

        try {

            const data =
                await this.request(
                    "adminDashboard"
                );


            this.state.data =
                data;


            this.renderDashboard(
                data
            );


            this.renderAnimalTypes(
                data.animalTypes || []
            );


            this.renderPeriods(
                data.periods || []
            );


            this.renderPeriodDetails(
                data
            );


            this.renderEmployees(
                data.employees || []
            );


            this.renderSalaries(
                data.salaries || []
            );


            this.renderAnalysisAdmin(
                data.periods || []
            );

        } catch (error) {

            console.error(
                "ADMIN DASHBOARD ERROR:",
                error
            );


            this.showToast(
                error.message
            );


            const message =
                String(
                    error.message || ""
                ).toLowerCase();


            const authError =
                message.includes("login") ||
                message.includes("unauthorized") ||
                message.includes("unauthorised") ||
                message.includes("tidak berwenang") ||
                message.includes("session") ||
                message.includes("sesi");


            if (authError) {

                sessionStorage.removeItem(
                    "adminSession"
                );


                window.location.replace(
                    "index.html"
                );

            }

        }

    },


    /* =========================
       DASHBOARD
    ========================== */

    renderDashboard(data) {

        const periods =
            data.periods || [];


        const employees =
            data.employees || [];


        const activePeriods =
            periods.filter(
                item =>
                    item.status === "OPEN"
            );


        const chicken =
            activePeriods.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.remainingStock || 0
                    ),
                0
            );


        const profit =
            periods
                .filter(
                    item =>
                        item.status ===
                        "CLOSED"
                )
                .reduce(
                    (sum, item) =>
                        sum +
                        Number(
                            item.profit || 0
                        ),
                    0
                );


        const activePeriodEl =
            document.getElementById(
                "dashActivePeriod"
            );


        const chickenEl =
            document.getElementById(
                "dashChicken"
            );


        const employeeEl =
            document.getElementById(
                "dashEmployee"
            );


        const profitEl =
            document.getElementById(
                "dashProfit"
            );


        if (activePeriodEl) {

            activePeriodEl.textContent =
                this.formatNumber(
                    activePeriods.length
                );

        }


        if (chickenEl) {

            chickenEl.textContent =
                this.formatNumber(
                    chicken
                );

        }


        if (employeeEl) {

            employeeEl.textContent =
                this.formatNumber(
                    employees.filter(
                        item =>
                            item.active
                    ).length
                );

        }


        if (profitEl) {

            profitEl.textContent =
                this.formatCurrency(
                    profit
                );

        }

    },


    /* =========================
       ANIMAL TYPES
    ========================== */

    renderAnimalTypes(types) {

        const tbody =
            document.getElementById(
                "animalTypesBody"
            );


        if (!tbody) return;


        tbody.innerHTML =
            types.map(
                item => `

                    <tr>

                        <td>
                            ${this.escape(
                                item.name
                            )}
                        </td>

                        <td>
                            ${this.escape(
                                item.description ||
                                "-"
                            )}
                        </td>

                        <td>

                            <span class="status ${
                                item.active
                                    ? "status-on"
                                    : "status-off"
                            }">

                                ${
                                    item.active
                                        ? "Aktif"
                                        : "Nonaktif"
                                }

                            </span>

                        </td>

                    </tr>

                `
            ).join("");

    },


    /* =========================
       PERIODS
    ========================== */

    renderPeriods(periods) {

        const tbody =
            document.getElementById(
                "adminPeriodsBody"
            );


        if (!tbody) return;


        tbody.innerHTML =
            periods.map(
                item => `

                    <tr>

                        <td>
                            ${this.escape(
                                item.name
                            )}
                        </td>

                        <td>
                            ${this.formatDate(
                                item.startDate
                            )}
                        </td>

                        <td>
                            ${this.formatDate(
                                item.endDate
                            )}
                        </td>

                        <td>

                            <span class="status ${
                                item.status === "OPEN"
                                    ? "status-open"
                                    : "status-closed"
                            }">

                                ${
                                    item.status === "OPEN"
                                        ? "Berjalan"
                                        : "Selesai"
                                }

                            </span>

                        </td>

                        <td>
                            ${this.formatNumber(
                                item.initialStock
                            )}
                        </td>

                        <td>
                            ${this.formatNumber(
                                item.remainingStock
                            )}
                        </td>

                        <td>

                            <div class="action-buttons">

                                ${
                                    item.status === "OPEN"
                                        ? `

                                            <button
                                                class="admin-btn small outline"
                                                onclick="App.openAddAnimal('${this.escapeAttribute(item.id)}')"
                                            >
                                                <i class="bi bi-plus"></i>
                                                Ternak
                                            </button>


                                            <button
                                                class="admin-btn small primary"
                                                onclick="App.closePeriod('${this.escapeAttribute(item.id)}')"
                                            >
                                                <i class="bi bi-check2-circle"></i>
                                                Tutup
                                            </button>

                                        `
                                        : `

                                            <span class="status status-closed">
                                                Closed
                                            </span>

                                        `
                                }

                            </div>

                        </td>

                    </tr>

                `
            ).join("");

    },


    /* =========================
       OPEN ADD ANIMAL
    ========================== */

    openAddAnimal(periodId) {

        const period =
            (
                this.state.data?.periods ||
                []
            ).find(
                item =>
                    String(item.id) ===
                    String(periodId)
            );


        if (!period) {

            this.showToast(
                "Periode tidak ditemukan."
            );

            return;

        }


        const periodIdInput =
            document.getElementById(
                "periodAnimalPeriodId"
            );


        const title =
            document.getElementById(
                "periodAnimalTitle"
            );


        const select =
            document.getElementById(
                "periodAnimalType"
            );


        if (periodIdInput) {

            periodIdInput.value =
                periodId;

        }


        if (title) {

            title.textContent =
                `Periode: ${period.name}`;

        }


        if (select) {

            select.innerHTML =
                (
                    this.state.data
                        ?.animalTypes ||
                    []
                )
                    .filter(
                        item =>
                            item.active
                    )
                    .map(
                        item => `

                            <option
                                value="${this.escapeAttribute(
                                    item.id
                                )}"
                            >
                                ${this.escape(
                                    item.name
                                )}
                            </option>

                        `
                    )
                    .join("");

        }


        this.openModal(
            "periodAnimalModal"
        );

    },


    /* =========================
       CLOSE PERIOD
    ========================== */

    async closePeriod(periodId) {

        const period =
            (
                this.state.data?.periods ||
                []
            ).find(
                item =>
                    String(item.id) ===
                    String(periodId)
            );


        if (!period) return;


        const ok =
            window.confirm(
                `Tutup periode "${period.name}"?\n\n` +
                `Setelah ditutup, laba/rugi periode ` +
                `akan dikunci berdasarkan data transaksi.`
            );


        if (!ok) return;


        try {

            await this.request(
                "closePeriod",
                {
                    periodId
                }
            );


            this.showToast(
                "Periode berhasil ditutup."
            );


            await this.refreshAdmin();

        } catch (error) {

            this.showToast(
                error.message
            );

        }

    },


    /* =========================
       PERIOD DETAILS
    ========================== */

    renderPeriodDetails(data) {

        const active =
            (
                data.periods || []
            ).find(
                item =>
                    item.status === "OPEN"
            );


        const label =
            document.getElementById(
                "activePeriodLabel"
            );


        if (label) {

            label.textContent =
                active
                    ? `Periode aktif: ${active.name} | ` +
                      `Sisa stok: ${this.formatNumber(
                          active.remainingStock
                      )} ekor`
                    : "Tidak ada periode yang sedang berjalan.";

        }


        const sales =
            data.sales || [];


        const adjustments =
            data.adjustments || [];


        const operational =
            data.operational || [];


        const otherSales =
            data.otherSales || [];


        const salesBody =
            document.getElementById(
                "salesBody"
            );


        if (salesBody) {

            salesBody.innerHTML =
                sales
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.formatDate(
                                        item.date
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.buyerName
                                    )}
                                </td>

                                <td>
                                    ${this.formatNumber(
                                        item.quantity
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.pricePerHead
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.total
                                    )}
                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }


        const adjustmentsBody =
            document.getElementById(
                "animalAdjustmentsBody"
            );


        if (adjustmentsBody) {

            adjustmentsBody.innerHTML =
                adjustments
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.formatDate(
                                        item.date
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.type
                                    )}
                                </td>

                                <td>
                                    ${this.formatNumber(
                                        item.quantity
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.note ||
                                        "-"
                                    )}
                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }


        const operationalBody =
            document.getElementById(
                "operationalBody"
            );


        if (operationalBody) {

            operationalBody.innerHTML =
                operational
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.formatDate(
                                        item.date
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.category
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.amount
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.note ||
                                        "-"
                                    )}
                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }


        const otherSalesBody =
            document.getElementById(
                "otherSalesBody"
            );


        if (otherSalesBody) {

            otherSalesBody.innerHTML =
                otherSales
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.formatDate(
                                        item.date
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.name
                                    )}
                                </td>

                                <td>
                                    ${this.formatNumber(
                                        item.quantity
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.amount
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.note ||
                                        "-"
                                    )}
                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }

    },


    /* =========================
       EMPLOYEE
    ========================== */

    renderEmployees(employees) {

        const tbody =
            document.getElementById(
                "employeesBody"
            );


        if (tbody) {

            tbody.innerHTML =
                employees
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.escape(
                                        item.name
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.position
                                    )}
                                </td>

                                <td>
                                    ${this.escape(
                                        item.phone ||
                                        "-"
                                    )}
                                </td>

                                <td>

                                    <span class="status ${
                                        item.active
                                            ? "status-on"
                                            : "status-off"
                                    }">

                                        ${
                                            item.active
                                                ? "Aktif"
                                                : "Nonaktif"
                                        }

                                    </span>

                                </td>

                                <td>

                                    <button
                                        class="admin-btn small outline"
                                        onclick="App.toggleEmployee(
                                            '${this.escapeAttribute(
                                                item.id
                                            )}',
                                            ${Boolean(
                                                item.active
                                            )}
                                        )"
                                    >

                                        ${
                                            item.active
                                                ? "Nonaktifkan"
                                                : "Aktifkan"
                                        }

                                    </button>

                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }


        const select =
            document.getElementById(
                "salaryEmployee"
            );


        if (select) {

            const activeEmployees =
                employees.filter(
                    item =>
                        item.active
                );


            select.innerHTML = `

                <option value="">
                    Pilih karyawan
                </option>

                ${
                    activeEmployees
                        .map(
                            item => `

                                <option
                                    value="${this.escapeAttribute(
                                        item.id
                                    )}"
                                >
                                    ${this.escape(
                                        item.name
                                    )}
                                    -
                                    ${this.escape(
                                        item.position
                                    )}
                                </option>

                            `
                        )
                        .join("")
                }

            `;

        }

    },


    /* =========================
       SALARY
    ========================== */

    renderSalaries(salaries) {

        const tbody =
            document.getElementById(
                "salariesBody"
            );


        if (!tbody) return;


        tbody.innerHTML =
            salaries
                .map(
                    item => `

                        <tr>

                            <td>
                                ${this.escape(
                                    item.employeeName
                                )}
                            </td>

                            <td>
                                ${this.formatCurrency(
                                    item.amount
                                )}
                            </td>

                        </tr>

                    `
                )
                .join("");

    },


    async toggleEmployee(
        employeeId,
        active
    ) {

        try {

            await this.request(
                "setEmployeeStatus",
                {
                    employeeId,
                    active
                }
            );


            this.showToast(
                "Status karyawan diperbarui."
            );


            await this.refreshAdmin();

        } catch (error) {

            this.showToast(
                error.message
            );

        }

    },


    /* =========================
       ANALYSIS
    ========================== */

    renderAnalysisAdmin(periods) {

        const closed =
            periods.filter(
                item =>
                    item.status ===
                    "CLOSED"
            );


        const totalProfit =
            closed.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.profit || 0
                    ),
                0
            );


        const totalSales =
            closed.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.sales || 0
                    ),
                0
            );


        const totalOperational =
            closed.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.operational || 0
                    ),
                0
            );


        const cards =
            document.getElementById(
                "adminAnalysisCards"
            );


        if (cards) {

            cards.innerHTML = `

                <div class="admin-stat-card">

                    <div>
                        <span>Periode Selesai</span>

                        <strong>
                            ${this.formatNumber(
                                closed.length
                            )}
                        </strong>
                    </div>

                    <i class="bi bi-calendar-check"></i>

                </div>


                <div class="admin-stat-card">

                    <div>
                        <span>Total Penjualan</span>

                        <strong>
                            ${this.formatCurrency(
                                totalSales
                            )}
                        </strong>
                    </div>

                    <i class="bi bi-cart-check"></i>

                </div>


                <div class="admin-stat-card">

                    <div>
                        <span>Total Operasional</span>

                        <strong>
                            ${this.formatCurrency(
                                totalOperational
                            )}
                        </strong>
                    </div>

                    <i class="bi bi-wallet2"></i>

                </div>


                <div class="admin-stat-card">

                    <div>
                        <span>Total Laba/Rugi</span>

                        <strong>
                            ${this.formatCurrency(
                                totalProfit
                            )}
                        </strong>
                    </div>

                    <i class="bi bi-cash-stack"></i>

                </div>

            `;

        }


        const body =
            document.getElementById(
                "adminAnalysisBody"
            );


        if (body) {

            body.innerHTML =
                closed
                    .map(
                        item => `

                            <tr>

                                <td>
                                    ${this.escape(
                                        item.name
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.animalCapital
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.sales
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.otherSales
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.operational
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.salary
                                    )}
                                </td>

                                <td>
                                    ${this.formatCurrency(
                                        item.profit
                                    )}
                                </td>

                            </tr>

                        `
                    )
                    .join("");

        }

    }

};


document.addEventListener(
    "DOMContentLoaded",
    () => {

        App.init();

    }
);