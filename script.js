const API = "https://jsonplaceholder.typicode.com/comments";

let comments = [];      
let editingId = null;   
let nextLocalId = 1000; 

const form = document.getElementById("comment-form");
const nameEl = document.getElementById("name");
const emailEl = document.getElementById("email");
const bodyEl = document.getElementById("body");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const listEl = document.getElementById("comments-list");
const statusEl = document.getElementById("status");

// عرض رسالة للمستخدم (عادية أو خطأ)
function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "error" : "";
}

/* ========== 2) READ: جلب التعليقات ========== */
async function fetchComments() {
  setStatus("Loading comments...");
  try {
    const res = await fetch(API + "?_limit=20"); // GET
    if (!res.ok) throw new Error("HTTP " + res.status);
    comments = await res.json();
    setStatus("");
    render();
  } catch (err) {
    setStatus("Could not load comments: " + err.message, true);
  }
}

/* ========== 3) رسم القائمة على الشاشة ========== */
function render() {
  listEl.innerHTML = ""; // نمسح القديم قبل الرسم

  comments.forEach((c) => {
    const li = document.createElement("li");

    const title = document.createElement("h3");
    title.textContent = c.name;

    const email = document.createElement("div");
    email.className = "email";
    email.textContent = c.email;

    const text = document.createElement("p");
    text.textContent = c.body;

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.onclick = () => startEdit(c.id);

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.className = "del";
    delBtn.onclick = () => deleteComment(c.id);

    const row = document.createElement("div");
    row.className = "row";
    row.append(editBtn, delBtn);

    li.append(title, email, text, row);
    listEl.appendChild(li);
  });
}

/* ========== 4) CREATE: إضافة تعليق ========== */
async function addComment(data) {
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("HTTP " + res.status);

    const created = await res.json();
    created.id = nextLocalId++;   // نستبدل الـ id الوهمي
    comments.unshift(created);    // في أول القائمة
    render();                     // يظهر فوراً
  } catch (err) {
    setStatus("Could not add comment: " + err.message, true);
  }
}

/* ========== 5) UPDATE: تعديل تعليق ========== */
function startEdit(id) {
  const c = comments.find((x) => x.id === id);
  editingId = id;
  nameEl.value = c.name;   // تعبئة الفورم مسبقاً
  emailEl.value = c.email;
  bodyEl.value = c.body;
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
}

function stopEdit() {
  editingId = null;
  form.reset();
  submitBtn.textContent = "Add comment";
  cancelBtn.hidden = true;
}

// Optimistic update: نحدّث الشاشة أولاً ثم نرسل الطلب
async function updateComment(id, data) {
  const index = comments.findIndex((x) => x.id === id);
  const backup = comments[index];

  comments[index] = { ...backup, ...data };
  render();

  try {
    if (id <= 500) { // التعليقات المحلية غير موجودة على السيرفر
      const res = await fetch(`${API}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({ ...backup, ...data }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
    }
  } catch (err) {
    comments[index] = backup; // Rollback
    render();
    setStatus("Update failed, changes reverted: " + err.message, true);
  }
}

/* ========== 6) DELETE: حذف تعليق ========== */
async function deleteComment(id) {
  const index = comments.findIndex((x) => x.id === id);
  const backup = comments[index];

  comments.splice(index, 1); // نحذف من الشاشة فوراً
  render();

  try {
    if (id <= 500) {
      const res = await fetch(`${API}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("HTTP " + res.status);
    }
  } catch (err) {
    comments.splice(index, 0, backup); // نعيده لمكانه
    render();
    setStatus("Delete failed, comment restored: " + err.message, true);
  }
}

/* ========== 7) ربط الفورم والأزرار ========== */
form.addEventListener("submit", (e) => {
  e.preventDefault(); // يمنع إعادة تحميل الصفحة

  const data = {
    name: nameEl.value.trim(),
    email: emailEl.value.trim(),
    body: bodyEl.value.trim(),
  };

  if (editingId === null) addComment(data);
  else updateComment(editingId, data);

  stopEdit();
});

cancelBtn.addEventListener("click", stopEdit);

/* ========== 8) تشغيل التطبيق ========== */
fetchComments();
