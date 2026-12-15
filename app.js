const phonesCountBadge = document.getElementById("phonesCountBadge");
const brandSelect = document.getElementById("brandSelect");
const phoneSearch = document.getElementById("phoneSearch");
const searchSuggestions = document.getElementById("searchSuggestions");
const phoneSelect = document.getElementById("phoneSelect");
const fpsSelect = document.getElementById("fpsSelect");
const gyroSelect = document.getElementById("gyroSelect");
const sensTypeSelect = document.getElementById("sensTypeSelect");
const styleSelect = document.getElementById("styleSelect");
const weaponSelect = document.getElementById("weaponSelect");
const calcBtn = document.getElementById("calcBtn");
const copySensBtn = document.getElementById("copySensBtn");

const selectedDeviceTitle = document.getElementById("selectedDeviceTitle");
const selectedDeviceMeta = document.getElementById("selectedDeviceMeta");
const selectedFpsTag = document.getElementById("selectedFpsTag");
const sensOutputGrid = document.getElementById("sensOutputGrid");

phonesCountBadge.textContent = `📱 ${PHONES_DB.length} جهاز مسجل`;

const ARABIC_ALIASES = {
  "سامسونج": "samsung",
  "جالاكسي": "galaxy",
  "جلاكسى": "galaxy",
  "الترا": "ultra",
  "ألترا": "ultra",
  "نوت": "note",
  "ايفون": "iphone",
  "أيفون": "iphone",
  "ايباد": "ipad",
  "أيباد": "ipad",
  "شاومي": "xiaomi",
  "ريدمي": "redmi",
  "بوكو": "poco",
  "ريلمي": "realme",
  "انفينيكس": "infinix",
  "تكنو": "tecno",
  "اوبو": "oppo",
  "أوبو": "oppo",
  "فيفو": "vivo",
  "هونر": "honor",
  "هواوي": "huawei",
  "وان بلس": "oneplus",
  "ناثينج": "nothing"
};

function normalizeSearchQuery(rawText) {
  let q = rawText.trim().toLowerCase();
  if (!q) return "";
  Object.entries(ARABIC_ALIASES).forEach(([arWord, enWord]) => {
    if (q.includes(arWord)) {
      q = q.replaceAll(arWord, enWord);
    }
  });
  return q;
}

const brands = ["الكل", ...Array.from(new Set(PHONES_DB.map(p => p.brand)))];
brands.forEach(b => {
  const opt = document.createElement("option");
  opt.value = b;
  opt.textContent = b;
  brandSelect.appendChild(opt);
});

function getFilteredPhones() {
  const brandVal = brandSelect.value;
  const q = normalizeSearchQuery(phoneSearch.value);
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];

  return PHONES_DB.filter(p => {
    const brandOk = brandVal === "الكل" || p.brand === brandVal;
    const haystack = `${p.brand} ${p.model}`.toLowerCase();
    const queryOk = terms.every(term => haystack.includes(term));
    return brandOk && queryOk;
  });
}

function renderSuggestions(matches) {
  const rawQuery = phoneSearch.value.trim();
  if (!rawQuery) {
    searchSuggestions.classList.add("hidden");
    searchSuggestions.innerHTML = "";
    return;
  }

  const topMatches = matches.slice(0, 12);
  if (!topMatches.length) {
    searchSuggestions.innerHTML = `<div class="suggestion-item"><small>لا توجد موديلات مطابقة لـ "${rawQuery}"</small></div>`;
    searchSuggestions.classList.remove("hidden");
    return;
  }

  searchSuggestions.innerHTML = topMatches.map(item => {
    const dbIndex = PHONES_DB.indexOf(item);
    return `
      <div class="suggestion-item" data-index="${dbIndex}" role="option">
        <div>
          <strong>${item.brand} ${item.model}</strong>
          <small> • ${item.tier}</small>
        </div>
        <span class="suggestion-fps">${item.fps} FPS</span>
      </div>
    `;
  }).join("");

  searchSuggestions.classList.remove("hidden");
}

function populatePhoneDropdown(showList = false) {
  const filtered = getFilteredPhones();

  phoneSelect.innerHTML = "";
  if (!filtered.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "لا يوجد جهاز مطابق للبحث";
    phoneSelect.appendChild(opt);
    renderSuggestions([]);
    return;
  }

  filtered.forEach(p => {
    const idx = PHONES_DB.indexOf(p);
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = `${p.brand} — ${p.model} (${p.fps} FPS)`;
    phoneSelect.appendChild(opt);
  });

  syncFpsFromSelectedPhone();
  calculateSensitivity();
  if (showList) {
    renderSuggestions(filtered);
  }
}

function syncFpsFromSelectedPhone() {
  const idx = parseInt(phoneSelect.value, 10);
  if (isNaN(idx) || !PHONES_DB[idx]) return;
  fpsSelect.value = String(PHONES_DB[idx].fps);
}

function clampSens(val) {
  return Math.max(1, Math.min(400, Math.round(val)));
}

