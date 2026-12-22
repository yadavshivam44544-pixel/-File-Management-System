
const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const dropArea = document.getElementById("dropArea");
const fileGrid = document.getElementById("fileGrid");
const searchInput = document.getElementById("searchInput");
const statusMessage = document.getElementById("statusMessage");
const themeBtn = document.getElementById("themeBtn");
const categorySelect = document.getElementById("categorySelect");
const uploadFolderSelect = document.getElementById("uploadFolderSelect");
const folderList = document.getElementById("folderList");
const addFolderBtn = document.getElementById("addFolderBtn");
const previewDialog = document.getElementById("previewDialog");
const previewContent = document.getElementById("previewContent");

let db;
let allFiles = [];
let allFolders = [];
let currentView = "dashboard";
let currentFilter = "all";
let previewURL = null;

const categoryNames = {
    private: "Private",
    work: "Work",
    study: "Study",
    life: "Life",
    create: "Create"
};

const viewNames = {
    dashboard: "Dashboard",
    all: "All Files",
    recent: "Recent",
    important: "Important",
    private: "Private",
    work: "Work",
    study: "Study",
    life: "Life",
    create: "Create",
    image: "Images",
    document: "Documents",
    audio: "Audio",
    video: "Videos",
    other: "Other Files",
    trash: "Recently Deleted"
};

// Open database. Version 2 preserves existing files from version 1.
const request = indexedDB.open("FileHubDatabase", 2);

request.onupgradeneeded = function(event) {
    db = event.target.result;

    if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", {
            keyPath: "id",
            autoIncrement: true
        });
    }

    if (!db.objectStoreNames.contains("folders")) {
        db.createObjectStore("folders", {
            keyPath: "id",
            autoIncrement: true
        });
    }
};

request.onsuccess = async function(event) {
    db = event.target.result;
    await loadFolders();
    await loadFiles();
};

request.onerror = function() {
    showStatus("Could not open browser storage.", "red");
};

// Database helpers
function getAllRecords(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readonly");
        const request = transaction.objectStore(storeName).getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function addRecord(storeName, record) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        const request = transaction.objectStore(storeName).add(record);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function updateRecord(storeName, record) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        transaction.objectStore(storeName).put(record);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

function deleteRecord(storeName, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        transaction.objectStore(storeName).delete(id);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

// Load data
async function loadFiles() {
    allFiles = await getAllRecords("files");
    updateDashboard();
    displayFiles();
}

async function loadFolders() {
    allFolders = await getAllRecords("folders");
    displayFolders();
}

// File categories
function getCategory(file) {
    const type = (file.type || "").toLowerCase();
    const name = file.name.toLowerCase();

    if (
        type.startsWith("image/") ||
        /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(name)
    ) return "image";

    if (
        type.startsWith("audio/") ||
        /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name)
    ) return "audio";

    if (
        type.startsWith("video/") ||
        /\.(mp4|webm|mov|avi|mkv)$/i.test(name)
    ) return "video";

    if (
        type === "application/pdf" ||
        type.startsWith("text/") ||
        /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv)$/i.test(name)
    ) return "document";

    if (
        type.includes("zip") ||
        /\.(zip|rar|7z|tar)$/i.test(name)
    ) return "other";

    return "other";
}

function getFileIcon(file) {
    const category = getCategory(file);

    const icons = {
        image: "🖼️",
        document: "📄",
        audio: "🎵",
        video: "🎬",
        other: "📦"
    };

    return icons[category];
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(2) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

// Dashboard
function updateDashboard() {
    const activeFiles = allFiles.filter(file => !file.deletedAt);
    const deletedFiles = allFiles.filter(file => file.deletedAt);

    document.getElementById("totalFiles").textContent =
        activeFiles.length;

    document.getElementById("storageUsed").textContent =
        formatSize(activeFiles.reduce((sum, file) => sum + file.size, 0));

    document.getElementById("importantCount").textContent =
        activeFiles.filter(file => file.important).length;

    document.getElementById("deletedCount").textContent =
        deletedFiles.length;
}

// Upload files
browseBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
    handleFiles(fileInput.files);
});

dropArea.addEventListener("dragover", event => {
    event.preventDefault();
    dropArea.classList.add("drag-over");
});

dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("drag-over");
});

