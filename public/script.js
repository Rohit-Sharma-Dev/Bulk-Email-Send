/**
 * Outreach — frontend logic
 * Email chips, resume upload, validation, API call, results
 */

const form          = document.getElementById("emailForm");
const hrEmailInput  = document.getElementById("hrEmailInput");
const hrEmailError  = document.getElementById("hrEmailError");
const addEmailBtn   = document.getElementById("addEmailBtn");
const chipContainer = document.getElementById("chipContainer");
const emptyChipsMsg = document.getElementById("emptyChipsMsg");
const emailCounter  = document.getElementById("emailCounter");
const emailCountNum = document.getElementById("emailCountNum");

const dropZone        = document.getElementById("dropZone");
const resumeFileInput = document.getElementById("resumeFile");
const filePreview     = document.getElementById("filePreview");
const fileNameEl      = document.getElementById("fileName");
const fileSizeEl      = document.getElementById("fileSize");
const fileTypeIcon    = document.getElementById("fileTypeIcon");
const removeFileBtn   = document.getElementById("removeFileBtn");
const resumeError     = document.getElementById("resumeError");

const subjectInput = document.getElementById("subject");
const messageInput = document.getElementById("message");
const charCount    = document.getElementById("charCount");

const sendBtn    = document.getElementById("sendBtn");
const btnText    = sendBtn.querySelector(".btn-text");
const btnLoading = sendBtn.querySelector(".btn-loading");
const sendHint   = document.getElementById("sendHint");

const resultsPanel   = document.getElementById("resultsPanel");
const resultsSummary = document.getElementById("resultsSummary");
const resultsBody    = document.getElementById("resultsBody");
const sendMoreBtn    = document.getElementById("sendMoreBtn");

let hrEmails   = [];
let resumeFile = null;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatBytes(bytes) {
  if (bytes < 1024)         return bytes + " B";
  if (bytes < 1024 * 1024)  return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function fileExtLabel(mime) {
  const map = {
    "application/pdf": "PDF",
    "application/msword": "DOC",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  };
  return map[mime] || "FILE";
}

// ── Email chips ───────────────────────────────────────────────────────────────

function addEmail() {
  const value = hrEmailInput.value.trim().toLowerCase();
  hrEmailError.textContent = "";

  if (!value) {
    hrEmailError.textContent = "Enter an email address.";
    return;
  }
  if (!isValidEmail(value)) {
    hrEmailError.textContent = "That doesn't look like a valid email.";
    return;
  }
  if (hrEmails.includes(value)) {
    hrEmailError.textContent = "Already added.";
    hrEmailInput.select();
    return;
  }

  hrEmails.push(value);
  hrEmailInput.value = "";
  hrEmailInput.focus();
  renderChips();
  updateSendButton();
}

function removeEmail(email) {
  hrEmails = hrEmails.filter((e) => e !== email);
  renderChips();
  updateSendButton();
}

function renderChips() {
  chipContainer.querySelectorAll(".chip").forEach((el) => el.remove());

  if (hrEmails.length === 0) {
    chipContainer.classList.remove("has-chips");
    emptyChipsMsg.classList.remove("hidden");
    emailCounter.classList.add("hidden");
    return;
  }

  chipContainer.classList.add("has-chips");
  emptyChipsMsg.classList.add("hidden");

  hrEmails.forEach((email) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `
      <span>${email}</span>
      <button type="button" class="chip-remove" aria-label="Remove ${email}">×</button>
    `;
    chip.querySelector(".chip-remove").addEventListener("click", () => removeEmail(email));
    chipContainer.appendChild(chip);
  });

  emailCountNum.textContent = hrEmails.length;
  emailCounter.classList.remove("hidden");
}

addEmailBtn.addEventListener("click", addEmail);

hrEmailInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); addEmail(); }
});

hrEmailInput.addEventListener("input", () => {
  if (hrEmailError.textContent) hrEmailError.textContent = "";
});

// ── Resume upload ─────────────────────────────────────────────────────────────

const ALLOWED_MIME = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_SIZE = 5 * 1024 * 1024;

function handleFileSelect(file) {
  resumeError.textContent = "";
  if (!file) return;

  if (!ALLOWED_MIME.includes(file.type)) {
    resumeError.textContent = "Only PDF, DOC, or DOCX files are allowed.";
    resumeFileInput.value = "";
    return;
  }

  if (file.size > MAX_SIZE) {
    resumeError.textContent = `Too large (${formatBytes(file.size)}). Max is 5 MB.`;
    resumeFileInput.value = "";
    return;
  }

  resumeFile = file;
  fileTypeIcon.textContent = fileExtLabel(file.type);
  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = formatBytes(file.size);
  filePreview.classList.remove("hidden");
  dropZone.classList.add("hidden");
}

