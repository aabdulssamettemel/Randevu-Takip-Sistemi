const STORAGE_KEY = "randevuTakipSistemi";
const MAX_ILLNESSES = 10;

const departmentOptions = [
  "Acil Servis",
  "Aile Hekimliği",
  "Algoloji",
  "Beyin ve Sinir Cerrahisi",
  "Cildiye",
  "Çocuk Sağlığı ve Hastalıkları",
  "Dahiliye",
  "Endokrinoloji",
  "Enfeksiyon Hastalıkları",
  "Fizik Tedavi ve Rehabilitasyon",
  "Gastroenteroloji",
  "Genel Cerrahi",
  "Göğüs Hastalıkları",
  "Göz Hastalıkları",
  "Hematoloji",
  "Kadın Doğum",
  "Kalp ve Damar Cerrahisi",
  "Kardiyoloji",
  "Kulak Burun Boğaz",
  "Nefroloji",
  "Nöroloji",
  "Onkoloji",
  "Ortopedi ve Travmatoloji",
  "Psikiyatri",
  "Radyoloji",
  "Romatoloji",
  "Üroloji"
].sort((a, b) => a.localeCompare(b, "tr"));

const state = loadState();

const screens = {
  form: document.getElementById("user-form-screen"),
  home: document.getElementById("home-screen")
};

const userForm = document.getElementById("user-form");
const illnessList = document.getElementById("illness-list");
const addIllnessButton = document.getElementById("add-illness");
const departmentsToggle = document.getElementById("departments-toggle");
const departmentsList = document.getElementById("departments-list");
const profileButton = document.getElementById("profile-button");
const profileDrawer = document.getElementById("profile-drawer");
const drawerBackdrop = document.getElementById("drawer-backdrop");
const profileDetails = document.getElementById("profile-details");
const editUserButton = document.getElementById("edit-user");
const openAppointmentButton = document.getElementById("open-appointment");
const modalBackdrop = document.getElementById("modal-backdrop");
const appointmentForm = document.getElementById("appointment-form");
const appointmentsContainer = document.getElementById("appointments");

init();

function init() {
  renderDepartments();
  renderIllnessInputs(state.user?.illnesses?.length || 1);
  bindEvents();

  if (state.user) {
    populateUserForm(state.user);
    showScreen("home");
    renderHome();
  } else {
    showScreen("form");
  }
}

function bindEvents() {
  userForm.addEventListener("submit", saveUser);
  addIllnessButton.addEventListener("click", () => renderIllnessInputs(getIllnessValues().length + 1));
  departmentsToggle.addEventListener("click", () => {
    departmentsList.hidden = !departmentsList.hidden;
  });

  document.querySelectorAll('input[name="gender"]').forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        document.querySelectorAll('input[name="gender"]').forEach((other) => {
          if (other !== checkbox) other.checked = false;
        });
      }
    });
  });

  profileButton.addEventListener("click", openDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);
  editUserButton.addEventListener("click", () => {
    closeDrawer();
    populateUserForm(state.user);
    showScreen("form");
  });

  openAppointmentButton.addEventListener("click", () => {
    clearFormErrors(appointmentForm);
    appointmentForm.reset();
    modalBackdrop.hidden = false;
  });

  modalBackdrop.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) modalBackdrop.hidden = true;
  });

  appointmentForm.addEventListener("submit", saveAppointment);
}

function showScreen(name) {
  Object.values(screens).forEach((screen) => screen.classList.remove("is-active"));
  screens[name].classList.add("is-active");
}

function renderIllnessInputs(count, values = getIllnessValues()) {
  const nextCount = Math.min(Math.max(count, 1), MAX_ILLNESSES);
  illnessList.innerHTML = "";

  for (let index = 0; index < nextCount; index += 1) {
    const wrapper = document.createElement("label");
    wrapper.className = "illness-row";
    wrapper.innerHTML = `
      <span class="illness-line"><span>${index === 0 ? "Hastalık bilgileri:" : "Hastalık bilgisi:"}</span><input type="text" name="illness" value="${escapeHtml(values[index] || "")}"></span>
      <small class="error" data-error-for="illness-${index}"></small>
    `;
    illnessList.appendChild(wrapper);
  }

  addIllnessButton.hidden = nextCount >= MAX_ILLNESSES;
}

function renderDepartments() {
  departmentsList.innerHTML = "";

  departmentOptions.forEach((department) => {
    const label = document.createElement("label");
    label.innerHTML = `<input type="checkbox" name="departments" value="${escapeHtml(department)}"><span>${department}</span>`;
    departmentsList.appendChild(label);
  });
}

function saveUser(event) {
  event.preventDefault();
  clearFormErrors(userForm);

  const illnesses = getIllnessValues();
  const selectedDepartments = [...document.querySelectorAll('input[name="departments"]:checked')].map((item) => item.value);
  const gender = document.querySelector('input[name="gender"]:checked')?.value || "";

  const user = {
    fullName: valueOf("fullName"),
    gender,
    birthDate: valueOf("birthDate"),
    height: valueOf("height"),
    weight: valueOf("weight"),
    bloodType: valueOf("bloodType"),
    illnesses,
    departments: selectedDepartments
  };

  const errors = [];
  ["fullName", "birthDate", "height", "weight", "bloodType"].forEach((field) => {
    if (!user[field]) errors.push(field);
  });
  if (!user.gender) errors.push("gender");
  if (illnesses.some((illness) => !illness)) {
    illnesses.forEach((illness, index) => {
      if (!illness) setError(`illness-${index}`);
    });
    errors.push("illnesses");
  }
  if (!selectedDepartments.length) errors.push("departments");

  errors.forEach(setError);
  if (errors.length) return;

  state.user = user;
  saveState();
  showScreen("home");
  renderHome();
}

