
const STORAGE_KEY = "penguin-diary-entries-v1";
const WORD_SETTINGS_KEY = "penguin-diary-word-settings-v1";

const moodInfo = {
  good: {
    label: "いい日",
    image: "mood-good.png"
  },
  normal: {
    label: "普通の日",
    image: "mood-normal.jpg"
  },
  bad: {
    label: "悪い日",
    image: "mood-bad.jpg"
  }
};

const today = getLocalDateString(new Date());

let selectedDate = today;
let selectedMood = null;
let statsPeriod = "all";
let rankingPeriod = "all";

let entries = loadEntries();
let wordSettings = loadWordSettings();

const todayDate = document.getElementById("today-date");
const entryDateInput = document.getElementById("entry-date");
const moodQuestion = document.getElementById("mood-question");
const diaryText = document.getElementById("diary-text");
const saveButton = document.getElementById("save-button");
const saveMessage = document.getElementById("save-message");
const charCount = document.getElementById("char-count");
const diaryList = document.getElementById("diary-list");
const rankingMonth = document.getElementById("ranking-month");
const backupMessage = document.getElementById("backup-message");

// 初期設定
todayDate.textContent = formatDate(today);
entryDateInput.value = today;
entryDateInput.max = today;
rankingMonth.value = today.slice(0, 7);

// 文字数カウント
diaryText.addEventListener("input", () => {
  charCount.textContent = `${diaryText.value.length} / 1000`;
});

// 気分ボタン
document.querySelectorAll(".mood-button").forEach(button => {
  button.addEventListener("click", () => {
    selectMood(button.dataset.mood);
  });
});

// 統計期間の切り替え
document.querySelectorAll(".stats-tab").forEach(button => {
  button.addEventListener("click", () => {
    statsPeriod = button.dataset.period;

    document.querySelectorAll(".stats-tab").forEach(tab => {
      tab.classList.toggle(
        "active",
        tab.dataset.period === statsPeriod
      );
    });

    renderStats();
  });
});

// ランキング期間の切り替え
document.querySelectorAll(".ranking-period").forEach(button => {
  button.addEventListener("click", () => {
    rankingPeriod = button.dataset.rankingPeriod;

    document.querySelectorAll(".ranking-period").forEach(tab => {
      tab.classList.toggle(
        "active",
        tab.dataset.rankingPeriod === rankingPeriod
      );
    });

    renderWordRanking();
  });
});

// 月を変更したとき
rankingMonth.addEventListener("change", renderWordRanking);

// 日記保存
saveButton.addEventListener("click", saveSelectedDate);

// 日付変更
entryDateInput.addEventListener("change", () => {
  if (!entryDateInput.value) return;

  if (entryDateInput.value > today) {
    entryDateInput.value = today;
    saveMessage.textContent = "未来の日付には日記を作成できないよ。";
    return;
  }

  selectedDate = entryDateInput.value;
  loadSelectedDateIntoEditor();
});

// 今日に戻る
document.getElementById("back-to-today").addEventListener("click", () => {
  selectedDate = today;
  entryDateInput.value = today;
  loadSelectedDateIntoEditor();
});

// 単語登録
document.getElementById("add-word-setting")
  .addEventListener("click", addWordSetting);

document.getElementById("word-setting-input")
  .addEventListener("keydown", event => {
    if (event.key === "Enter") {
      addWordSetting();
    }
  });

// 単語検索を閉じる
document.getElementById("close-word-search")
  .addEventListener("click", () => {
    document.getElementById("word-search-results").hidden = true;
  });

// バックアップ
document.getElementById("export-button").addEventListener("click", exportBackup);
document.getElementById("import-file").addEventListener("change", importBackup);

// 初回表示
render();


// -----------------------------
// 日付関係
// -----------------------------

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  return `${year}年${month}月${day}日（${weekdays[date.getDay()]}）`;
}


// -----------------------------
// 日記データの保存・読み込み
// -----------------------------

function loadEntries() {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(parsed)
      ? parsed.filter(isValidEntry)
      : [];
  } catch {
    return [];
  }
}

function isValidEntry(entry) {
  return (
    entry &&
    typeof entry.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.date) &&
    Object.hasOwn(moodInfo, entry.mood) &&
    typeof entry.text === "string"
  );
}

function persistEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    saveMessage.textContent =
      "保存できなかったよ。ブラウザの保存容量を確認してね。";
    return false;
  }
}


