const form = document.querySelector("#parking-form");
const vehicleInput = document.querySelector("#vehicle-name");
const entryInput = document.querySelector("#entry-time");
const exitInput = document.querySelector("#exit-time");
const firstRateInput = document.querySelector("#first-hour-rate");
const extraRateInput = document.querySelector("#extra-hour-rate");
const feeResult = document.querySelector("#fee-result");
const resultMessage = document.querySelector("#result-message");
const durationResult = document.querySelector("#duration-result");
const hoursResult = document.querySelector("#hours-result");
const vehicleResult = document.querySelector("#vehicle-result");
const errorMessage = document.querySelector("#error-message");
const installButton = document.querySelector("#install-button");
const connectionStatus = document.querySelector("#connection-status");
const databaseNotice = document.querySelector("#database-notice");
const historyList = document.querySelector("#history-list");
const historyCount = document.querySelector("#history-count");
const historyStatus = document.querySelector("#history-status");
const historyPageLabel = document.querySelector("#history-page-label");
const historyPrevious = document.querySelector("#history-previous");
const historyNext = document.querySelector("#history-next");

const PAGE_SIZE = 8;
const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const config = window.SUPABASE_CONFIG || {};
const databaseReady = Boolean(
  window.supabase?.createClient
  && typeof config.url === "string" && /^https:\/\//.test(config.url)
  && typeof config.publishableKey === "string" && config.publishableKey.length > 20
  && !config.publishableKey.includes("YOUR_")
);
const database = databaseReady ? window.supabase.createClient(config.url, config.publishableKey) : null;
let installPrompt = null;
let historyPage = 1;
let historyPageCount = 1;
let historyRequest = 0;

if (!databaseReady) {
  databaseNotice.textContent = "Database setup is not finished. Add your Supabase Project URL and Publishable key in supabase-config.js, then run supabase_schema.sql in Supabase SQL Editor.";
  databaseNotice.hidden = false;
  historyStatus.textContent = "The calculator works, but parking records will not be saved until Supabase is connected.";
}

function minutesFromTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;
  return `${hours} hr ${remainingMinutes} min`;
}

function dateAtTime(value, dayOffset = 0) {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium", timeStyle: "short"
  }).format(date);
}

function showHistoryMessage(message, className = "history-empty") {
  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.textContent = message;
  historyList.replaceChildren(paragraph);
}

