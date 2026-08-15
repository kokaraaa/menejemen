const CONFIG = {
  SPREADSHEET_ID: "1zeCstwlbVFiKmKad9lSVOAF7AFAz-LrHY0JTnyRuHq0",
  DEFAULT_ADMIN_USERNAME: "iqy",
  DEFAULT_ADMIN_PASSWORD: "121819"
};

const SHEETS = {
  USERS: "Users",
  ANIMAL_TYPES: "AnimalTypes",
  PERIODS: "Periods",
  PERIOD_ANIMALS: "PeriodAnimals",
  SALES: "Sales",
  ADJUSTMENTS: "Adjustments",
  OPERATIONAL: "Operational",
  OTHER_SALES: "OtherSales",
  EMPLOYEES: "Employees",
  SALARIES: "Salaries"
};

const HEADERS = {
  Users: [
    "id",
    "username",
    "password"
  ],

  AnimalTypes: [
    "id",
    "name",
    "description",
    "active",
    "createdAt"
  ],

  Periods: [
    "id",
    "name",
    "startDate",
    "endDate",
    "status",
    "closedAt",
    "initialStock",
    "remainingStock",
    "dead",
    "consumption",
    "animalCapital",
    "sales",
    "otherSales",
    "operational",
    "salary",
    "profit",
    "createdAt"
  ],

  PeriodAnimals: [
    "id",
    "periodId",
    "animalTypeId",
    "quantity",
    "costPerHead",
    "totalCost",
    "createdAt"
  ],

  Sales: [
    "id",
    "periodId",
    "date",
    "buyerName",
    "buyerPhone",
    "quantity",
    "pricePerHead",
    "total",
    "createdAt"
  ],

  Adjustments: [
    "id",
    "periodId",
    "date",
    "type",
    "quantity",
    "note",
    "createdAt"
  ],

  Operational: [
    "id",
    "periodId",
    "date",
    "category",
    "amount",
    "note",
    "createdAt"
  ],

  OtherSales: [
    "id",
    "periodId",
    "date",
    "name",
    "quantity",
    "amount",
    "note",
    "createdAt"
  ],

  Employees: [
    "id",
    "name",
    "position",
    "phone",
    "active",
    "createdAt"
  ],

  Salaries: [
    "id",
    "periodId",
    "employeeId",
    "amount",
    "createdAt"
  ]
};


/* =========================================================
   WEB APP
========================================================= */

function doGet() {
  try {
    setupDatabase();

    return json_({
      success: true,
      message: "Pembukuan Peternakan API aktif"
    });

  } catch (error) {

    return json_({
      success: false,
      message: error.message
    });
  }
}


function doPost(e) {
  try {

    setupDatabase();

    const request = JSON.parse(
      e &&
      e.postData &&
      e.postData.contents
        ? e.postData.contents
        : "{}"
    );

    const action = request.action;
    const payload = request.payload || {};

    const result = routeAction_(
      action,
      payload
    );

    return json_(result);

  } catch (error) {

    return json_({
      success: false,
      message: error.message
    });
  }
}


/* =========================================================
   ROUTER
========================================================= */

function routeAction_(action, payload) {

  switch (action) {

    case "login":
      return login_(payload);

    case "guestDashboard":
      return {
        success: true,
        data: getGuestDashboard_()
      };

    case "adminDashboard":
      requireSession_(payload);

      return {
        success: true,
        data: getAdminDashboard_()
      };

    case "createPeriod":
      requireSession_(payload);
      return createPeriod_(payload);

    case "createAnimalType":
      requireSession_(payload);
      return createAnimalType_(payload);

    case "addPeriodAnimal":
      requireSession_(payload);
      return addPeriodAnimal_(payload);

    case "createSale":
      requireSession_(payload);
      return createSale_(payload);

    case "createAnimalAdjustment":
      requireSession_(payload);
      return createAnimalAdjustment_(payload);

    case "createOperational":
      requireSession_(payload);
      return createOperational_(payload);

    case "createOtherSale":
      requireSession_(payload);
      return createOtherSale_(payload);

    case "createEmployee":
      requireSession_(payload);
      return createEmployee_(payload);

    case "setEmployeeStatus":
      requireSession_(payload);
      return setEmployeeStatus_(payload);

    case "createSalary":
      requireSession_(payload);
      return createSalary_(payload);

    case "closePeriod":
      requireSession_(payload);
      return closePeriod_(payload);

    case "getUsers":
      requireSession_(payload);

      return {
        success: true,
        data: getUsers_()
      };

    case "resetUserPassword":
      requireSession_(payload);
      return resetUserPassword_(payload);

    default:
      throw new Error(
        "Action tidak dikenal: " + action
      );
  }
}


/* =========================================================
   JSON / SPREADSHEET
========================================================= */

function json_(data) {

  return ContentService
    .createTextOutput(
      JSON.stringify(data)
    )
    .setMimeType(
      ContentService.MimeType.JSON
    );
}