dropArea.addEventListener("drop", event => {
    event.preventDefault();
    dropArea.classList.remove("drag-over");
    handleFiles(event.dataTransfer.files);
});

async function handleFiles(selectedFiles) {
    if (!db || !selectedFiles.length) return;

    try {
        for (const file of Array.from(selectedFiles)) {
            await addRecord("files", {
                name: file.name,
                type: file.type,
                size: file.size,
                data: file,
                category: categorySelect.value,
                folderId: uploadFolderSelect.value
                    ? Number(uploadFolderSelect.value)
                    : null,
                important: false,
                createdAt: new Date().toISOString(),
                lastAccessed: new Date().toISOString(),
                deletedAt: null
            });
        }

        fileInput.value = "";
        await loadFiles();
        showStatus("Files uploaded successfully!", "green");
    } catch (error) {
        console.error(error);
        showStatus("Some files could not be saved.", "red");
    }
}

// Display files
function displayFiles() {
    if (!db) return;

    fileGrid.innerHTML = "";

    const searchText = searchInput.value.toLowerCase();

    let files = allFiles.filter(file => {
        if (currentView === "trash") return Boolean(file.deletedAt);
        return !file.deletedAt;
    });

    if (currentView === "important") {
        files = files.filter(file => file.important);
    } else if (currentView === "recent") {
        files = files
            .sort((a, b) =>
                new Date(b.lastAccessed || b.createdAt) -
                new Date(a.lastAccessed || a.createdAt)
            )
            .slice(0, 20);
    } else if (categoryNames[currentView]) {
        files = files.filter(file => file.category === currentView);
    } else if (
        ["image", "document", "audio", "video", "other"].includes(currentView)
    ) {
        files = files.filter(file => getCategory(file) === currentView);
    }

    if (currentView === "folder") {
        files = files.filter(file => file.folderId === selectedFolderId);
    }

    if (currentView !== "trash" && currentFilter !== "all") {
        files = files.filter(file => getCategory(file) === currentFilter);
    }

    files = files.filter(file =>
        file.name.toLowerCase().includes(searchText)
    );

    if (files.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = currentView === "trash"
            ? "Recently deleted files will appear here."
            : "No matching files found.";
        fileGrid.appendChild(empty);
        return;
    }

    files.forEach(file => {
        const card = document.createElement("div");
        card.className = "file-card";

        const icon = document.createElement("div");
        icon.className = "file-icon";
        icon.textContent = getFileIcon(file);

        const name = document.createElement("p");
        name.className = "file-name";
        name.textContent = file.name;

        const size = document.createElement("p");
        size.className = "file-size";
        size.textContent = formatSize(file.size);

        const category = document.createElement("p");
        category.className = "file-category";
        category.textContent =
            categoryNames[file.category] || "Uncategorized";

        const actions = document.createElement("div");
        actions.className = "file-actions";

        if (file.deletedAt) {
            const restoreBtn = makeButton(
                "Restore", "restore-btn",
                () => restoreFile(file)
            );

            const permanentBtn = makeButton(
                "Delete Forever", "delete-btn",
                () => permanentlyDelete(file)
            );

            actions.append(restoreBtn, permanentBtn);
        } else {
            const previewBtn = makeButton(
                "Preview", "preview-btn",
                () => previewFile(file)
            );

            const downloadBtn = makeButton(
                "Download", "download-btn",
                () => downloadFile(file)
            );

            const importantBtn = makeButton(
                file.important ? "★ Important" : "☆ Important",
                "important-btn",
                () => toggleImportant(file)
            );

            const deleteBtn = makeButton(
                "Delete", "delete-btn",
                () => moveToTrash(file)
            );

            actions.append(
                previewBtn,
                downloadBtn,
                importantBtn,
                deleteBtn
            );
        }

        card.append(icon, name, size, category, actions);
        fileGrid.appendChild(card);
    });
}

function makeButton(label, className, callback) {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = className;
    button.addEventListener("click", callback);
    return button;
}