async function loadHistory() {
  if (!databaseReady || !navigator.onLine) {
    if (!navigator.onLine) historyStatus.textContent = "Offline: saved records will appear when you reconnect.";
    return;
  }
  const request = ++historyRequest;
  historyStatus.textContent = "Loading saved records…";
  try {
    const start = (historyPage - 1) * PAGE_SIZE;
    const { data, count, error } = await database
      .from("parking_records")
      .select("id,vehicle_label,entry_at,exit_at,duration_minutes,billed_hours,first_hour_rate,extra_hour_rate,estimated_fee,created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(start, start + PAGE_SIZE - 1);
    if (error) throw error;
    if (request !== historyRequest) return;

    const total = count || 0;
    historyCount.textContent = String(total);
    historyPageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (historyPage > historyPageCount) {
      historyPage = historyPageCount;
      return loadHistory();
    }
    historyPageLabel.textContent = `Page ${historyPage} of ${historyPageCount}`;
    historyPrevious.disabled = historyPage <= 1;
    historyNext.disabled = historyPage >= historyPageCount;
    historyList.replaceChildren();

    if (!data?.length) {
      showHistoryMessage("No parking records yet. Calculate a fee to save the first record.");
    } else {
      for (const record of data) {
        const card = document.createElement("article");
        card.className = "history-record";
        const top = document.createElement("div");
        top.className = "history-record-top";
        const vehicle = document.createElement("strong");
        vehicle.textContent = record.vehicle_label || "Not provided";
        const time = document.createElement("time");
        time.dateTime = record.created_at;
        time.textContent = formatDate(record.created_at);
        top.append(vehicle, time);

        const detail = document.createElement("p");
        detail.className = "history-record-detail";
        detail.textContent = `${formatDate(record.entry_at)} → ${formatDate(record.exit_at)} · ${formatDuration(record.duration_minutes)} · ${record.billed_hours} billed ${record.billed_hours === 1 ? "hour" : "hours"}`;

        const amounts = document.createElement("p");
        amounts.className = "history-record-rates";
        amounts.textContent = `First hour ${peso.format(Number(record.first_hour_rate))} · Extra hour ${peso.format(Number(record.extra_hour_rate))}`;

        const fee = document.createElement("strong");
        fee.className = "history-record-fee";
        fee.textContent = peso.format(Number(record.estimated_fee));
        card.append(top, detail, amounts, fee);
        historyList.append(card);
      }
    }
    historyStatus.textContent = total ? "Parking records are saved in the shared Supabase database." : "";
  } catch (error) {
    if (request !== historyRequest) return;
    historyCount.textContent = "0";
    historyPageLabel.textContent = "Page 1 of 1";
    historyPrevious.disabled = true;
    historyNext.disabled = true;
    showHistoryMessage("Could not load parking history. Check that supabase_schema.sql has been run and the project keys are correct.");
    historyStatus.textContent = error.message;
  }
}

async function saveRecord(record) {
  if (!databaseReady) {
    historyStatus.textContent = "Calculated successfully, but not saved. Connect Supabase to save parking records.";
    return;
  }
  if (!navigator.onLine) {
    historyStatus.textContent = "Calculated successfully, but not saved. Reconnect to save this record.";
    return;
  }
  historyStatus.textContent = "Saving parking record…";
  const { error } = await database.from("parking_records").insert(record);
  if (error) {
    historyStatus.textContent = `Could not save record: ${error.message}`;
    return;
  }
  historyPage = 1;
  historyStatus.textContent = "Parking record saved.";
  await loadHistory();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;

  const entry = entryInput.value;
  const exit = exitInput.value;
  const firstRate = Number(firstRateInput.value);
  const extraRate = Number(extraRateInput.value);

  if (!entry || !exit) {
    errorMessage.textContent = "Please enter both the entry and exit times.";
    errorMessage.hidden = false;
    return;
  }
  if (!Number.isFinite(firstRate) || !Number.isFinite(extraRate) || firstRate < 0 || extraRate < 0) {
    errorMessage.textContent = "Parking rates must be zero or greater.";
    errorMessage.hidden = false;
    return;
  }

  const entryMinutes = minutesFromTime(entry);
  let exitMinutes = minutesFromTime(exit);
  const overnight = exitMinutes < entryMinutes;
  if (overnight) exitMinutes += 24 * 60;
  const duration = exitMinutes - entryMinutes;
  if (duration === 0) {
    errorMessage.textContent = "Entry and exit times cannot be the same. Enter a different exit time.";
    errorMessage.hidden = false;
    return;
  }

  const billedHours = Math.ceil(duration / 60);
  const fee = firstRate + Math.max(0, billedHours - 1) * extraRate;
  const vehicle = vehicleInput.value.trim() || "Not provided";
  feeResult.textContent = peso.format(fee);
  resultMessage.textContent = `Estimated charge for ${vehicleInput.value.trim() || "your vehicle"}.`;
  durationResult.textContent = formatDuration(duration);
  hoursResult.textContent = `${billedHours} ${billedHours === 1 ? "hour" : "hours"}`;
  vehicleResult.textContent = vehicle;

  await saveRecord({
    vehicle_label: vehicle,
    entry_at: dateAtTime(entry),
    exit_at: dateAtTime(exit, overnight ? 1 : 0),
    duration_minutes: duration,
    billed_hours: billedHours,
    first_hour_rate: firstRate,
    extra_hour_rate: extraRate,
    estimated_fee: fee
  });
});

function updateConnection() {
  const online = navigator.onLine;
  connectionStatus.classList.toggle("online", online);
  connectionStatus.classList.toggle("offline", !online);
  connectionStatus.lastChild.textContent = online ? " Online" : " Offline";
  if (online) loadHistory();
  else historyStatus.textContent = "Offline: you can calculate fees, but new records need internet to save.";
}

historyPrevious.addEventListener("click", () => {
  if (historyPage > 1) {
    historyPage -= 1;
    loadHistory();
  }
});
historyNext.addEventListener("click", () => {
  if (historyPage < historyPageCount) {
    historyPage += 1;
    loadHistory();
  }
});

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) {
    alert("To install, use your browser menu and choose Install app or Add to Home Screen.");
    return;
  }
  await installPrompt.prompt();
  installPrompt = null;
});

window.addEventListener("appinstalled", () => {
  installButton.textContent = "App installed";
  installButton.disabled = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.error("Offline support could not start:", error);
    });
  });
}

historyPageLabel.textContent = "Page 1 of 1";
updateConnection();