// -----------------------------
// 気分の選択
// -----------------------------

function selectMood(mood) {
  if (!moodInfo[mood]) return;

  selectedMood = mood;

  document.querySelectorAll(".mood-button").forEach(button => {
    const active = button.dataset.mood === mood;

    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });
}


// -----------------------------
// 日記の保存
// -----------------------------

function saveSelectedDate() {
  if (!selectedMood) {
    saveMessage.textContent = "先に日記の気分を選んでね。";
    return;
  }

  if (selectedDate > today) {
    saveMessage.textContent = "未来の日付には日記を作成できないよ。";
    return;
  }

  const entry = {
    date: selectedDate,
    mood: selectedMood,
    text: diaryText.value.trim()
  };

  const existingIndex = entries.findIndex(
    item => item.date === selectedDate
  );

  if (existingIndex >= 0) {
    entries[existingIndex] = entry;
  } else {
    entries.push(entry);
  }

  if (!persistEntries()) return;

  saveMessage.textContent =
    `${formatDate(selectedDate)} の日記を保存したよ！`;

  render();
}


// -----------------------------
// 日記編集画面に読み込む
// -----------------------------

function loadSelectedDateIntoEditor() {
  const entry = entries.find(item => item.date === selectedDate);

  selectedMood = entry ? entry.mood : null;

  document.querySelectorAll(".mood-button").forEach(button => {
    const active = button.dataset.mood === selectedMood;

    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  diaryText.value = entry ? entry.text : "";
  charCount.textContent = `${diaryText.value.length} / 1000`;

  const isToday = selectedDate === today;

  moodQuestion.textContent = isToday
    ? "今日はどんな一日だった？"
    : `${formatDate(selectedDate)} はどんな一日だった？`;

  saveButton.textContent = entry
    ? "日記を更新する"
    : "日記を保存する";

  saveMessage.textContent = "";
}


// -----------------------------
// 全体の再描画
// -----------------------------

function render() {
  renderStats();
  renderWordRanking();
  renderWordSettings();
  renderHistory();
  loadSelectedDateIntoEditor();
}


// -----------------------------
// 日記の気分集計
// -----------------------------

function renderStats() {
  const month = today.slice(0, 7);

  const targetEntries = statsPeriod === "month"
    ? entries.filter(entry => entry.date.startsWith(month))
    : entries;

  const counts = {
    good: 0,
    normal: 0,
    bad: 0
  };

  targetEntries.forEach(entry => {
    counts[entry.mood]++;
  });

  document.getElementById("good-count").textContent = counts.good;
  document.getElementById("normal-count").textContent = counts.normal;
  document.getElementById("bad-count").textContent = counts.bad;

  document.getElementById("stats-caption").textContent =
    statsPeriod === "month"
      ? `${month.replace("-", "年")}月の記録`
      : "これまでの全記録";
}


// -----------------------------
// 単語の抽出
// -----------------------------

function extractWords(text) {
  const normalized = (text || "")
    .toLocaleLowerCase("ja")
    .replace(
      /[！!？?。、,.「」『』（）()［］【】…・〜～\n\r\t]/g,
      " "
    );

  const stopWords = new Set([
    "する", "いる", "ある", "なる", "こと", "もの", "これ", "それ",
    "ため", "よう", "さん", "今日", "昨日", "明日", "自分", "私",
    "僕", "あなた", "そして", "でも", "から", "まで", "ので",
    "のに", "です", "ます", "した", "して", "だった", "けど",
    "など", "ここ", "そこ", "とても", "ちょっと", "何", "何か",
    "思う", "感じ", "みたい", "あと", "今回", "全部"
  ]);

  // 日本語の単語分割に対応したブラウザではこちらを使用
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter("ja", {
      granularity: "word"
    });

    return [...segmenter.segment(normalized)]
      .filter(part => part.isWordLike)
      .map(part => part.segment.trim())
      .filter(word =>
        word.length >= 2 &&
        !stopWords.has(word) &&
        !/^[0-9０-９]+$/.test(word)
      );
  }

  // Segmenter非対応ブラウザ用
  const matches = normalized.match(
    /[一-龠々〆ヵヶぁ-ゖァ-ヺー]{2,}|[a-z]{2,}/g
  ) || [];

  return matches.filter(word => !stopWords.has(word));
}


// -----------------------------
// 単語ランキング
// -----------------------------

function renderWordRanking() {
  const month = rankingMonth.value;
  const list = document.getElementById("word-ranking");

  list.replaceChildren();

  let targetEntries = entries;

  // 今月ランキング
  if (rankingPeriod === "month") {
    if (!month) {
      addRankingEmpty(list, "集計する月を選んでね。");
      return;
    }

    targetEntries = entries.filter(entry =>
      entry.date.startsWith(month)
    );
  }

  const counts = new Map();
  const excluded = new Set(wordSettings.excludedWords);

  // 日記から単語を集計
  targetEntries.forEach(entry => {
    extractWords(entry.text).forEach(word => {
      if (excluded.has(word)) return;

      counts.set(word, (counts.get(word) || 0) + 1);
    });
  });

  // 手動登録した単語もランキングに加える
  wordSettings.trackedWords.forEach(word => {
    if (excluded.has(word)) return;

    if (!counts.has(word)) {
      counts.set(word, countWordInEntries(word, targetEntries));
    }
  });

  const ranking = [...counts.entries()]
    .sort((a, b) =>
      b[1] - a[1] ||
      a[0].localeCompare(b[0], "ja")
    )
    .slice(0, 30);

  if (ranking.length === 0) {
    addRankingEmpty(
      list,
      "まだランキングに表示できる単語がないよ。"
    );
    return;
  }

  ranking.forEach(([word, count], index) => {
    const item = document.createElement("li");

    const number = document.createElement("span");
    number.className = "rank-number";
    number.textContent = index + 1;

    const label = document.createElement("span");
    label.className = "rank-word";
    label.textContent = word;

    const total = document.createElement("span");
    total.className = "rank-count";
    total.textContent = `${count}回`;

    item.append(number, label, total);

    item.addEventListener("click", () => {
      searchWordInDiaries(word);
    });

    list.append(item);
  });
}

function addRankingEmpty(list, message) {
  const item = document.createElement("li");

  item.className = "ranking-empty";
  item.textContent = message;

  list.append(item);
}


// -----------------------------
// 登録単語の出現回数
// -----------------------------

function countWordInEntries(word, targetEntries) {
  let total = 0;

  const target = word.toLocaleLowerCase("ja");

  if (!target) return 0;

  targetEntries.forEach(entry => {
    const text = (entry.text || "").toLocaleLowerCase("ja");
    let position = 0;

    while (true) {
      const found = text.indexOf(target, position);

      if (found === -1) break;

      total++;
      position = found + target.length;
    }
  });

  return total;
}


// -----------------------------
// 単語設定の読み込み・保存
// -----------------------------

function loadWordSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(WORD_SETTINGS_KEY) || "{}"
    );

    return {
      trackedWords: Array.isArray(saved.trackedWords)
        ? saved.trackedWords
        : [],
      excludedWords: Array.isArray(saved.excludedWords)
        ? saved.excludedWords
        : []
    };
  } catch {
    return {
      trackedWords: [],
      excludedWords: []
    };
  }
}