function getSpreadsheet_() {

  if (!CONFIG.SPREADSHEET_ID) {

    throw new Error(
      "SPREADSHEET_ID belum dikonfigurasi."
    );
  }

  return SpreadsheetApp.openById(
    CONFIG.SPREADSHEET_ID
  );
}


function getSheet_(name, headers) {

  const ss = getSpreadsheet_();

  let sheet = ss.getSheetByName(name);

  const finalHeaders =
    HEADERS[name] ||
    headers ||
    [];

  if (!sheet) {

    sheet = ss.insertSheet(name);

    if (finalHeaders.length > 0) {

      sheet
        .getRange(
          1,
          1,
          1,
          finalHeaders.length
        )
        .setValues([
          finalHeaders
        ]);
    }

    return sheet;
  }

  if (
    sheet.getLastRow() === 0 &&
    finalHeaders.length > 0
  ) {

    sheet
      .getRange(
        1,
        1,
        1,
        finalHeaders.length
      )
      .setValues([
        finalHeaders
      ]);
  }

  ensureHeaders_(sheet, finalHeaders);

  return sheet;
}


function ensureHeaders_(sheet, headers) {

  if (!sheet || !headers || !headers.length) {
    return;
  }

  const requiredColumns = headers.length;

  if (
    sheet.getMaxColumns() <
    requiredColumns
  ) {

    sheet.insertColumnsAfter(
      sheet.getMaxColumns(),
      requiredColumns -
      sheet.getMaxColumns()
    );
  }

  const current =
    sheet
      .getRange(
        1,
        1,
        1,
        requiredColumns
      )
      .getValues()[0];

  let changed = false;

  headers.forEach(
    (header, index) => {

      if (
        String(
          current[index] || ""
        ).trim() === ""
      ) {

        current[index] = header;
        changed = true;
      }
    }
  );

  if (changed) {

    sheet
      .getRange(
        1,
        1,
        1,
        requiredColumns
      )
      .setValues([
        current
      ]);
  }
}


/* =========================================================
   DATABASE SETUP
========================================================= */

function setupDatabase() {

  Object.keys(HEADERS).forEach(
    name => {

      getSheet_(
        name,
        HEADERS[name]
      );
    }
  );

  ensureDefaultAdmin_();

  return "Database siap.";
}


function ensureDefaultAdmin_() {

  const sheet =
    getSheet_(
      SHEETS.USERS,
      HEADERS.Users
    );

  const rows =
    getRows_(sheet);

  const username =
    String(
      CONFIG.DEFAULT_ADMIN_USERNAME || ""
    ).trim();

  const password =
    String(
      CONFIG.DEFAULT_ADMIN_PASSWORD || ""
    );

  if (!username) {

    throw new Error(
      "DEFAULT_ADMIN_USERNAME belum diisi."
    );
  }

  if (!password) {

    throw new Error(
      "DEFAULT_ADMIN_PASSWORD belum diisi."
    );
  }

  const existingIndex =
    rows.findIndex(
      row =>
        String(
          row.username || ""
        )
          .trim()
          .toLowerCase() ===
        username.toLowerCase()
    );

  if (existingIndex === -1) {

    sheet.appendRow([
      id_(),
      username,
      password
    ]);

    return;
  }

  const row =
    rows[existingIndex];

  const storedPassword =
    String(
      row.password || ""
    );

  if (storedPassword !== password) {

    sheet
      .getRange(
        existingIndex + 2,
        3
      )
      .setValue(password);
  }
}


function createDefaultAdmin_() {
  ensureDefaultAdmin_();
}


/* =========================================================
   USER / LOGIN
========================================================= */

function createAdmin(
  username,
  password
) {

  const sheet =
    getSheet_(
      SHEETS.USERS,
      HEADERS.Users
    );

  username =
    String(username || "")
      .trim();

  password =
    String(password || "");

  if (!username) {

    throw new Error(
      "Username wajib diisi."
    );
  }

  if (!password) {

    throw new Error(
      "Password wajib diisi."
    );
  }

  const rows =
    getRows_(sheet);

  if (
    rows.some(
      row =>
        String(
          row.username || ""
        )
          .trim()
          .toLowerCase() ===
        username.toLowerCase()
    )
  ) {

    throw new Error(
      "Username sudah digunakan."
    );
  }

  sheet.appendRow([
    id_(),
    username,
    password
  ]);

  return true;
}


