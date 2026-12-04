const form = document.querySelector("#feedback");

if (form) {
  const message = document.querySelector("#message");
  const count = document.querySelector("#count");
  const status = document.querySelector("#form-status");
  const dialog = document.querySelector("#saved-dialog");

  function updateCount() {
    count.value = message.value.length;
  }

  message.addEventListener("input", updateCount);
  form.addEventListener("reset", () => {
    count.value = "0";
    status.textContent = "";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const entry = Object.fromEntries(new FormData(form));
    try {
      const key = "hse-student-feedback";
      const entries = JSON.parse(localStorage.getItem(key) || "[]");
      entries.push(entry);
      localStorage.setItem(key, JSON.stringify(entries));
    } catch {
      status.textContent = "Сохранить отзыв в этом браузере не удалось.";
      return;
    }
    form.reset();
    status.textContent = "Отзыв сохранён в этом браузере.";
    dialog.showModal();
  });
}

const timeline = document.querySelector("#timeline")?.getContext("2d");
if (timeline) {
  const stages = ["Лекция", "Семинар", "Проект"];
  timeline.font = "13px system-ui";
  timeline.textAlign = "center";
  timeline.fillStyle = "#1747a6";
  timeline.fillRect(44, 9, 176, 2);
  stages.forEach((stage, index) => {
    const x = 44 + index * 88;
    timeline.beginPath();
    timeline.arc(x, 10, 5, 0, Math.PI * 2);
    timeline.fill();
    timeline.fillText(stage, x, 33);
  });
}