function saveWordSettings() {
  try {
    localStorage.setItem(
      WORD_SETTINGS_KEY,
      JSON.stringify(wordSettings)
    );
    return true;
  } catch {
    document.getElementById("word-setting-message").textContent =
      "単語設定を保存できなかったよ。";
    return false;
  }
}

function normalizeWord(word) {
  return word.trim().toLocaleLowerCase("ja");
}


// -----------------------------
// 単語の追加
// -----------------------------

function addWordSetting() {
  const input = document.getElementById("word-setting-input");
  const type = document.getElementById("word-setting-type").value;
  const message = document.getElementById("word-setting-message");

  const word = normalizeWord(input.value);

  if (!word) {
    message.textContent = "単語を入力してね。";
    return;
  }

  const targetList = type === "exclude"
    ? wordSettings.excludedWords
    : wordSettings.trackedWords;

  const otherList = type === "exclude"
    ? wordSettings.trackedWords
    : wordSettings.excludedWords;

  if (targetList.includes(word)) {
    message.textContent = "その単語はすでに登録されているよ。";
    return;
  }

  // 反対の設定に同じ単語があれば移動する
  const otherIndex = otherList.indexOf(word);

  if (otherIndex >= 0) {
    otherList.splice(otherIndex, 1);
  }

  targetList.push(word);

  if (!saveWordSettings()) return;

  input.value = "";

  message.textContent = type === "exclude"
    ? `「${word}」をランキングから除外したよ。`
    : `「${word}」をランキングに追加したよ。`;

  renderWordSettings();
  renderWordRanking();
}