function saveAppointment(event) {
  event.preventDefault();
  clearFormErrors(appointmentForm);

  const appointment = {
    id: Date.now().toString(),
    hospital: titleCase(valueOf("hospital")),
    department: titleCase(valueOf("appointmentDepartment")),
    date: valueOf("appointmentDate"),
    doctor: titleCase(valueOf("doctor")),
    room: valueOf("room")
  };

  const required = ["hospital", "appointmentDepartment", "appointmentDate", "doctor", "room"];
  const errors = required.filter((field) => !valueOf(field));
  errors.forEach(setError);
  if (errors.length) return;

  state.appointments.unshift(appointment);
  saveState();
  modalBackdrop.hidden = true;
  showScreen("home");
  renderAppointments();
}

function renderHome() {
  renderProfile();
  renderAppointments();
}

function renderProfile() {
  const user = state.user;
  const initial = (user.fullName.trim()[0] || "K").toLocaleUpperCase("tr-TR");
  profileButton.textContent = initial;

  profileDetails.innerHTML = [
    ["Ad Soyad", user.fullName],
    ["Cinsiyet", user.gender],
    ["Doğum Tarihi", user.birthDate],
    ["Boy", user.height],
    ["Kilo", user.weight],
    ["Kan Grubu", user.bloodType],
    ["Hastalık", user.illnesses.join(", ")],
    ["Takipli Bölümler", user.departments.join(", ")]
  ].map(([label, value]) => `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`).join("");
}

function renderAppointments() {
  appointmentsContainer.innerHTML = "";

  state.appointments.forEach((appointment) => {
    const card = document.createElement("article");
    card.className = "appointment-card";
    card.innerHTML = `
      <p><strong>Hastane adı:</strong> ${escapeHtml(appointment.hospital)}</p>
      <p><strong>Bölüm:</strong> ${escapeHtml(appointment.department)}</p>
      <p><strong>Tarih:</strong> ${escapeHtml(appointment.date)}</p>
      <p><strong>Doktor:</strong> ${escapeHtml(appointment.doctor)}</p>
      <p><strong>Doktor odası:</strong> ${escapeHtml(appointment.room)}</p>
      <button class="delete-appointment" type="button" aria-label="Randevuyu sil" data-id="${appointment.id}"></button>
    `;
    appointmentsContainer.appendChild(card);
  });

  document.querySelectorAll(".delete-appointment").forEach((button) => {
    button.addEventListener("dblclick", () => {
      state.appointments = state.appointments.filter((appointment) => appointment.id !== button.dataset.id);
      saveState();
      renderAppointments();
    });
  });
}

function populateUserForm(user) {
  document.getElementById("fullName").value = user.fullName || "";
  document.getElementById("birthDate").value = user.birthDate || "";
  document.getElementById("height").value = user.height || "";
  document.getElementById("weight").value = user.weight || "";
  document.getElementById("bloodType").value = user.bloodType || "";

  document.querySelectorAll('input[name="gender"]').forEach((input) => {
    input.checked = input.value === user.gender;
  });

  renderIllnessInputs(user.illnesses?.length || 1, user.illnesses || []);

  document.querySelectorAll('input[name="departments"]').forEach((input) => {
    input.checked = user.departments?.includes(input.value) || false;
  });
  updateDepartmentsButton();
}

function openDrawer() {
  profileDrawer.classList.add("is-open");
  drawerBackdrop.hidden = false;
}

function closeDrawer() {
  profileDrawer.classList.remove("is-open");
  drawerBackdrop.hidden = true;
}

function getIllnessValues() {
  return [...document.querySelectorAll('input[name="illness"]')].map((input) => input.value.trim());
}

function valueOf(id) {
  return document.getElementById(id).value.trim();
}

function clearFormErrors(form) {
  form.querySelectorAll(".error").forEach((error) => {
    error.textContent = "";
  });
}

function setError(field) {
  const target = document.querySelector(`[data-error-for="${field}"]`);
  if (target) target.textContent = "Bu alan boş bırakılamaz";
}

function titleCase(text) {
  return text
    .toLocaleLowerCase("tr-TR")
    .split(" ")
    .filter(Boolean)
    .map(normalizeTurkishWord)
    .map((word) => word.charAt(0).toLocaleUpperCase("tr-TR") + word.slice(1))
    .join(" ");
}

function normalizeTurkishWord(word) {
  const fixes = {
    suleyman: "süleyman",
    yalcin: "yalçın",
    şehır: "şehir",
    şehir: "şehir",
    sehir: "şehir",
    hastanesı: "hastanesi",
    hastanesi: "hastanesi",
    kadin: "kadın",
    dogum: "doğum",
    cocuk: "çocuk",
    goğus: "göğüs",
    gogus: "göğüs",
    noroloji: "nöroloji",
    romotoloji: "romatoloji",
    romatoloji: "romatoloji",
    uroloji: "üroloji",
    dahiliye: "dahiliye"
  };

  return fixes[word] || word;
}

function updateDepartmentsButton() {
  const count = document.querySelectorAll('input[name="departments"]:checked').length;
  departmentsToggle.textContent = count ? `${count} bölüm seçildi` : "Bölüm seç";
}

departmentsList.addEventListener("change", updateDepartmentsButton);

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { user: null, appointments: [] };
  } catch {
    return { user: null, appointments: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

