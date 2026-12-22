
const fs = require("fs");

const file = "public/index.html";
let html = fs.readFileSync(file, "utf8");

const fixes = {
  dashboard: "\u{1F3E0} Dashboard",
  all: "\u{1F4C1} All Files",
  recent: "\u{1F552} Recent",
  important: "\u{2B50} Important",
  private: "\u{1F512} Private",
  work: "\u{1F4BC} Work",
  study: "\u{1F4DA} Study",
  life: "\u{1F33F} Life",
  create: "\u{1F3A8} Create",
  image: "\u{1F5BC}\uFE0F Images",
  document: "\u{1F4C4} Documents",
  audio: "\u{1F3B5} Audio",
  video: "\u{1F3AC} Videos",
  other: "\u{1F4E6} Others"
};

for (const [view, label] of Object.entries(fixes)) {
  const regex = new RegExp(
    `(data-view="${view}">)[^<]*`
  );
  html = html.replace(regex, `$1${label}`);
}

html = html.replace(
  /(<button id="addFolderBtn"[^>]*>)[^<]*/,
  "$1＋"
);

html = html.replace(
  /(data-view="trash">)[^<]*/,
  "$1\u{1F5D1}\uFE0F Recently Deleted"
);

html = html.replace(
  /(<button id="themeBtn">)[^<]*/,
  "$1\u{1F319} Dark Mode"
);

html = html.replace(
  /<span>[^<]*Total Files<\/span>/,
  "<span>\u{1F4C1} Total Files</span>"
);

html = html.replace(
  /<span>[^<]*Storage Used<\/span>/,
  "<span>\u{1F4BE} Storage Used</span>"
);

html = html.replace(
  /<span>[^<]*Important<\/span>/,
  "<span>\u{2B50} Important</span>"
);

html = html.replace(
  /<span>[^<]*Deleted<\/span>/,
  "<span>\u{1F5D1}\uFE0F Deleted</span>"
);

html = html.replace(
  /<div class="upload-icon">[^<]*<\/div>/,
  '<div class="upload-icon">\u{2601}\uFE0F</div>'
);

html = html.replace(
  /FileHub .*? 2026 \| File Management System/,
  "FileHub \u00A9 2026 | File Management System"
);

html = html.replace(
  /(<button id="closePreviewBtn">)[^<]*/,
  "$1\u2715"
);

fs.writeFileSync(file, html, "utf8");

console.log("Emoji fixed successfully!");