// -----------------------------
// 単語設定の表示
// -----------------------------

function renderWordSettings() {
  renderWordSettingList(
    "tracked-word-list",
    wordSettings.trackedWords,
    "track"
  );

  renderWordSettingList(
    "excluded-word-list",
    wordSettings.excludedWords,
    "exclude"
  );
}

function renderWordSettingList(elementId, words, type) {
  const list = document.getElementById(elementId);

  list.replaceChildren();

  if (words.length === 0) {
    const item = document.createElement("li");

    item.className = "setting-empty";
    item.textContent = "まだ登録されていないよ。";

    list.append(item);
    return;
  }

  words.forEach(word => {
    const item = document.createElement("li");

    const label = document.createElement("span");
    label.className = "setting-word";
    label.textContent = word;

    const actions = document.createElement("div");

    const editButton = document.createElement("button");
    editButton.className = "small-button";
    editButton.type = "button";
    editButton.textContent = "編集";

    editButton.addEventListener("click", () => {
      editWordSetting(word, type);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "small-button";
    deleteButton.type = "button";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", () => {
      deleteWordSetting(word, type);
    });

    actions.append(editButton, deleteButton);
    item.append(label, actions);

    list.append(item);
  });
}


// -----------------------------
// 単語設定の編集
// -----------------------------

function editWordSetting(oldWord, type) {
  const newValue = prompt("単語を編集する", oldWord);

  if (newValue === null) return;

  const newWord = normalizeWord(newValue);

  if (!newWord) {
    alert("空の単語は登録できないよ。");
    return;
  }

  const list = type === "exclude"
    ? wordSettings.excludedWords
    : wordSettings.trackedWords;

  if (list.includes(newWord) && newWord !== oldWord) {
    alert("その単語はすでに登録されているよ。");
    return;
  }

  const index = list.indexOf(oldWord);

  if (index >= 0) {
    list[index] = newWord;
  }

  if (!saveWordSettings()) return;

  renderWordSettings();
  renderWordRanking();
}


// -----------------------------
// 単語設定の削除
// -----------------------------

function deleteWordSetting(word, type) {
  const list = type === "exclude"
    ? wordSettings.excludedWords
    : wordSettings.trackedWords;

  const index = list.indexOf(word);

  if (index < 0) return;

  if (!confirm(`「${word}」の設定を削除する？`)) {
    return;
  }

  list.splice(index, 1);

  if (!saveWordSettings()) return;

  renderWordSettings();
  renderWordRanking();
}


// -----------------------------
// 単語を含む日記を検索
// -----------------------------