function calculateSensitivity() {
  const idx = parseInt(phoneSelect.value, 10);
  const phone = !isNaN(idx) && PHONES_DB[idx]
    ? PHONES_DB[idx]
    : { brand: "جهاز عام", model: "موديل مخصص", fps: 60 };
  const fps = parseInt(fpsSelect.value, 10) || 60;
  const gyro = gyroSelect.value;
  const sensType = sensTypeSelect ? sensTypeSelect.value : "both";
  const style = styleSelect.value;
  const weapon = weaponSelect.value;

  const fpsFactor = fps >= 120 ? 1.16 : fps >= 90 ? 1.09 : fps >= 60 ? 1.0 : fps >= 40 ? 0.93 : 0.87;
  const styleFactor = style === "close" ? 1.07 : style === "long" ? 0.94 : 1.0;
  const weaponRecoilBoost = weapon === "akm" ? 1.06 : weapon === "ump" ? 0.97 : 1.0;

  const camTpp = clampSens(115 * fpsFactor * styleFactor);
  const adsRedDot = clampSens(56 * fpsFactor * weaponRecoilBoost);
  const ads3x = clampSens(34 * fpsFactor * weaponRecoilBoost);
  const ads6x = clampSens(22 * fpsFactor * weaponRecoilBoost);

  const gyroMul = gyro === "full" ? 1.0 : gyro === "scope" ? 0.85 : 0.0;
  const gyroTpp = gyro === "off" ? "مغلق" : clampSens(285 * fpsFactor * gyroMul);
  const gyroRedDot = gyro === "off" ? "مغلق" : clampSens(295 * fpsFactor * gyroMul * weaponRecoilBoost);
  const gyro3x = gyro === "off" ? "مغلق" : clampSens(210 * fpsFactor * gyroMul * weaponRecoilBoost);
  const gyro6x = gyro === "off" ? "مغلق" : clampSens(115 * fpsFactor * gyroMul * weaponRecoilBoost);

  selectedDeviceTitle.textContent = `${phone.brand} ${phone.model}`;
  const sensTypeLabel = sensTypeSelect ? sensTypeSelect.options[sensTypeSelect.selectedIndex].text : "الكاميرا والجيروسكوب معاً";
  selectedDeviceMeta.textContent = `القسم: ${sensTypeLabel} • السلاح: ${weapon.toUpperCase()} • النمط: ${styleSelect.options[styleSelect.selectedIndex].text}`;
  selectedFpsTag.textContent = `${fps} فريم`;

  const cameraRows = [
    ["كاميرا TPP (بدون سكوب)", camTpp],
    ["ADS نقطة حمراء / هولو", adsRedDot],
    ["ADS سكوب 3x", ads3x],
    ["ADS سكوب 6x", ads6x]
  ];

  const gyroRows = [
    ["جيروسكوب TPP", gyroTpp],
    ["جيروسكوب نقطة حمراء", gyroRedDot],
    ["جيروسكوب 3x", gyro3x],
    ["جيروسكوب 6x", gyro6x]
  ];

  const rows =
    sensType === "camera" ? cameraRows :
    sensType === "gyro" ? gyroRows :
    [...cameraRows, ...gyroRows];

  sensOutputGrid.innerHTML = rows.map(([label, val]) => `
    <div class="sens-box">
      <span>${label}</span>
      <strong>${val}</strong>
    </div>
  `).join("");
}

brandSelect.addEventListener("change", () => populatePhoneDropdown(Boolean(phoneSearch.value.trim())));

phoneSearch.addEventListener("input", () => {
  populatePhoneDropdown(true);
});

phoneSearch.addEventListener("focus", () => {
  if (phoneSearch.value.trim()) {
    renderSuggestions(getFilteredPhones());
  }
});

searchSuggestions.addEventListener("click", (e) => {
  const target = e.target.closest(".suggestion-item");
  if (!target || !target.dataset.index) return;
  const dbIndex = parseInt(target.dataset.index, 10);
  if (isNaN(dbIndex) || !PHONES_DB[dbIndex]) return;

  const chosenPhone = PHONES_DB[dbIndex];
  brandSelect.value = "الكل";
  phoneSearch.value = `${chosenPhone.brand} ${chosenPhone.model}`;
  populatePhoneDropdown(false);
  phoneSelect.value = String(dbIndex);
  syncFpsFromSelectedPhone();
  calculateSensitivity();
  searchSuggestions.classList.add("hidden");
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrapper")) {
    searchSuggestions.classList.add("hidden");
  }
});

phoneSelect.addEventListener("change", () => {
  syncFpsFromSelectedPhone();
  calculateSensitivity();
});

[fpsSelect, gyroSelect, sensTypeSelect, styleSelect, weaponSelect].filter(Boolean).forEach(el => {
  el.addEventListener("change", calculateSensitivity);
});

calcBtn.addEventListener("click", calculateSensitivity);

copySensBtn.addEventListener("click", () => {
  const lines = [
    `الجهاز: ${selectedDeviceTitle.textContent} (${selectedFpsTag.textContent})`,
    ...Array.from(sensOutputGrid.querySelectorAll(".sens-box")).map(box => {
      const k = box.querySelector("span").textContent;
      const v = box.querySelector("strong").textContent;
      return `${k}: ${v}`;
    })
  ];
  navigator.clipboard?.writeText(lines.join("\n"));
  copySensBtn.textContent = "تم نسخ الحساسية ✓";
  setTimeout(() => { copySensBtn.textContent = "نسخ ملخص الحساسية"; }, 1800);
});

populatePhoneDropdown(false);