function login_(payload) {

  const username =
    String(
      payload.username || ""
    ).trim();

  const password =
    String(
      payload.password || ""
    );

  if (!username) {

    throw new Error(
      "Username wajib diisi."
    );
  }

  if (!password) {

    throw new Error(
      "Password wajib diisi."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.USERS,
      HEADERS.Users
    );

  const rows =
    getRows_(sheet);

  const normalizedUsername =
    username.toLowerCase();

  const user =
    rows.find(
      row =>
        String(
          row.username || ""
        )
          .trim()
          .toLowerCase() ===
        normalizedUsername
    );

  if (!user) {

    throw new Error(
      "Username atau password salah."
    );
  }

  const storedPassword =
    String(
      user.password || ""
    );

  if (storedPassword !== password) {

    throw new Error(
      "Username atau password salah."
    );
  }

  const token =
    Utilities.getUuid();

  CacheService
    .getScriptCache()
    .put(
      "session_" + token,
      JSON.stringify({
        userId: user.id,
        username: user.username
      }),
      21600
    );

  return {
    success: true,

    data: {
      token: token,
      username: user.username
    }
  };
}


function requireSession_(payload) {

  const token =
    String(
      payload.token || ""
    );

  if (!token) {

    throw new Error(
      "Sesi login tidak ditemukan."
    );
  }

  const cache =
    CacheService
      .getScriptCache()
      .get(
        "session_" + token
      );

  if (!cache) {

    throw new Error(
      "Sesi login telah berakhir."
    );
  }

  return JSON.parse(cache);
}


function getUsers_() {

  const sheet =
    getSheet_(
      SHEETS.USERS,
      HEADERS.Users
    );

  return getRows_(sheet)
    .map(row => ({
      id: row.id,
      username: row.username,
      password: row.password
    }));
}


function resetUserPassword_(payload) {

  const userId =
    String(
      payload.userId || ""
    );

  const newPassword =
    String(
      payload.newPassword || ""
    );

  if (!userId) {

    throw new Error(
      "User ID wajib diisi."
    );
  }

  if (!newPassword) {

    throw new Error(
      "Password baru wajib diisi."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.USERS,
      HEADERS.Users
    );

  const row =
    findRowById_(
      sheet,
      userId
    );

  if (!row) {

    throw new Error(
      "User tidak ditemukan."
    );
  }

  sheet
    .getRange(
      row,
      3
    )
    .setValue(
      newPassword
    );

  return {
    success: true,
    message:
      "Password user berhasil diubah."
  };
}


/* =========================================================
   PERIOD
========================================================= */

function createPeriod_(payload) {

  const sheet =
    getSheet_(
      SHEETS.PERIODS,
      HEADERS.Periods
    );

  const start =
    parseDate_(payload.startDate);

  const end =
    parseDate_(payload.endDate);

  if (!start || !end) {

    throw new Error(
      "Tanggal periode tidak valid."
    );
  }

  if (end < start) {

    throw new Error(
      "Tanggal selesai tidak boleh sebelum tanggal mulai."
    );
  }

  const name =
    String(
      payload.name || ""
    ).trim();

  if (!name) {

    throw new Error(
      "Nama periode wajib diisi."
    );
  }

  const rows =
    getRows_(sheet);

  const duplicate =
    rows.some(
      row =>
        String(
          row.name || ""
        )
          .trim()
          .toLowerCase() ===
          name.toLowerCase() &&
        dateKey_(
          row.startDate
        ) ===
        dateKey_(
          start
        )
    );

  if (duplicate) {

    throw new Error(
      "Periode tersebut sudah ada."
    );
  }

  /*
   * Satu periode aktif saja.
   * Kalau masih ada OPEN, periode baru tidak dibuat.
   */
  const existingOpen =
    rows.some(
      row =>
        String(
          row.status || ""
        ).toUpperCase() ===
        "OPEN"
    );

  if (existingOpen) {

    throw new Error(
      "Masih ada periode yang sedang OPEN. Tutup periode tersebut terlebih dahulu."
    );
  }

  sheet.appendRow([
    id_(),
    name,
    formatDateForSheet_(start),
    formatDateForSheet_(end),
    "OPEN",
    "",
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    new Date()
  ]);

  return {
    success: true,
    message:
      "Periode berhasil dibuat."
  };
}


/* =========================================================
   ANIMAL TYPES
========================================================= */

function createAnimalType_(payload) {

  const sheet =
    getSheet_(
      SHEETS.ANIMAL_TYPES,
      HEADERS.AnimalTypes
    );

  const name =
    String(
      payload.name || ""
    ).trim();

  if (!name) {

    throw new Error(
      "Nama jenis ternak wajib diisi."
    );
  }

  const rows =
    getRows_(sheet);

  const duplicate =
    rows.some(
      row =>
        String(
          row.name || ""
        )
          .trim()
          .toLowerCase() ===
        name.toLowerCase()
    );

  if (duplicate) {

    throw new Error(
      "Jenis ternak tersebut sudah ada."
    );
  }

  sheet.appendRow([
    id_(),
    name,
    payload.description || "",
    true,
    new Date()
  ]);

  return {
    success: true,
    message:
      "Jenis ternak berhasil ditambahkan."
  };
}


/* =========================================================
   PERIOD ANIMALS
========================================================= */

function addPeriodAnimal_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const quantity =
    Number(
      payload.quantity
    );

  const cost =
    Number(
      payload.costPerHead
    );

  if (
    !isFinite(quantity) ||
    quantity <= 0
  ) {

    throw new Error(
      "Jumlah ternak tidak valid."
    );
  }

  if (
    !isFinite(cost) ||
    cost < 0
  ) {

    throw new Error(
      "Modal per ekor tidak valid."
    );
  }

  const animalType =
    findById_(
      SHEETS.ANIMAL_TYPES,
      payload.animalTypeId
    );

  if (!animalType) {

    throw new Error(
      "Jenis ternak tidak ditemukan."
    );
  }

  const active =
    String(
      animalType.active
    ).toLowerCase();

  if (
    active !== "true" &&
    active !== "1"
  ) {

    throw new Error(
      "Jenis ternak tersebut tidak aktif."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.PERIOD_ANIMALS,
      HEADERS.PeriodAnimals
    );

  const totalCost =
    quantity * cost;

  sheet.appendRow([
    id_(),
    period.id,
    payload.animalTypeId,
    quantity,
    cost,
    totalCost,
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Ternak berhasil ditambahkan."
  };
}


/* =========================================================
   SALES
========================================================= */

function createSale_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const quantity =
    Number(
      payload.quantity
    );

  const price =
    Number(
      payload.pricePerHead
    );

  if (
    !isFinite(quantity) ||
    quantity <= 0
  ) {

    throw new Error(
      "Jumlah penjualan tidak valid."
    );
  }

  if (
    !isFinite(price) ||
    price < 0
  ) {

    throw new Error(
      "Harga per ekor tidak valid."
    );
  }

  const remaining =
    calculateRemainingStock_(
      period.id
    );

  if (quantity > remaining) {

    throw new Error(
      "Jumlah penjualan melebihi stok yang tersedia. Stok tersisa: " +
      remaining
    );
  }

  const sheet =
    getSheet_(
      SHEETS.SALES,
      HEADERS.Sales
    );

  sheet.appendRow([
    id_(),
    period.id,
    new Date(),
    String(
      payload.buyerName || ""
    ).trim(),
    String(
      payload.buyerPhone || ""
    ).trim(),
    quantity,
    price,
    quantity * price,
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Penjualan berhasil dicatat."
  };
}


/* =========================================================
   ANIMAL ADJUSTMENT
========================================================= */

function createAnimalAdjustment_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const quantity =
    Number(
      payload.quantity
    );

  if (
    !isFinite(quantity) ||
    quantity <= 0
  ) {

    throw new Error(
      "Jumlah tidak valid."
    );
  }

  const allowedTypes = [
    "MATI",
    "KONSUMSI"
  ];

  const type =
    String(
      payload.type || ""
    ).toUpperCase().trim();

  if (
    !allowedTypes.includes(type)
  ) {

    throw new Error(
      "Jenis pengurangan ternak tidak valid."
    );
  }

  const remaining =
    calculateRemainingStock_(
      period.id
    );

  if (quantity > remaining) {

    throw new Error(
      "Jumlah melebihi stok yang tersedia. Stok tersisa: " +
      remaining
    );
  }

  const sheet =
    getSheet_(
      SHEETS.ADJUSTMENTS,
      HEADERS.Adjustments
    );

  sheet.appendRow([
    id_(),
    period.id,
    new Date(),
    type,
    quantity,
    String(
      payload.note || ""
    ),
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Pengurangan ternak berhasil dicatat."
  };
}


/* =========================================================
   OPERATIONAL
========================================================= */

function createOperational_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const amount =
    Number(
      payload.amount
    );

  if (
    !isFinite(amount) ||
    amount < 0
  ) {

    throw new Error(
      "Nominal tidak valid."
    );
  }

  const category =
    String(
      payload.category || ""
    ).trim();

  if (!category) {

    throw new Error(
      "Kategori operasional wajib diisi."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.OPERATIONAL,
      HEADERS.Operational
    );

  sheet.appendRow([
    id_(),
    period.id,
    new Date(),
    category,
    amount,
    String(
      payload.note || ""
    ),
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Operasional berhasil dicatat."
  };
}


/* =========================================================
   OTHER SALES
========================================================= */

function createOtherSale_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const amount =
    Number(
      payload.amount
    );

  if (
    !isFinite(amount) ||
    amount < 0
  ) {

    throw new Error(
      "Nominal tidak valid."
    );
  }

  const quantity =
    Number(
      payload.quantity == null ||
      payload.quantity === ""
        ? 1
        : payload.quantity
    );

  if (
    !isFinite(quantity) ||
    quantity <= 0
  ) {

    throw new Error(
      "Jumlah penjualan lainnya tidak valid."
    );
  }

  const name =
    String(
      payload.name || ""
    ).trim();

  if (!name) {

    throw new Error(
      "Nama penjualan lainnya wajib diisi."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.OTHER_SALES,
      HEADERS.OtherSales
    );

  sheet.appendRow([
    id_(),
    period.id,
    new Date(),
    name,
    quantity,
    amount,
    String(
      payload.note || ""
    ),
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Penjualan lainnya berhasil dicatat."
  };
}


/* =========================================================
   EMPLOYEES
========================================================= */

function createEmployee_(payload) {

  const sheet =
    getSheet_(
      SHEETS.EMPLOYEES,
      HEADERS.Employees
    );

  const name =
    String(
      payload.name || ""
    ).trim();

  if (!name) {

    throw new Error(
      "Nama karyawan wajib diisi."
    );
  }

  sheet.appendRow([
    id_(),
    name,
    String(
      payload.position || ""
    ).trim(),
    String(
      payload.phone || ""
    ).trim(),
    true,
    new Date()
  ]);

  return {
    success: true,
    message:
      "Karyawan berhasil ditambahkan."
  };
}


function setEmployeeStatus_(payload) {

  const sheet =
    getSheet_(
      SHEETS.EMPLOYEES,
      HEADERS.Employees
    );

  const employeeId =
    String(
      payload.employeeId || ""
    );

  if (!employeeId) {

    throw new Error(
      "Employee ID wajib diisi."
    );
  }

  const row =
    findRowById_(
      sheet,
      employeeId
    );

  if (!row) {

    throw new Error(
      "Karyawan tidak ditemukan."
    );
  }

  const active =
    payload.active === true ||
    String(
      payload.active
    ).toLowerCase() === "true";

  sheet
    .getRange(
      row,
      5
    )
    .setValue(
      active
    );

  return {
    success: true,
    message:
      "Status karyawan berhasil diubah."
  };
}


/* =========================================================
   SALARY
========================================================= */

function createSalary_(payload) {

  const period =
    getWritablePeriod_(
      payload.periodId
    );

  const employee =
    findById_(
      SHEETS.EMPLOYEES,
      payload.employeeId
    );

  if (!employee) {

    throw new Error(
      "Karyawan tidak ditemukan."
    );
  }

  const active =
    String(
      employee.active
    ).toLowerCase();

  if (
    active !== "true" &&
    active !== "1"
  ) {

    throw new Error(
      "Karyawan tersebut sudah tidak aktif."
    );
  }

  const amount =
    Number(
      payload.amount
    );

  if (
    !isFinite(amount) ||
    amount < 0
  ) {

    throw new Error(
      "Nominal gaji tidak valid."
    );
  }

  const sheet =
    getSheet_(
      SHEETS.SALARIES,
      HEADERS.Salaries
    );

  sheet.appendRow([
    id_(),
    period.id,
    payload.employeeId,
    amount,
    new Date()
  ]);

  recalculatePeriod_(
    period.id
  );

  return {
    success: true,
    message:
      "Gaji berhasil dicatat."
  };
}


/* =========================================================
   CLOSE PERIOD
========================================================= */

function closePeriod_(payload) {

  const period =
    findById_(
      SHEETS.PERIODS,
      payload.periodId
    );

  if (!period) {

    throw new Error(
      "Periode tidak ditemukan."
    );
  }

  if (
    String(
      period.status
    ).toUpperCase() !==
    "OPEN"
  ) {

    throw new Error(
      "Periode sudah selesai."
    );
  }

  /*
   * Hitung ulang sebelum ditutup
   */
  recalculatePeriod_(
    period.id
  );

  const updated =
    findById_(
      SHEETS.PERIODS,
      period.id
    );

  const sheet =
    getSheet_(
      SHEETS.PERIODS,
      HEADERS.Periods
    );

  const row =
    findRowById_(
      sheet,
      period.id
    );

  if (!row) {

    throw new Error(
      "Baris periode tidak ditemukan."
    );
  }

  sheet
    .getRange(
      row,
      5
    )
    .setValue(
      "CLOSED"
    );

  sheet
    .getRange(
      row,
      6
    )
    .setValue(
      new Date()
    );

  return {
    success: true,
    message:
      "Periode berhasil ditutup.",
    profit:
      Number(
        updated.profit || 0
      )
  };
}


/* =========================================================
   PERIOD CALCULATION
========================================================= */

function recalculatePeriod_(periodId) {

  const period =
    findById_(
      SHEETS.PERIODS,
      periodId
    );

  if (!period) {
    return;
  }

  const animals =
    getRows_(
      getSheet_(
        SHEETS.PERIOD_ANIMALS,
        HEADERS.PeriodAnimals
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const sales =
    getRows_(
      getSheet_(
        SHEETS.SALES,
        HEADERS.Sales
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const adjustments =
    getRows_(
      getSheet_(
        SHEETS.ADJUSTMENTS,
        HEADERS.Adjustments
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const operational =
    getRows_(
      getSheet_(
        SHEETS.OPERATIONAL,
        HEADERS.Operational
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const otherSales =
    getRows_(
      getSheet_(
        SHEETS.OTHER_SALES,
        HEADERS.OtherSales
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const salaries =
    getRows_(
      getSheet_(
        SHEETS.SALARIES,
        HEADERS.Salaries
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );


  /* -------------------------
     STOCK
  ------------------------- */

  const initialStock =
    animals.reduce(
      (sum, row) =>
        sum +
        Number(
          row.quantity || 0
        ),
      0
    );

  const sold =
    sales.reduce(
      (sum, row) =>
        sum +
        Number(
          row.quantity || 0
        ),
      0
    );

  const dead =
    adjustments
      .filter(
        row =>
          String(
            row.type
          )
            .toUpperCase() ===
          "MATI"
      )
      .reduce(
        (sum, row) =>
          sum +
          Number(
            row.quantity || 0
          ),
        0
      );

  const consumption =
    adjustments
      .filter(
        row =>
          String(
            row.type
          )
            .toUpperCase() ===
          "KONSUMSI"
      )
      .reduce(
        (sum, row) =>
          sum +
          Number(
            row.quantity || 0
          ),
        0
      );


  /* -------------------------
     FINANCE
  ------------------------- */

  const animalCapital =
    animals.reduce(
      (sum, row) =>
        sum +
        Number(
          row.totalCost || 0
        ),
      0
    );

  const salesTotal =
    sales.reduce(
      (sum, row) =>
        sum +
        Number(
          row.total || 0
        ),
      0
    );

  const otherSalesTotal =
    otherSales.reduce(
      (sum, row) =>
        sum +
        Number(
          row.amount || 0
        ),
      0
    );

  const operationalTotal =
    operational.reduce(
      (sum, row) =>
        sum +
        Number(
          row.amount || 0
        ),
      0
    );

  const salaryTotal =
    salaries.reduce(
      (sum, row) =>
        sum +
        Number(
          row.amount || 0
        ),
      0
    );


  /* -------------------------
     REMAINING STOCK
  ------------------------- */

  const remainingStock =
    Math.max(
      0,
      initialStock -
      sold -
      dead -
      consumption
    );


  /*
   * Profit:
   *
   * pendapatan
   * - modal ternak
   * - operasional
   * - gaji
   *
   * Rumus ini dipertahankan dari
   * sistem sebelumnya.
   */
  const profit =
    salesTotal +
    otherSalesTotal -
    animalCapital -
    operationalTotal -
    salaryTotal;


  /* -------------------------
     UPDATE PERIOD
  ------------------------- */

  const sheet =
    getSheet_(
      SHEETS.PERIODS,
      HEADERS.Periods
    );

  const row =
    findRowById_(
      sheet,
      periodId
    );

  if (!row) {
    return;
  }

  sheet
    .getRange(
      row,
      7,
      1,
      10
    )
    .setValues([
      [
        initialStock,
        remainingStock,
        dead,
        consumption,
        animalCapital,
        salesTotal,
        otherSalesTotal,
        operationalTotal,
        salaryTotal,
        profit
      ]
    ]);
}


/* =========================================================
   GUEST DASHBOARD
========================================================= */

function getGuestDashboard_() {

  const periods =
    getRows_(
      getSheet_(
        SHEETS.PERIODS,
        HEADERS.Periods
      )
    ).map(
      row => ({

        id:
          row.id,

        name:
          row.name,

        startDate:
          row.startDate,

        endDate:
          String(
            row.status
          ).toUpperCase() ===
          "CLOSED"
            ? row.endDate
            : "",

        status:
          row.status,

        initialStock:
          Number(
            row.initialStock || 0
          ),

        remainingStock:
          Number(
            row.remainingStock || 0
          ),

        dead:
          Number(
            row.dead || 0
          ),

        profit:
          String(
            row.status
          ).toUpperCase() ===
          "CLOSED"
            ? Number(
                row.profit || 0
              )
            : 0
      })
    );

  return {
    periods:
      periods
  };
}


/* =========================================================
   ADMIN DASHBOARD
========================================================= */

function getAdminDashboard_() {

  const periods =
    getRows_(
      getSheet_(
        SHEETS.PERIODS,
        HEADERS.Periods
      )
    ).map(
      row => ({

        id:
          row.id,

        name:
          row.name,

        startDate:
          row.startDate,

        endDate:
          row.endDate,

        status:
          row.status,

        initialStock:
          Number(
            row.initialStock || 0
          ),

        remainingStock:
          Number(
            row.remainingStock || 0
          ),

        dead:
          Number(
            row.dead || 0
          ),

        consumption:
          Number(
            row.consumption || 0
          ),

        animalCapital:
          Number(
            row.animalCapital || 0
          ),

        sales:
          Number(
            row.sales || 0
          ),

        otherSales:
          Number(
            row.otherSales || 0
          ),

        operational:
          Number(
            row.operational || 0
          ),

        salary:
          Number(
            row.salary || 0
          ),

        profit:
          Number(
            row.profit || 0
          )
      })
    );


  /* -------------------------
     ANIMAL TYPES
  ------------------------- */

  const animalTypes =
    getRows_(
      getSheet_(
        SHEETS.ANIMAL_TYPES,
        HEADERS.AnimalTypes
      )
    ).map(
      row => ({

        id:
          row.id,

        name:
          row.name,

        description:
          row.description,

        active:
          String(
            row.active
          ).toLowerCase() ===
          "true"
      })
    );


  /* -------------------------
     EMPLOYEES
  ------------------------- */

  const employees =
    getRows_(
      getSheet_(
        SHEETS.EMPLOYEES,
        HEADERS.Employees
      )
    ).map(
      row => ({

        id:
          row.id,

        name:
          row.name,

        position:
          row.position,

        phone:
          row.phone,

        active:
          String(
            row.active
          ).toLowerCase() ===
          "true"
      })
    );


  /*
   * Hanya transaksi dari periode OPEN
   */

  const activePeriodIds =
    periods
      .filter(
        period =>
          String(
            period.status
          ).toUpperCase() ===
          "OPEN"
      )
      .map(
        period =>
          String(
            period.id
          )
      );


  /* -------------------------
     SALES
  ------------------------- */

  const sales =
    getRows_(
      getSheet_(
        SHEETS.SALES,
        HEADERS.Sales
      )
    )
      .filter(
        row =>
          activePeriodIds.includes(
            String(
              row.periodId
            )
          )
      )
      .map(
        row => ({

          id:
            row.id,

          periodId:
            row.periodId,

          date:
            row.date,

          buyerName:
            row.buyerName,

          buyerPhone:
            row.buyerPhone,

          quantity:
            Number(
              row.quantity || 0
            ),

          pricePerHead:
            Number(
              row.pricePerHead || 0
            ),

          total:
            Number(
              row.total || 0
            )
        })
      );


  /* -------------------------
     ADJUSTMENTS
  ------------------------- */

  const adjustments =
    getRows_(
      getSheet_(
        SHEETS.ADJUSTMENTS,
        HEADERS.Adjustments
      )
    )
      .filter(
        row =>
          activePeriodIds.includes(
            String(
              row.periodId
            )
          )
      )
      .map(
        row => ({

          id:
            row.id,

          periodId:
            row.periodId,

          date:
            row.date,

          type:
            row.type,

          quantity:
            Number(
              row.quantity || 0
            ),

          note:
            row.note
        })
      );


  /* -------------------------
     OPERATIONAL
  ------------------------- */

  const operational =
    getRows_(
      getSheet_(
        SHEETS.OPERATIONAL,
        HEADERS.Operational
      )
    )
      .filter(
        row =>
          activePeriodIds.includes(
            String(
              row.periodId
            )
          )
      )
      .map(
        row => ({

          id:
            row.id,

          periodId:
            row.periodId,

          date:
            row.date,

          category:
            row.category,

          amount:
            Number(
              row.amount || 0
            ),

          note:
            row.note
        })
      );


  /* -------------------------
     OTHER SALES
  ------------------------- */

  const otherSales =
    getRows_(
      getSheet_(
        SHEETS.OTHER_SALES,
        HEADERS.OtherSales
      )
    )
      .filter(
        row =>
          activePeriodIds.includes(
            String(
              row.periodId
            )
          )
      )
      .map(
        row => ({

          id:
            row.id,

          periodId:
            row.periodId,

          date:
            row.date,

          name:
            row.name,

          quantity:
            Number(
              row.quantity || 0
            ),

          amount:
            Number(
              row.amount || 0
            ),

          note:
            row.note
        })
      );


  /* -------------------------
     SALARIES
  ------------------------- */

  const salaries =
    getRows_(
      getSheet_(
        SHEETS.SALARIES,
        HEADERS.Salaries
      )
    )
      .filter(
        row =>
          activePeriodIds.includes(
            String(
              row.periodId
            )
          )
      )
      .map(
        row => {

          const employee =
            findById_(
              SHEETS.EMPLOYEES,
              row.employeeId
            );

          return {

            id:
              row.id,

            periodId:
              row.periodId,

            employeeName:
              employee
                ? employee.name
                : "Tidak ditemukan",

            amount:
              Number(
                row.amount || 0
              )
          };
        }
      );


  return {

    periods:
      periods,

    animalTypes:
      animalTypes,

    employees:
      employees,

    sales:
      sales,

    adjustments:
      adjustments,

    operational:
      operational,

    otherSales:
      otherSales,

    salaries:
      salaries
  };
}


/* =========================================================
   ACTIVE / WRITABLE PERIOD
========================================================= */

/*
 * Kalau payload.periodId dikirim,
 * gunakan periode tersebut.
 *
 * Kalau tidak dikirim,
 * gunakan periode OPEN terbaru.
 *
 * Ini penting supaya transaksi tidak
 * salah masuk ke periode lain.
 */
function getWritablePeriod_(periodId) {

  if (
    periodId !== undefined &&
    periodId !== null &&
    String(periodId).trim() !== ""
  ) {

    const period =
      findById_(
        SHEETS.PERIODS,
        periodId
      );

    if (!period) {

      throw new Error(
        "Periode tidak ditemukan."
      );
    }

    if (
      String(
        period.status
      ).toUpperCase() !==
      "OPEN"
    ) {

      throw new Error(
        "Periode sudah selesai dan tidak dapat menerima transaksi."
      );
    }

    return period;
  }

  const active =
    getActivePeriod_();

  if (!active) {

    throw new Error(
      "Tidak ada periode yang sedang berjalan."
    );
  }

  return active;
}


function getActivePeriod_() {

  const rows =
    getRows_(
      getSheet_(
        SHEETS.PERIODS,
        HEADERS.Periods
      )
    );

  const active =
    rows.filter(
      row =>
        String(
          row.status
        ).toUpperCase() ===
        "OPEN"
    );

  if (!active.length) {

    return null;
  }

  active.sort(
    (a, b) =>
      parseDate_(
        b.startDate
      ).getTime() -
      parseDate_(
        a.startDate
      ).getTime()
  );

  return active[0];
}


/* =========================================================
   STOCK CALCULATION
========================================================= */

function calculateRemainingStock_(
  periodId
) {

  const animals =
    getRows_(
      getSheet_(
        SHEETS.PERIOD_ANIMALS,
        HEADERS.PeriodAnimals
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const sales =
    getRows_(
      getSheet_(
        SHEETS.SALES,
        HEADERS.Sales
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );

  const adjustments =
    getRows_(
      getSheet_(
        SHEETS.ADJUSTMENTS,
        HEADERS.Adjustments
      )
    ).filter(
      row =>
        String(
          row.periodId
        ) ===
        String(periodId)
    );


  const initial =
    animals.reduce(
      (sum, row) =>
        sum +
        Number(
          row.quantity || 0
        ),
      0
    );


  const sold =
    sales.reduce(
      (sum, row) =>
        sum +
        Number(
          row.quantity || 0
        ),
      0
    );


  const removed =
    adjustments.reduce(
      (sum, row) =>
        sum +
        Number(
          row.quantity || 0
        ),
      0
    );


  return Math.max(
    0,
    initial -
    sold -
    removed
  );
}


/* =========================================================
   FIND HELPERS
========================================================= */

function findById_(
  sheetName,
  id
) {

  const sheet =
    getSheet_(
      sheetName,
      HEADERS[sheetName]
    );

  const rows =
    getRows_(sheet);

  return (
    rows.find(
      row =>
        String(
          row.id
        ) ===
        String(id)
    ) ||
    null
  );
}


function findRowById_(
  sheet,
  id
) {

  if (!sheet) {
    return null;
  }

  const values =
    sheet
      .getDataRange()
      .getValues();

  if (values.length < 2) {

    return null;
  }

  const headers =
    values[0];

  const idIndex =
    headers.indexOf(
      "id"
    );

  if (idIndex < 0) {

    return null;
  }

  for (
    let i = 1;
    i < values.length;
    i++
  ) {

    if (
      String(
        values[i][idIndex]
      ) ===
      String(id)
    ) {

      return i + 1;
    }
  }

  return null;
}


/* =========================================================
   ROWS
========================================================= */

function getRows_(sheet) {

  if (
    !sheet ||
    sheet.getLastRow() < 2
  ) {

    return [];
  }

  const values =
    sheet
      .getDataRange()
      .getValues();

  const headers =
    values[0];

  return values
    .slice(1)
    .map(
      row => {

        const object = {};

        headers.forEach(
          (
            header,
            index
          ) => {

            object[header] =
              row[index];
          }
        );

        return object;
      }
    );
}


/* =========================================================
   DATE HELPERS
========================================================= */

function parseDate_(value) {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {

    return null;
  }

  if (
    Object.prototype.toString.call(
      value
    ) ===
    "[object Date]"
  ) {

    if (
      isNaN(
        value.getTime()
      )
    ) {

      return null;
    }

    return value;
  }

  const text =
    String(
      value
    ).trim();

  /*
   * Format YYYY-MM-DD
   */
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(
      text
    )
  ) {

    const parts =
      text.split("-");

    const date =
      new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
      );

    if (
      isNaN(
        date.getTime()
      )
    ) {

      return null;
    }

    return date;
  }

  const date =
    new Date(value);

  if (
    isNaN(
      date.getTime()
    )
  ) {

    return null;
  }

  return date;
}


function formatDateForSheet_(date) {

  if (!date) {
    return "";
  }

  return Utilities.formatDate(
    date,
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );
}


function dateKey_(value) {

  const date =
    parseDate_(value);

  if (!date) {
    return "";
  }

  return Utilities.formatDate(
    date,
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );
}


/* =========================================================
   ID
========================================================= */

function id_() {

  return Utilities.getUuid();
}