function searchWordInDiaries(word) {
  const results = entries
    .filter(entry =>
      (entry.text || "")
        .toLocaleLowerCase("ja")
        .includes(word.toLocaleLowerCase("ja"))
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const container = document.getElementById("word-search-results");
  const title = document.getElementById("word-search-title");
  const list = document.getElementById("word-search-list");

  title.textContent = `「${word}」を含む日記`;
  list.replaceChildren();

  if (results.length === 0) {
    const empty = document.createElement("p");

    empty.className = "word-search-empty";
    empty.textContent = "この単語が含まれる日記はまだないよ。";

    list.append(empty);
  } else {
    results.forEach(entry => {
      const article = document.createElement("div");
      article.className = "word-search-entry";

      const date = document.createElement("p");
      date.className = "search-entry-date";
      date.textContent = formatDate(entry.date);

      const text = document.createElement("p");
      text.textContent = entry.text;

      const editButton = document.createElement("button");
      editButton.className = "small-button";
      editButton.type = "button";
      editButton.textContent = "日記を編集";

      editButton.addEventListener("click", () => {
        selectedDate = entry.date;
        entryDateInput.value = entry.date;
        loadSelectedDateIntoEditor();

        document.querySelector(".today-panel").scrollIntoView({
          behavior: "smooth"
        });
      });

      article.append(date, text, editButton);
      list.append(article);
    });
  }

  container.hidden = false;

  container.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}


// -----------------------------
// 日記履歴の表示
// -----------------------------

function renderHistory() {
  const sorted = [...entries].sort(
    (a, b) => b.date.localeCompare(a.date)
  );

  document.getElementById("history-count").textContent =
    `${entries.length}件`;

  diaryList.replaceChildren();

  if (sorted.length === 0) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.textContent =
      "まだ日記がありません。今日の出来事を残してみよう！";

    diaryList.append(empty);
    return;
  }

  sorted.forEach(entry => {
    const mood = moodInfo[entry.mood];

    const article = document.createElement("article");
    article.className = "diary-entry";

    const face = document.createElement("img");
    face.className = "entry-face";
    face.src = mood.image;
    face.alt = `${mood.label}の写真`;

    const content = document.createElement("div");

    const date = document.createElement("p");
    date.className = "entry-date";
    date.textContent = formatDate(entry.date);

    const moodLabel = document.createElement("p");
    moodLabel.className = "entry-mood";
    moodLabel.textContent = mood.label;

    const text = document.createElement("p");
    text.className = "entry-text";
    text.textContent = entry.text || "（コメントなし）";

    content.append(date, moodLabel, text);

    const actions = document.createElement("div");
    actions.className = "entry-actions";

    const editButton = document.createElement("button");
    editButton.className = "small-button";
    editButton.type = "button";
    editButton.textContent = "編集";

    editButton.addEventListener("click", () => {
      editEntry(entry.date);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "small-button";
    deleteButton.type = "button";
    deleteButton.textContent = "削除";

    deleteButton.addEventListener("click", () => {
      deleteEntry(entry.date);
    });

    actions.append(editButton, deleteButton);
    article.append(face, content, actions);

    diaryList.append(article);
  });
}


// -----------------------------
// 日記履歴から編集
// -----------------------------

function editEntry(date) {
  const entry = entries.find(item => item.date === date);

  if (!entry) return;

  selectedDate = entry.date;
  entryDateInput.value = entry.date;

  loadSelectedDateIntoEditor();

  document.querySelector(".today-panel").scrollIntoView({
    behavior: "smooth"
  });
}


// -----------------------------
// 日記の削除
// -----------------------------

function deleteEntry(date) {
  if (!confirm(`${formatDate(date)} の日記を削除する？`)) {
    return;
  }

  entries = entries.filter(entry => entry.date !== date);

  if (!persistEntries()) return;

  if (date === selectedDate) {
    loadSelectedDateIntoEditor();
  }

  saveMessage.textContent = "日記を削除したよ。";

  render();
}


// -----------------------------
// バックアップの書き出し
// -----------------------------

function exportBackup() {
  const backup = {
    app: "penguin-diary",
    version: 2,
    exportedAt: new Date().toISOString(),
    entries,
    wordSettings
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `penguin-diary-backup-${today}.json`;

  document.body.append(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);

  backupMessage.textContent =
    "日記と単語設定のバックアップを書き出したよ！";
}


// -----------------------------
// バックアップの読み込み
// -----------------------------

async function importBackup(event) {
  const file = event.target.files && event.target.files[0];

  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());

    const importedEntries = Array.isArray(parsed)
      ? parsed
      : parsed.entries;

    if (
      !Array.isArray(importedEntries) ||
      !importedEntries.every(isValidEntry)
    ) {
      throw new Error("バックアップの形式が違います。");
    }

    const importedSettings = parsed.wordSettings || {
      trackedWords: [],
      excludedWords: []
    };

    if (
      !Array.isArray(importedSettings.trackedWords) ||
      !Array.isArray(importedSettings.excludedWords)
    ) {
      throw new Error("単語設定の形式が違います。");
    }

    if (!confirm(
      "バックアップの内容を現在の日記に追加・統合します。同じ日付の日記はバックアップ側で上書きされます。単語設定もバックアップの内容に置き換えます。続ける？"
    )) {
      return;
    }

    const merged = new Map(
      entries.map(entry => [entry.date, entry])
    );

    importedEntries.forEach(entry => {
      merged.set(entry.date, {
        date: entry.date,
        mood: entry.mood,
        text: entry.text.slice(0, 1000)
      });
    });

    entries = [...merged.values()].sort(
      (a, b) => a.date.localeCompare(b.date)
    );

    wordSettings = {
      trackedWords: importedSettings.trackedWords.map(normalizeWord),
      excludedWords: importedSettings.excludedWords.map(normalizeWord)
    };

    if (!persistEntries()) return;

    if (!saveWordSettings()) return;

    render();

    backupMessage.textContent =
      `${importedEntries.length}件の日記と単語設定を読み込んだよ！`;
  } catch {
    backupMessage.textContent =
      "読み込めなかったよ。正しいバックアップJSONか確認してね。";
  } finally {
    event.target.value = "";
  }
}
