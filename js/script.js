const API_URL =
    "https://script.google.com/macros/s/AKfycbyOLDLBDk0vP6K4LxWnidAnul4VC9FPdEkqt038KL533phce_Eg3WPZYdvWrv465ZGqzQ/exec";


const App = {

    state: {
        data: null,
        chartScale: 1
    },


    toastTimer: null,


    init() {

        this.bindCommon();
        this.initGuest();

    },


    /* =========================
       COMMON
    ========================== */

    bindCommon() {

        const menu =
            document.getElementById("mobileMenu");

        if (menu) {

            menu.addEventListener("click", () => {

                const nav =
                    document.getElementById("guestNav");

                if (nav) {
                    nav.classList.toggle("open");
                }

            });

        }


        document
            .querySelectorAll("[data-close]")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.closeModal(
                        button.dataset.close
                    );

                });

            });


        document
            .querySelectorAll("[data-go]")
            .forEach(button => {

                button.addEventListener("click", () => {

                    this.navigateGuest(
                        button.dataset.go
                    );

                });

            });


        document
            .querySelectorAll(".modal")
            .forEach(modal => {

                modal.addEventListener("click", event => {

                    if (event.target === modal) {

                        modal.classList.remove("open");

                    }

                });

            });

    },


    /* =========================
       API
    ========================== */

    async request(action, payload = {}) {

        if (
            !API_URL ||
            API_URL.includes("PASTE_APPS_SCRIPT")
        ) {

            throw new Error(
                "API_URL belum dikonfigurasi."
            );

        }


        const response =
            await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type":
                        "text/plain;charset=utf-8"
                },

                body: JSON.stringify({
                    action,
                    payload
                })

            });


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
                "Respons server tidak valid."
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
       TOAST
    ========================== */

    showToast(message) {

        const toast =
            document.getElementById("toast");

        if (!toast) return;


        toast.textContent =
            message || "Selesai.";

        toast.classList.add("show");


        clearTimeout(this.toastTimer);


        this.toastTimer =
            setTimeout(() => {

                toast.classList.remove("show");

            }, 3000);

    },


    /* =========================
       MODAL
    ========================== */

    openModal(id) {

        const modal =
            document.getElementById(id);

        if (modal) {

            modal.classList.add("open");

        }

    },


    closeModal(id) {

        const modal =
            document.getElementById(id);

        if (modal) {

            modal.classList.remove("open");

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


    /* =========================
       ESCAPE
    ========================== */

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
       NAVIGATION
    ========================== */

    navigateGuest(section) {

        document
            .querySelectorAll(".page-section")
            .forEach(item => {

                item.classList.remove("active");

            });


        document
            .querySelectorAll(".nav-link")
            .forEach(item => {

                item.classList.remove("active");

            });


        const target =
            document.getElementById(section);


        if (target) {

            target.classList.add("active");

        }


        const link =
            document.querySelector(
                `[data-section="${section}"]`
            );


        if (link) {

            link.classList.add("active");

        }


        const nav =
            document.getElementById("guestNav");

        if (nav) {

            nav.classList.remove("open");

        }


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });


        if (
            window.location.hash !==
            `#${section}`
        ) {

            history.replaceState(
                null,
                "",
                `#${section}`
            );

        }

    },


    bindGuestNavigation() {

        document
            .querySelectorAll("[data-section]")
            .forEach(link => {

                link.addEventListener(
                    "click",
                    event => {

                        event.preventDefault();

                        this.navigateGuest(
                            link.dataset.section
                        );

                    }
                );

            });

    },


    /* =========================
       GUEST INIT
    ========================== */

    async initGuest() {

        this.bindGuestLogin();
        this.bindGuestNavigation();
        this.bindChartControls();


        const hash =
            window.location.hash
                .replace("#", "");


        if (
            hash &&
            document.getElementById(hash)
        ) {

            this.navigateGuest(hash);

        }


        try {

            const data =
                await this.request(
                    "guestDashboard"
                );


            this.state.data =
                data;


            this.renderGuest(data);

        } catch (error) {

            console.error(
                "GUEST ERROR:",
                error
            );

            this.showToast(
                error.message
            );

        }

    },


    /* =========================
       LOGIN
    ========================== */

    bindGuestLogin() {

        const button =
            document.getElementById(
                "openLogin"
            );


        const form =
            document.getElementById(
                "loginForm"
            );


        const passwordInput =
            document.getElementById(
                "loginPassword"
            );


        const passwordToggle =
            document.getElementById(
                "toggleLoginPassword"
            );


        if (button) {

            button.addEventListener(
                "click",
                () => {

                    this.openModal(
                        "loginModal"
                    );

                }
            );

        }


        /* =========================
           PASSWORD TOGGLE
        ========================== */

        if (
            passwordInput &&
            passwordToggle
        ) {

            passwordToggle.addEventListener(
                "click",
                () => {

                    const icon =
                        passwordToggle.querySelector("i");


                    const isPassword =
                        passwordInput.type ===
                        "password";


                    if (isPassword) {

                        passwordInput.type =
                            "text";


                        icon.classList.remove(
                            "bi-eye"
                        );

                        icon.classList.add(
                            "bi-eye-slash"
                        );


                        passwordToggle.setAttribute(
                            "aria-label",
                            "Sembunyikan password"
                        );

                        passwordToggle.setAttribute(
                            "title",
                            "Sembunyikan password"
                        );

                    } else {

                        passwordInput.type =
                            "password";


                        icon.classList.remove(
                            "bi-eye-slash"
                        );

                        icon.classList.add(
                            "bi-eye"
                        );


                        passwordToggle.setAttribute(
                            "aria-label",
                            "Lihat password"
                        );

                        passwordToggle.setAttribute(
                            "title",
                            "Lihat password"
                        );

                    }

                }
            );

        }


        if (!form) return;


        form.addEventListener(
            "submit",
            async event => {

                event.preventDefault();


                const usernameInput =
                    document.getElementById(
                        "loginUsername"
                    );


                const message =
                    document.getElementById(
                        "loginMessage"
                    );


                const username =
                    usernameInput?.value
                        .trim() || "";


                const password =
                    passwordInput?.value || "";


                if (
                    !username ||
                    !password
                ) {

                    if (message) {

                        message.textContent =
                            "Username dan password wajib diisi.";

                    }

                    return;

                }


                try {

                    if (message) {

                        message.textContent =
                            "Memeriksa login...";

                    }


                    sessionStorage.removeItem(
                        "adminSession"
                    );


                    const data =
                        await this.request(
                            "login",
                            {
                                username,
                                password
                            }
                        );


                    if (
                        !data ||
                        typeof data !== "object"
                    ) {

                        throw new Error(
                            "Data login dari server tidak valid."
                        );

                    }


                    sessionStorage.setItem(
                        "adminSession",
                        JSON.stringify(data)
                    );


                    const savedSession =
                        sessionStorage.getItem(
                            "adminSession"
                        );


                    if (!savedSession) {

                        throw new Error(
                            "Session login gagal disimpan."
                        );

                    }


                    window.location.replace(
                        "admin.html"
                    );

                } catch (error) {

                    console.error(
                        "LOGIN ERROR:",
                        error
                    );


                    if (message) {

                        message.textContent =
                            error.message ||
                            "Login gagal.";

                    }

                }

            }
        );

    },


    /* =========================
       GUEST RENDER
    ========================== */

    renderGuest(data) {

        const periods =
            data?.periods || [];


        const closed =
            periods.filter(
                item =>
                    item.status === "CLOSED"
            );


        const totalChicken =
            closed.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.initialStock || 0
                    ),
                0
            );


        const totalDead =
            closed.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.dead || 0
                    ),
                0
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


        const closedCount =
            document.getElementById(
                "guestClosedCount"
            );


        const totalChickenEl =
            document.getElementById(
                "guestTotalChicken"
            );


        const totalDeadEl =
            document.getElementById(
                "guestTotalDead"
            );


        const totalProfitEl =
            document.getElementById(
                "guestTotalProfit"
            );


        if (closedCount) {

            closedCount.textContent =
                this.formatNumber(
                    closed.length
                );

        }


        if (totalChickenEl) {

            totalChickenEl.textContent =
                this.formatNumber(
                    totalChicken
                );

        }


        if (totalDeadEl) {

            totalDeadEl.textContent =
                this.formatNumber(
                    totalDead
                );

        }


        if (totalProfitEl) {

            totalProfitEl.textContent =
                this.formatCurrency(
                    totalProfit
                );

        }


        this.renderGuestPeriods(
            periods
        );


        this.renderAnalysis(
            closed
        );

    },


    renderGuestPeriods(periods) {

        const container =
            document.getElementById(
                "guestPeriods"
            );


        if (!container) return;


        if (!periods.length) {

            container.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-calendar-x"></i>
                    <p>Belum ada data periode.</p>
                </div>
            `;

            return;

        }


        container.innerHTML =
            periods
                .map(period => {

                    const isClosed =
                        period.status ===
                        "CLOSED";


                    return `
                        <article class="period-card">

                            <div class="period-card-top">

                                <div>

                                    <h3>
                                        ${this.escape(
                                            period.name
                                        )}
                                    </h3>

                                    <div class="period-date">
                                        ${this.formatDate(
                                            period.startDate
                                        )}
                                        -
                                        ${this.formatDate(
                                            period.endDate
                                        )}
                                    </div>

                                </div>

                                <span class="status ${
                                    isClosed
                                        ? "status-closed"
                                        : "status-open"
                                }">
                                    ${
                                        isClosed
                                            ? "Selesai"
                                            : "Berjalan"
                                    }
                                </span>

                            </div>


                            <div class="period-info">

                                <div>
                                    <span>Stok Awal</span>

                                    <strong>
                                        ${this.formatNumber(
                                            period.initialStock
                                        )}
                                    </strong>
                                </div>


                                <div>
                                    <span>Stok Sisa</span>

                                    <strong>
                                        ${this.formatNumber(
                                            period.remainingStock
                                        )}
                                    </strong>
                                </div>


                                <div>
                                    <span>Ayam Mati</span>

                                    <strong>
                                        ${this.formatNumber(
                                            period.dead
                                        )}
                                    </strong>
                                </div>


                                <div>
                                    <span>Laba/Rugi</span>

                                    <strong>
                                        ${
                                            isClosed
                                                ? this.formatCurrency(
                                                    period.profit
                                                )
                                                : "-"
                                        }
                                    </strong>
                                </div>

                            </div>

                        </article>
                    `;

                })
                .join("");

    },


    /* =========================
       CHART CONTROL
    ========================== */

    bindChartControls() {

        const zoomIn =
            document.getElementById(
                "chartZoomIn"
            );


        const zoomOut =
            document.getElementById(
                "chartZoomOut"
            );


        const reset =
            document.getElementById(
                "chartReset"
            );


        if (zoomIn) {

            zoomIn.addEventListener(
                "click",
                () => {

                    this.state.chartScale =
                        Math.min(
                            3,
                            this.state.chartScale +
                                0.25
                        );


                    this.renderAnalysis(
                        this.getClosedPeriods()
                    );

                }
            );

        }


        if (zoomOut) {

            zoomOut.addEventListener(
                "click",
                () => {

                    this.state.chartScale =
                        Math.max(
                            0.5,
                            this.state.chartScale -
                                0.25
                        );


                    this.renderAnalysis(
                        this.getClosedPeriods()
                    );

                }
            );

        }


        if (reset) {

            reset.addEventListener(
                "click",
                () => {

                    this.state.chartScale =
                        1;


                    this.renderAnalysis(
                        this.getClosedPeriods()
                    );

                }
            );

        }

    },


    getClosedPeriods() {

        return (
            this.state.data?.periods ||
            []
        ).filter(
            item =>
                item.status === "CLOSED"
        );

    },


    /* =========================
       ANALYSIS
    ========================== */

    renderAnalysis(periods) {

        const chart =
            document.getElementById(
                "profitChart"
            );


        const tbody =
            document.getElementById(
                "analysisTableBody"
            );


        if (!chart || !tbody) return;


        if (!periods.length) {

            chart.innerHTML = `
                <div
                    class="empty-state"
                    style="margin:20px"
                >
                    <i class="bi bi-graph-up"></i>

                    <p>
                        Belum ada periode selesai
                        untuk dianalisa.
                    </p>
                </div>
            `;


            tbody.innerHTML = "";

            return;

        }


        tbody.innerHTML =
            periods
                .map(item => `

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
                            -
                            ${this.formatDate(
                                item.endDate
                            )}
                        </td>

                        <td>
                            ${this.formatNumber(
                                item.initialStock
                            )}
                        </td>

                        <td>
                            ${this.formatNumber(
                                item.dead
                            )}
                        </td>

                        <td>
                            ${this.formatCurrency(
                                item.profit
                            )}
                        </td>

                    </tr>

                `)
                .join("");


        this.drawChart(
            chart,
            periods
        );

    },


    drawChart(container, periods) {

        const width =
            Math.max(
                900,
                periods.length *
                    150 *
                    this.state.chartScale
            );


        const height = 390;

        const padding = 55;


        const valuesChicken =
            periods.map(
                item =>
                    Number(
                        item.initialStock || 0
                    )
            );


        const valuesDead =
            periods.map(
                item =>
                    Number(
                        item.dead || 0
                    )
            );


        const valuesProfit =
            periods.map(
                item =>
                    Number(
                        item.profit || 0
                    )
            );


        const maxChicken =
            Math.max(
                ...valuesChicken,
                1
            );


        const maxDead =
            Math.max(
                ...valuesDead,
                1
            );


        const maxProfit =
            Math.max(
                ...valuesProfit.map(
                    Math.abs
                ),
                1
            );


        const x = index => {

            if (periods.length === 1) {

                return width / 2;

            }


            return (
                padding +
                index *
                    (
                        (
                            width -
                            padding * 2
                        ) /
                        (
                            periods.length - 1
                        )
                    )
            );

        };


        const yChicken = value =>
            height -
            padding -
            (
                value /
                maxChicken
            ) *
            (
                height -
                padding * 2
            );


        const yDead = value =>
            height -
            padding -
            (
                value /
                maxDead
            ) *
            (
                height -
                padding * 2
            );


        const yProfit = value => {

            const center =
                height / 2;


            return (
                center -
                (
                    value /
                    maxProfit
                ) *
                (
                    (
                        height -
                        padding * 2
                    ) / 2
                )
            );

        };


        const chickenPoints =
            valuesChicken
                .map(
                    (value, index) =>
                        `${x(index)},${yChicken(value)}`
                )
                .join(" ");


        const deadPoints =
            valuesDead
                .map(
                    (value, index) =>
                        `${x(index)},${yDead(value)}`
                )
                .join(" ");


        const profitPoints =
            valuesProfit
                .map(
                    (value, index) =>
                        `${x(index)},${yProfit(value)}`
                )
                .join(" ");


        const labels =
            periods
                .map(
                    (item, index) => `

                        <text
                            x="${x(index)}"
                            y="${height - 18}"
                            text-anchor="middle"
                            font-size="11"
                            fill="#6c766d"
                        >
                            ${this.escape(
                                item.name
                            )}
                        </text>

                    `
                )
                .join("");


        const chickenDots =
            valuesChicken
                .map(
                    (value, index) => `

                        <circle
                            cx="${x(index)}"
                            cy="${yChicken(value)}"
                            r="4"
                            fill="#2876c7"
                        />

                    `
                )
                .join("");


        const deadDots =
            valuesDead
                .map(
                    (value, index) => `

                        <circle
                            cx="${x(index)}"
                            cy="${yDead(value)}"
                            r="4"
                            fill="#c54040"
                        />

                    `
                )
                .join("");


        const profitDots =
            valuesProfit
                .map(
                    (value, index) => `

                        <circle
                            cx="${x(index)}"
                            cy="${yProfit(value)}"
                            r="4"
                            fill="#2e8b57"
                        />

                    `
                )
                .join("");


        container.innerHTML = `

            <svg
                viewBox="0 0 ${width} ${height}"
                preserveAspectRatio="none"
            >

                <line
                    x1="${padding}"
                    y1="${height - padding}"
                    x2="${width - padding}"
                    y2="${height - padding}"
                    stroke="#dce4dc"
                />


                <line
                    x1="${padding}"
                    y1="${height / 2}"
                    x2="${width - padding}"
                    y2="${height / 2}"
                    stroke="#dce4dc"
                    stroke-dasharray="5 5"
                />


                <polyline
                    points="${chickenPoints}"
                    fill="none"
                    stroke="#2876c7"
                    stroke-width="3"
                />


                <polyline
                    points="${deadPoints}"
                    fill="none"
                    stroke="#c54040"
                    stroke-width="3"
                />


                <polyline
                    points="${profitPoints}"
                    fill="none"
                    stroke="#2e8b57"
                    stroke-width="3"
                />


                ${chickenDots}
                ${deadDots}
                ${profitDots}
                ${labels}

            </svg>

        `;

    }

};


document.addEventListener(
    "DOMContentLoaded",
    () => {

        App.init();

    }
);