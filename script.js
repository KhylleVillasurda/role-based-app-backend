// ============================================================
//  script.js — Full-Stack Migration (localStorage → fetch API)
//  Auth is now handled by the Express backend via JWT.
//  CRUD pages (Employees, Departments, etc.) remain in-memory
//  since the backend only exposes auth routes for this activity.
// ============================================================

const API_BASE = "http://localhost:6767";

// ==================== AUTH HELPERS ====================

function getAuthHeader() {
  const token = sessionStorage.getItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCurrentUser() {
  const raw = sessionStorage.getItem("currentUser");
  return raw ? JSON.parse(raw) : null;
}

// ==================== PAGE NAVIGATION ====================

function showPage(pageName) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(pageName + "Page");
  if (target) target.classList.add("active");
}

// ==================== TOAST ====================

function showToast(message, type = "info") {
  alert(`[${type.toUpperCase()}] ${message}`);
}

// ==================== REGISTER ====================

async function handleRegister(event) {
  event.preventDefault();

  // Using the email field value as the username sent to the backend.
  const username = document.getElementById("regEmail").value;
  const password = document.getElementById("regPassword").value;

  try {
    const response = await fetch(`${API_BASE}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (response.ok) {
      document.getElementById("verifyEmail").textContent = username;
      showPage("verify");
    } else {
      alert("Registration failed: " + data.error);
    }
  } catch (err) {
    alert("Network error. Is the backend running? " + err.message);
  }
}

// ==================== SIMULATE VERIFICATION ====================

function simulateVerification() {
  document.getElementById("loginSuccessAlert").classList.remove("d-none");
  showPage("login");
}

// ==================== LOGIN ====================

async function handleLogin(event) {
  event.preventDefault();

  // Reads from the updated login field (id="loginUsername", type="text")
  const username = document.getElementById("loginUsername").value;
  const password = document.getElementById("pwd").value;

  try {
    const response = await fetch(`${API_BASE}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (response.ok) {
      // Store token in sessionStorage (cleared when browser tab closes)
      sessionStorage.setItem("authToken", data.token);
      sessionStorage.setItem("currentUser", JSON.stringify(data.user));
      applyAuthState(data.user);
      showPage("landing");
    } else {
      alert("Login failed: " + data.error);
    }
  } catch (err) {
    alert("Network error. Is the backend running? " + err.message);
  }
}

// ==================== APPLY AUTH STATE TO UI ====================

function applyAuthState(user) {
  if (user) {
    document.body.classList.remove("not-authenticated");
    document.body.classList.add("authenticated");

    document.getElementById("userDropdownName").textContent = user.username;
    document.getElementById("profileName").textContent = user.username;
    document.getElementById("profileEmail").textContent = user.username;
    document.getElementById("profileRole").textContent = user.role;

    if (user.role === "admin") {
      document.body.classList.add("is-admin");
    } else {
      document.body.classList.remove("is-admin");
    }
  } else {
    document.body.classList.add("not-authenticated");
    document.body.classList.remove("authenticated", "is-admin");
  }
}

// ==================== PROFILE (from backend) ====================

async function loadProfile() {
  try {
    const res = await fetch(`${API_BASE}/api/profile`, {
      headers: getAuthHeader(),
    });

    if (res.ok) {
      const data = await res.json();
      // Refresh profile fields with backend-confirmed data
      document.getElementById("profileName").textContent = data.user.username;
      document.getElementById("profileRole").textContent = data.user.role;
    } else {
      console.warn("Profile fetch failed — token may have expired.");
    }
  } catch (err) {
    console.error("Error loading profile:", err);
  }
}

// ==================== ADMIN DASHBOARD (protected route) ====================

async function loadAdminDashboard() {
  showPage("dashboard");

  // Reset state
  const banner = document.getElementById("dashboardBanner");
  const output = document.getElementById("dashboardOutput");
  const badge = document.getElementById("dashboardStatusBadge");
  const denied = document.getElementById("dashboardDenied");
  const subtitle = document.getElementById("dashboardSubtitle");
  const statServer = document.getElementById("statServerStatus");
  const statUser = document.getElementById("statLoggedInAs");
  const statAccess = document.getElementById("statAccessLevel");

  banner.className = "alert d-none mb-4";
  denied.classList.add("d-none");
  output.textContent = "Fetching from backend...";
  badge.textContent = "PENDING";
  badge.style.background = "#235e71";

  const user = getCurrentUser();

  try {
    const res = await fetch(`${API_BASE}/api/admin/dashboard`, {
      headers: getAuthHeader(),
    });

    const data = await res.json();

    if (res.ok) {
      // Success — admin access confirmed
      output.textContent = JSON.stringify(data, null, 2);
      badge.textContent = "200 OK";
      badge.style.background = "#008080";

      subtitle.textContent = "Backend confirmed admin access.";

      statServer.textContent = "Online ✓";
      statUser.textContent = user ? user.username : "Unknown";
      statAccess.textContent = "Admin ✓";

      banner.className = "alert alert-success mb-4";
      banner.textContent = `✅ Welcome, ${user?.username}! Admin route successfully accessed.`;
    } else if (res.status === 403) {
      // Logged in but not admin
      output.textContent = JSON.stringify(data, null, 2);
      badge.textContent = "403 FORBIDDEN";
      badge.style.background = "tomato";

      subtitle.textContent = "Access denied by the backend.";

      statServer.textContent = "Online ✓";
      statUser.textContent = user ? user.username : "Unknown";
      statAccess.textContent = "User — No Access ✗";
      statAccess.style.color = "tomato";

      denied.classList.remove("d-none");
    } else if (res.status === 401) {
      // Not logged in
      output.textContent = JSON.stringify(data, null, 2);
      badge.textContent = "401 UNAUTHORIZED";
      badge.style.background = "#FFD400";

      subtitle.textContent = "No token provided.";
      statServer.textContent = "Online ✓";
      statUser.textContent = "Not logged in";
      statAccess.textContent = "None";

      banner.className = "alert alert-warning mb-4";
      banner.textContent = "⚠️ You must be logged in to access this route.";
    }
  } catch (err) {
    output.textContent = "Network error: " + err.message;
    badge.textContent = "ERROR";
    badge.style.background = "tomato";
    subtitle.textContent = "Could not reach the backend.";
  }
}

// ==================== LOGOUT ====================

function logout() {
  sessionStorage.removeItem("authToken");
  sessionStorage.removeItem("currentUser");
  applyAuthState(null);
  showPage("landing");
}

// ==================== PAGE LOAD: RESTORE SESSION ====================

window.addEventListener("DOMContentLoaded", () => {
  const user = getCurrentUser();
  const token = sessionStorage.getItem("authToken");

  if (user && token) {
    // Restore auth state from sessionStorage on refresh
    applyAuthState(user);
  } else {
    applyAuthState(null);
  }

  showPage("landing");
  renderDepartments();
  renderRequests();
});

// ============================================================
//  IN-MEMORY CRUD
//  Employees, Departments, Accounts, and Requests do not have
//  backend routes yet — they are kept in-memory for this activity.
// ============================================================

let employees = [];
let departments = [];
let accounts = [];
let requests = [];
let editingEmployeeIndex = null;
let editingDeptIndex = null;
let editingAccountIndex = null;

// -------------------- Employees --------------------

function showAddEmployeeForm() {
  editingEmployeeIndex = null;
  document.getElementById("employeeFormTitle").textContent = "Add Employee";
  document.getElementById("employeeForm").reset();
  document.getElementById("employeeFormContainer").style.display = "block";
}

function hideEmployeeForm() {
  document.getElementById("employeeFormContainer").style.display = "none";
}

function handleEmployeeSave(event) {
  event.preventDefault();
  const emp = {
    id: document.getElementById("empId").value,
    email: document.getElementById("empEmail").value,
    position: document.getElementById("empPosition").value,
    dept: document.getElementById("empDept").value,
    hireDate: document.getElementById("empHireDate").value,
  };

  if (editingEmployeeIndex !== null) {
    employees[editingEmployeeIndex] = emp;
  } else {
    employees.push(emp);
  }

  renderEmployees();
  hideEmployeeForm();
}

function renderEmployees() {
  const tbody = document.getElementById("employeeTableBody");
  if (employees.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" class="text-center text-muted">No employees.</td></tr>';
    return;
  }
  tbody.innerHTML = employees
    .map(
      (e, i) => `
      <tr>
        <td>${e.id}</td>
        <td>${e.email}</td>
        <td>${e.position}</td>
        <td>${e.dept}</td>
        <td>${e.hireDate}</td>
        <td>
          <button class="action-btn-edit" onclick="editEmployee(${i})">Edit</button>
          <button class="action-btn-delete" onclick="deleteEmployee(${i})">Delete</button>
        </td>
      </tr>`,
    )
    .join("");
}

function editEmployee(i) {
  editingEmployeeIndex = i;
  const e = employees[i];
  document.getElementById("empId").value = e.id;
  document.getElementById("empEmail").value = e.email;
  document.getElementById("empPosition").value = e.position;
  document.getElementById("empDept").value = e.dept;
  document.getElementById("empHireDate").value = e.hireDate;
  document.getElementById("employeeFormTitle").textContent = "Edit Employee";
  document.getElementById("employeeFormContainer").style.display = "block";
}

function deleteEmployee(i) {
  employees.splice(i, 1);
  renderEmployees();
}

// -------------------- Departments --------------------

function showAddDepartmentForm() {
  editingDeptIndex = null;
  document.getElementById("departmentFormTitle").textContent = "Add Department";
  document.getElementById("departmentForm").reset();
  document.getElementById("departmentFormContainer").style.display = "block";
}

function hideDepartmentForm() {
  document.getElementById("departmentFormContainer").style.display = "none";
}

function handleDepartmentSave(event) {
  event.preventDefault();
  const dept = {
    name: document.getElementById("deptName").value,
    desc: document.getElementById("deptDesc").value,
  };

  if (editingDeptIndex !== null) {
    departments[editingDeptIndex] = dept;
  } else {
    departments.push(dept);
  }

  renderDepartments();
  hideDepartmentForm();
}

function renderDepartments() {
  const tbody = document.getElementById("departmentTableBody");
  if (!tbody) return;
  if (departments.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="3" class="text-center text-muted">No departments.</td></tr>';
    return;
  }
  tbody.innerHTML = departments
    .map(
      (d, i) => `
      <tr>
        <td>${d.name}</td>
        <td>${d.desc}</td>
        <td>
          <button class="action-btn-edit" onclick="editDepartment(${i})">Edit</button>
          <button class="action-btn-delete" onclick="deleteDepartment(${i})">Delete</button>
        </td>
      </tr>`,
    )
    .join("");
}

function editDepartment(i) {
  editingDeptIndex = i;
  const d = departments[i];
  document.getElementById("deptName").value = d.name;
  document.getElementById("deptDesc").value = d.desc;
  document.getElementById("departmentFormTitle").textContent =
    "Edit Department";
  document.getElementById("departmentFormContainer").style.display = "block";
}

function deleteDepartment(i) {
  departments.splice(i, 1);
  renderDepartments();
}

// -------------------- Accounts --------------------

function showAddAccountForm() {
  editingAccountIndex = null;
  document.getElementById("accountFormTitle").textContent = "Add Account";
  document.getElementById("accountForm").reset();
  document.getElementById("accountFormContainer").style.display = "block";
}

function hideAccountForm() {
  document.getElementById("accountFormContainer").style.display = "none";
}

function handleAccountSave(event) {
  event.preventDefault();
  const acc = {
    fname: document.getElementById("accFirstName").value,
    lname: document.getElementById("accLastName").value,
    email: document.getElementById("accEmail").value,
    role: document.getElementById("accRole").value,
    verified: document.getElementById("accVerified").checked,
  };

  if (editingAccountIndex !== null) {
    accounts[editingAccountIndex] = acc;
  } else {
    accounts.push(acc);
  }

  renderAccounts();
  hideAccountForm();
}

function renderAccounts() {
  const tbody = document.getElementById("accountTableBody");
  if (!tbody) return;
  if (accounts.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">No accounts.</td></tr>';
    return;
  }
  tbody.innerHTML = accounts
    .map(
      (a, i) => `
      <tr>
        <td>${a.fname} ${a.lname}</td>
        <td>${a.email}</td>
        <td>${a.role}</td>
        <td>${a.verified ? "Yes" : "No"}</td>
        <td>
          <button class="action-btn-edit" onclick="editAccount(${i})">Edit</button>
          <button class="action-btn-delete" onclick="deleteAccount(${i})">Delete</button>
        </td>
      </tr>`,
    )
    .join("");
}

function editAccount(i) {
  editingAccountIndex = i;
  const a = accounts[i];
  document.getElementById("accFirstName").value = a.fname;
  document.getElementById("accLastName").value = a.lname;
  document.getElementById("accEmail").value = a.email;
  document.getElementById("accRole").value = a.role;
  document.getElementById("accVerified").checked = a.verified;
  document.getElementById("accountFormTitle").textContent = "Edit Account";
  document.getElementById("accountFormContainer").style.display = "block";
}

function deleteAccount(i) {
  accounts.splice(i, 1);
  renderAccounts();
}

// -------------------- Requests --------------------

function addRequestItem() {
  const container = document.getElementById("requestItemsContainer");
  const div = document.createElement("div");
  div.className = "input-group mb-2 request-item";
  div.innerHTML = `
    <input type="text" class="form-control" placeholder="Item name" required>
    <input type="number" class="form-control" placeholder="Qty" value="1" min="1"
      style="max-width: 80px;" required>
    <button type="button" class="btn btn-danger" onclick="removeRequestItem(this)">x</button>
  `;
  container.appendChild(div);
}

function removeRequestItem(btn) {
  const items = document.querySelectorAll(".request-item");
  if (items.length > 1) {
    btn.closest(".request-item").remove();
  }
}

function handleRequestSubmit(event) {
  event.preventDefault();
  const type = document.getElementById("requestType").value;
  const itemEls = document.querySelectorAll(".request-item");
  const items = Array.from(itemEls).map((el) => {
    const inputs = el.querySelectorAll("input");
    return `${inputs[0].value} x${inputs[1].value}`;
  });

  requests.push({
    date: new Date().toLocaleDateString(),
    type,
    items: items.join(", "),
    status: "Pending",
  });

  renderRequests();

  const modalEl = document.getElementById("newRequestModal");
  const modal = bootstrap.Modal.getInstance(modalEl);
  if (modal) modal.hide();
  document.getElementById("newRequestForm").reset();
}

function renderRequests() {
  const container = document.getElementById("requestsContainer");
  const table = document.getElementById("requestsTable");
  const tbody = document.getElementById("requestsTableBody");

  if (!container || !table || !tbody) return;

  if (requests.length === 0) {
    container.style.display = "block";
    table.style.display = "none";
    return;
  }

  container.style.display = "none";
  table.style.display = "table";
  tbody.innerHTML = requests
    .map(
      (r) => `
      <tr>
        <td>${r.date}</td>
        <td>${r.type}</td>
        <td>${r.items}</td>
        <td><span class="badge bg-warning text-dark">${r.status}</span></td>
      </tr>`,
    )
    .join("");
}
