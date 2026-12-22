(function () {
  const questionsContainer = document.getElementById("questions-container");
  const form = document.getElementById("gift-form");
  const errorBox = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");

  const dropzone = document.getElementById("dropzone");
  const photoInput = document.getElementById("photo-input");
  const previewGrid = document.getElementById("preview-grid");

  const shareModal = document.getElementById("share-modal");
  const modalSubtitle = document.getElementById("modal-subtitle");
  const localWarning = document.getElementById("local-warning");
  const shareUrlInput = document.getElementById("share-url-input");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const whatsappBtn = document.getElementById("whatsapp-btn");
  const previewGiftBtn = document.getElementById("preview-gift-btn");

  let questions = [];
  let selectedFiles = [];

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.style.display = "block";
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function clearError() {
    errorBox.style.display = "none";
    errorBox.textContent = "";
  }

  function renderQuestions(list) {
    questionsContainer.innerHTML = "";
    list.forEach((q, idx) => {
      const card = document.createElement("section");
      card.className = "card";
      card.dataset.key = q.key;

      const optionsHtml = q.options
        .map((opt, oIdx) => {
          const id = `q_${q.key}_${oIdx}`;
          return `
            <label class="option-pill" for="${id}">
              <input type="radio" id="${id}" name="q_${q.key}" value="${opt.replace(/"/g, "&quot;")}" />
              <span>${opt}</span>
            </label>
          `;
        })
        .join("");

      card.innerHTML = `
        <span class="card-badge">Chapter ${idx + 1} of ${list.length}</span>
        <h2>${q.prompt}</h2>
        <div class="options-grid">${optionsHtml}</div>
        <div class="other-input-wrap" id="other_wrap_${q.key}">
          <input
            type="text"
            class="text-input"
            id="other_input_${q.key}"
            placeholder="Type your own answer here..."
            maxlength="220"
          />
        </div>
      `;

      const pills = card.querySelectorAll(".option-pill");
      const otherWrap = card.querySelector(`#other_wrap_${q.key}`);
      const otherInput = card.querySelector(`#other_input_${q.key}`);

      pills.forEach((pill) => {
        const radio = pill.querySelector("input[type='radio']");
        radio.addEventListener("change", () => {
          pills.forEach((p) => p.classList.remove("selected"));
          pill.classList.add("selected");
          if (radio.value.toLowerCase() === "other") {
            otherWrap.classList.add("visible");
            otherInput.focus();
          } else {
            otherWrap.classList.remove("visible");
          }
        });
      });

      questionsContainer.appendChild(card);
    });
  }

  async function loadQuestions() {
    try {
      const res = await fetch("/api/questions");
      if (!res.ok) throw new Error("Failed to load questions");
      questions = await res.json();
      renderQuestions(questions);
    } catch {
      showError("Could not load questions from the server. Please refresh and try again.");
    }
  }

  function addFiles(fileList) {
    for (const file of fileList) {
      if (!file.type.startsWith("image/")) continue;
      selectedFiles.push(file);
    }
    renderPreviews();
  }

  function renderPreviews() {
    previewGrid.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const item = document.createElement("div");
      item.className = "preview-item";
      const img = document.createElement("img");
      img.alt = file.name;
      img.src = URL.createObjectURL(file);

      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "preview-remove";
      rm.title = "Remove photo";
      rm.textContent = "×";
      rm.addEventListener("click", () => {
        selectedFiles.splice(index, 1);
        renderPreviews();
      });

      item.appendChild(img);
      item.appendChild(rm);
      previewGrid.appendChild(item);
    });
  }

  dropzone.addEventListener("click", () => photoInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      photoInput.click();
    }
  });
  photoInput.addEventListener("change", (e) => {
    if (e.target.files) addFiles(e.target.files);
    photoInput.value = "";
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
  });
  ["dragleave", "drop"].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    });
  });
  dropzone.addEventListener("drop", (e) => {
    if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();

    const sender = document.getElementById("sender_name").value.trim();
    const recipient = document.getElementById("recipient_name").value.trim();
    const extraMessage = document.getElementById("extra_message").value.trim();

    if (!sender || !recipient) {
      showError("Please enter both your name and the recipient's name.");
      return;
    }

    const answers = [];
    for (const q of questions) {
      const checked = form.querySelector(`input[name="q_${q.key}"]:checked`);
      if (!checked) {
        showError(`Please pick an answer for: "${q.prompt}"`);
        return;
      }
      let customText = "";
      if (checked.value.toLowerCase() === "other") {
        customText = document.getElementById(`other_input_${q.key}`).value.trim();
        if (!customText) {
          showError(`Please type your custom answer for: "${q.prompt}"`);
          return;
        }
      }
      answers.push({
        question_key: q.key,
        selected_option: checked.value,
        custom_text: customText,
      });
    }

    const formData = new FormData();
    formData.append("sender_name", sender);
    formData.append("recipient_name", recipient);
    formData.append("answers_json", JSON.stringify(answers));
    formData.append("extra_message", extraMessage);
    for (const file of selectedFiles) {
      formData.append("photos", file);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sealing your gift... 🎀";

    try {
      const res = await fetch("/api/gifts", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Something went wrong while creating the gift.");
      }

      modalSubtitle.textContent = `Share this private link with ${data.recipient_name} so they can unwrap every surprise.`;
      shareUrlInput.value = data.share_url;
      whatsappBtn.href = data.whatsapp_url;
      previewGiftBtn.href = data.share_path;

      if (data.is_local_url) {
        localWarning.classList.add("visible");
      } else {
        localWarning.classList.remove("visible");
      }

      shareModal.classList.add("open");

      if (window.launchConfetti) {
        window.launchConfetti(window.innerWidth / 2, window.innerHeight / 2, 46);
      }
    } catch (err) {
      showError(err.message || "Failed to wrap gift. Please try again.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Seal & Wrap My Gift ✨";
    }
  });

  copyLinkBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareUrlInput.value);
      copyLinkBtn.textContent = "Copied ✓";
    } catch {
      shareUrlInput.select();
      document.execCommand("copy");
      copyLinkBtn.textContent = "Copied ✓";
    }
    setTimeout(() => {
      copyLinkBtn.textContent = "Copy";
    }, 2200);
  });

  loadQuestions();
})();