resumeFileInput.addEventListener("change", (e) => handleFileSelect(e.target.files[0]));

dropZone.addEventListener("dragenter", (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragover",  (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragleave", ()  => dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  handleFileSelect(e.dataTransfer.files[0]);
});

dropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); resumeFileInput.click(); }
});

removeFileBtn.addEventListener("click", () => {
  resumeFile = null;
  resumeFileInput.value = "";
  filePreview.classList.add("hidden");
  dropZone.classList.remove("hidden");
  resumeError.textContent = "";
});

// ── Character count ───────────────────────────────────────────────────────────

messageInput.addEventListener("input", () => {
  charCount.textContent = messageInput.value.length;
});

// ── Send button ───────────────────────────────────────────────────────────────

function updateSendButton() {
  const hasEmails = hrEmails.length > 0;
  sendBtn.disabled = !hasEmails;
  sendHint.textContent = hasEmails
    ? `Ready — ${hrEmails.length} recipient${hrEmails.length === 1 ? "" : "s"}`
    : "Add at least one recipient to continue";
}

function setLoading(isLoading) {
  sendBtn.disabled = isLoading || hrEmails.length === 0;
  btnText.classList.toggle("hidden", isLoading);
  btnLoading.classList.toggle("hidden", !isLoading);
}

// ── Form submit ───────────────────────────────────────────────────────────────

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (hrEmails.length === 0) {
    hrEmailError.textContent = "Add at least one recipient.";
    hrEmailInput.focus();
    return;
  }

  const subject = subjectInput.value.trim();
  const message = messageInput.value.trim();

  if (!subject) {
    subjectInput.focus();
    subjectInput.style.borderColor = "var(--error)";
    setTimeout(() => (subjectInput.style.borderColor = ""), 2000);
    return;
  }

  if (!message) {
    messageInput.focus();
    messageInput.style.borderColor = "var(--error)";
    setTimeout(() => (messageInput.style.borderColor = ""), 2000);
    return;
  }

  setLoading(true);
  resultsPanel.classList.add("hidden");

  try {
    const formData = new FormData();
    formData.append("hrEmails", JSON.stringify(hrEmails));
    formData.append("subject", subject);
    formData.append("message", message);
    if (resumeFile) {
      formData.append("resume", resumeFile, resumeFile.name);
    }

    const response = await fetch("/api/send-email", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    renderResults(data);

  } catch (err) {
    renderResults({
      success: false,
      error: err.message || "Network error. Check your connection and try again.",
    });
  } finally {
    setLoading(false);
    updateSendButton();
  }
});

// ── Results ───────────────────────────────────────────────────────────────────

function renderResults(data) {
  resultsPanel.classList.remove("hidden");
  resultsBody.innerHTML = "";
  resultsSummary.className = "results-summary";

  if (!data.results) {
    resultsSummary.textContent = data.error || "Something went wrong.";
    resultsSummary.classList.add("is-error");
    resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const successCount = data.results.filter((r) => r.success).length;
  const total        = data.results.length;

  if (successCount === total) {
    resultsSummary.textContent = `All ${total} sent successfully.`;
    resultsSummary.classList.add("is-success");
  } else {
    resultsSummary.textContent = `${successCount} of ${total} sent.`;
  }

  data.results.forEach((result) => {
    const li = document.createElement("li");
    li.className = "result-item";

    const detail = result.success
      ? null
      : (result.error || "Unknown error");

    li.innerHTML = `
      <span class="result-email">${result.email}</span>
      <span class="result-status ${result.success ? "sent" : "failed"}">
        ${result.success ? "Sent" : "Failed"}
      </span>
      ${detail ? `<span class="result-detail">${detail}</span>` : ""}
    `;
    resultsBody.appendChild(li);
  });

  resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Reset ─────────────────────────────────────────────────────────────────────

sendMoreBtn.addEventListener("click", () => {
  hrEmails   = [];
  resumeFile = null;

  form.reset();
  charCount.textContent = "0";

  renderChips();

  filePreview.classList.add("hidden");
  dropZone.classList.remove("hidden");
  resumeError.textContent = "";

  resultsPanel.classList.add("hidden");
  updateSendButton();

  window.scrollTo({ top: 0, behavior: "smooth" });
});

updateSendButton();