// Preview
async function previewFile(file) {
    const category = getCategory(file);

    if (!["image", "document", "audio", "video"].includes(category)) {
        showStatus("Preview is not available for this file type.", "red");
        return;
    }

    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = URL.createObjectURL(file.data);

    const previewTitle = document.getElementById("previewTitle");
    previewTitle.textContent = file.name;
    previewContent.innerHTML = "";

    let element;

    if (category === "image") {
        element = document.createElement("img");
        element.src = previewURL;
        element.alt = file.name;
    } else if (category === "audio") {
        element = document.createElement("audio");
        element.controls = true;
        element.src = previewURL;
    } else if (category === "video") {
        element = document.createElement("video");
        element.controls = true;
        element.src = previewURL;
    } else {
        element = document.createElement("iframe");
        element.src = previewURL;
        element.style.width = "100%";
        element.style.height = "60vh";
        element.title = file.name;
    }

    previewContent.appendChild(element);
    previewDialog.showModal();

    file.lastAccessed = new Date().toISOString();
    await updateRecord("files", file);
}

document.getElementById("closePreviewBtn").addEventListener("click", () => {
    previewDialog.close();
});

previewDialog.addEventListener("close", () => {
    previewContent.innerHTML = "";

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }
});

// Download
async function downloadFile(file) {
    const url = URL.createObjectURL(file.data);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1500);

    file.lastAccessed = new Date().toISOString();
    await updateRecord("files", file);
}

// Important
async function toggleImportant(file) {
    file.important = !file.important;
    await updateRecord("files", file);
    await loadFiles();
    showStatus("Important status updated.", "green");
}

// Recently Deleted
async function moveToTrash(file) {
    if (!confirm("Move this file to Recently Deleted?")) return;

    file.deletedAt = new Date().toISOString();
    await updateRecord("files", file);
    await loadFiles();
    showStatus("File moved to Recently Deleted.", "green");
}

async function restoreFile(file) {
    file.deletedAt = null;
    await updateRecord("files", file);
    await loadFiles();
    showStatus("File restored successfully.", "green");
}

async function permanentlyDelete(file) {
    if (!confirm("Permanently delete this file? This cannot be undone.")) {
        return;
    }

    await deleteRecord("files", file.id);
    await loadFiles();
    showStatus("File permanently deleted.", "green");
}

// Folders
let selectedFolderId = null;

addFolderBtn.addEventListener("click", async () => {
    const name = prompt("Enter new folder name:");

    if (!name || !name.trim()) return;

    await addRecord("folders", {
        name: name.trim(),
        createdAt: new Date().toISOString()
    });

    await loadFolders();
    showStatus("Folder created successfully.", "green");
});

function displayFolders() {
    folderList.innerHTML = "";
    uploadFolderSelect.innerHTML = '<option value="">No Folder</option>';

    allFolders.forEach(folder => {
        const link = document.createElement("a");
        link.href = "#";
        link.className = "nav-link";
        link.textContent = "📂 " + folder.name;

        link.addEventListener("click", event => {
            event.preventDefault();
            selectedFolderId = folder.id;
            currentView = "folder";
            updatePageHeading(folder.name);
            setActiveLink(link);
            displayFiles();
        });

        folderList.appendChild(link);

        const option = document.createElement("option");
        option.value = folder.id;
        option.textContent = folder.name;
        uploadFolderSelect.appendChild(option);
    });
}

// Navigation
document.querySelectorAll("[data-view]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        currentView = link.dataset.view;
        currentFilter = "all";
        selectedFolderId = null;

        document.querySelectorAll(".filter-btn").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.filter === "all"
            );
        });

        setActiveLink(link);
        updatePageHeading(viewNames[currentView] || "My Files");
        displayFiles();

        if (currentView === "dashboard") {
            document.getElementById("uploadSection").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});

function setActiveLink(activeLink) {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });
    activeLink.classList.add("active");
}

function updatePageHeading(title) {
    document.getElementById("pageTitle").textContent = title;
    document.getElementById("filesHeading").textContent = title;
}

// Filters
document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        displayFiles();
    });
});

// Search
searchInput.addEventListener("input", displayFiles);

// Theme
function setTheme(dark) {
    document.body.classList.toggle("dark", dark);

    themeBtn.textContent = dark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem("fileHubTheme", dark ? "dark" : "light");
}

themeBtn.addEventListener("click", () => {
    setTheme(!document.body.classList.contains("dark"));
});

setTheme(localStorage.getItem("fileHubTheme") === "dark");

// Status message
function showStatus(message, color) {
    statusMessage.textContent = message;
    statusMessage.style.color = color;
}
