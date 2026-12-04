function initFeedback() {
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
}

function initRating() {
  const rating = document.querySelector("#rating");
  if (!rating) return;
  const ratingProgress = document.querySelector("#rating-progress");
  function showRating(value) {
    ratingProgress.value = rating.validity.valid ? Number(value) : 0;
  }
  rating.addEventListener("input", () => showRating(rating.value));
  rating.form.addEventListener("reset", () => queueMicrotask(() => showRating(rating.value)));
  showRating(rating.value);
}

function drawSchedule() {
  const scale = document.querySelector("#pair-times");
  if (!scale) return;
  const context = scale.getContext("2d");
  const starts = ["09:30", "11:10", "13:00", "14:40", "16:20", "18:10", "19:40"];
  if (context) {
    const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const first = minutes(starts[0]);
    const duration = minutes(starts.at(-1)) - first;
    context.strokeStyle = "#a84400";
    context.fillStyle = "#a84400";
    context.lineWidth = 2;
    context.font = "24px system-ui";
    context.textAlign = "center";
    context.fillRect(42, 16, 576, 2);
    starts.forEach((time) => {
      const x = 42 + (minutes(time) - first) / duration * 576;
      context.beginPath();
      context.arc(x, 17, 5, 0, Math.PI * 2);
      context.fill();
      context.fillText(time, x, 54);
    });
  }
}

function initMap() {
  const container = document.querySelector("#hse-map");
  if (!container) return;

  const status = document.querySelector("#map-status");
  if (!window.L) {
    status.textContent = "Карта не загрузилась. Адрес корпуса указан выше.";
    status.hidden = false;
    return;
  }

  const campus = [55.754097, 37.649247];
  const map = L.map(container, { scrollWheelZoom: false }).setView(campus, 16);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  tiles.on("tileerror", () => {
    status.textContent = "Не удалось загрузить часть карты. Адрес корпуса указан выше.";
    status.hidden = false;
  });
  L.marker(campus, { alt: "НИУ ВШЭ, Покровский бульвар, 11" })
    .addTo(map)
    .bindPopup("НИУ ВШЭ<br>Покровский бульвар, 11");
}

const chatTopics = [
  {
    pattern: /расписани|пар[ауые]|пары|во сколько|начина/,
    replies: [
      "По расписанию на странице первая пара начинается в 09:30.",
      "В таблице выше есть время моих пар. Линейная алгебра начинается в 11:10."
    ]
  },
  {
    pattern: /лаборатор|практик|программир|алгоритм/,
    replies: [
      "На практике мы пишем программы и проверяем их на разных входных данных.",
      "Пример лабораторной есть в разделе «Что мы делаем на занятиях»."
    ]
  },
  {
    pattern: /адрес|корпус|покров|карт[аеу]|как добрат/,
    replies: [
      "Московский корпус находится на Покровском бульваре, 11. Нажми на метку на карте.",
      "Открой карту над чатом. Она показывает корпус ВШЭ на Покровке."
    ]
  },
  {
    pattern: /привет|здравствуй|добрый день/,
    replies: [
      "Привет! Что хочешь узнать про учёбу?",
      "Здравствуй! Можешь спросить про пары, практику или корпус."
    ]
  }
];

function chooseReply(message) {
  const topic = chatTopics.find(({ pattern }) => pattern.test(message.toLowerCase()));
  if (!topic) return "Попробуй спросить про расписание, практику или адрес корпуса.";
  return topic.replies[Math.floor(Math.random() * topic.replies.length)];
}

function initChat() {
  const form = document.querySelector("#chat-form");
  if (!form) return;

  const log = document.querySelector("#chat-log");
  const input = document.querySelector("#chat-input");
  const button = document.querySelector("#voice-button");
  const status = document.querySelector("#voice-status");

  function addMessage(author, message) {
    const item = document.createElement("li");
    item.className = author === "Ты" ? "chat-message chat-message-user" : "chat-message";
    const label = document.createElement("strong");
    label.textContent = author;
    item.append(label, message);
    log.append(item);
    log.scrollTop = log.scrollHeight;
  }

  function addText(author, text) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    addMessage(author, paragraph);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message) {
      input.focus();
      return;
    }
    addText("Ты", message);
    addText("Автор", chooseReply(message));
    input.value = "";
    input.focus();
  });

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    button.disabled = true;
    status.textContent = "Запись звука недоступна в этом браузере.";
    return;
  }

  let recording;
  button.addEventListener("click", async () => {
    if (recording?.state === "recording") {
      button.disabled = true;
      recording.stop();
      return;
    }

    let stream;
    button.disabled = true;
    status.textContent = "Разреши доступ к микрофону, чтобы начать запись.";

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      let failed = false;
      let timer;

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) chunks.push(event.data);
      });

      recorder.addEventListener("error", () => {
        failed = true;
      });

      recorder.addEventListener("stop", () => {
        clearTimeout(timer);
        stream.getTracks().forEach((track) => track.stop());
        recording = undefined;
        button.disabled = false;
        button.textContent = "Записать голосовое";

        if (failed || chunks.length === 0) {
          status.textContent = "Запись не получилась. Попробуй ещё раз.";
          return;
        }

        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "metadata";
        audio.setAttribute("aria-label", "Голосовое сообщение");
        audio.src = URL.createObjectURL(new Blob(chunks, {
          type: recorder.mimeType || chunks[0].type
        }));
        addMessage("Ты", audio);
        addText("Автор", "Голосовое можно прослушать прямо в чате. Для ответа по теме напиши текст.");
        status.textContent = "Голосовое добавлено в чат.";
      });

      recorder.start();
      recording = recorder;
      button.disabled = false;
      button.textContent = "Остановить и отправить";
      status.textContent = "Идёт запись. Максимум 60 секунд.";
      timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 60000);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      button.disabled = false;
      status.textContent = "Микрофон недоступен. Проверь разрешение браузера и попробуй ещё раз.";
    }
  });
}

window.onload = function () {
  initFeedback();
  initRating();
  drawSchedule();
  initChat();
  initMap();
};
