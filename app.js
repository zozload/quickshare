import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  push,
  set,
  remove,
  onValue
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const databaseUrl = firebaseConfig.databaseURL || "";
const databaseConfigured = databaseUrl.startsWith("https://") && !databaseUrl.includes("PASTE_YOUR");
const db = databaseConfigured ? getDatabase(app) : null;

const el = (id) => document.getElementById(id);
const authSection = el("authSection");
const workspaceSection = el("workspaceSection");
const authForm = el("authForm");
const authMessage = el("authMessage");
const itemMessage = el("itemMessage");
const itemsList = el("itemsList");
const toast = el("toast");

let authMode = "login";
let currentUser = null;
let itemsUnsubscribe = null;
let savedItems = {};
let toastTimer = null;

function showMessage(target, message, type = "") {
  target.textContent = message;
  target.className = `message ${type}`.trim();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use": "That email already has an account. Sign in instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account was found for that email.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase Authentication yet.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication. Add zozload.github.io to Authorized domains.",
    "PERMISSION_DENIED": "Firebase denied access. Check that you published the database security rules in the README."
  };
  return messages[code] || error?.message || "Something went wrong. Please try again.";
}

function setAuthMode(mode) {
  authMode = mode;
  const isLogin = mode === "login";
  el("loginTab").classList.toggle("active", isLogin);
  el("registerTab").classList.toggle("active", !isLogin);
  el("loginTab").setAttribute("aria-selected", String(isLogin));
  el("registerTab").setAttribute("aria-selected", String(!isLogin));
  el("authTitle").textContent = isLogin ? "Welcome to QuickShare" : "Create your account";
  el("authSubmitBtn").innerHTML = isLogin ? 'Sign in <span aria-hidden="true">→</span>' : 'Create account <span aria-hidden="true">→</span>';
  el("passwordInput").autocomplete = isLogin ? "current-password" : "new-password";
  el("resetPasswordBtn").classList.toggle("hidden", !isLogin);
  showMessage(authMessage, "");
}

el("loginTab").addEventListener("click", () => setAuthMode("login"));
el("registerTab").addEventListener("click", () => setAuthMode("register"));

el("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = el("emailInput").value.trim();
  const password = el("passwordInput").value;
  const submit = el("authSubmitBtn");
  submit.disabled = true;
  showMessage(authMessage, authMode === "login" ? "Signing in…" : "Creating your account…");
  try {
    if (authMode === "register") {
      await createUserWithEmailAndPassword(auth, email, password);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (error) {
    showMessage(authMessage, friendlyError(error), "error");
  } finally {
    submit.disabled = false;
  }
});

el("resetPasswordBtn").addEventListener("click", async () => {
  const email = el("emailInput").value.trim();
  if (!email) {
    showMessage(authMessage, "Enter your email address first, then choose Forgot your password.", "error");
    el("emailInput").focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage(authMessage, "Password reset email sent. Check your inbox.", "success");
  } catch (error) {
    showMessage(authMessage, friendlyError(error), "error");
  }
});

el("signOutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
    showToast("You have signed out.");
  } catch (error) {
    showToast(friendlyError(error));
  }
});

function makeIcon(pathMarkup) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = pathMarkup;
  return svg;
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("Clipboard access was blocked by this browser.");
    }
    showToast("Copied to clipboard!");
  } catch (error) {
    showToast("Could not copy. Select the text and copy it manually.");
  }
}

function formatDate(value) {
  const date = new Date(Number(value) || Date.now());
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function renderItems() {
  const query = el("searchInput").value.trim().toLowerCase();
  const entries = Object.entries(savedItems).sort((a, b) => (Number(b[1]?.createdAt) || 0) - (Number(a[1]?.createdAt) || 0));
  const filtered = entries.filter(([, item]) => `${item?.title || ""}\n${item?.text || ""}`.toLowerCase().includes(query));
  el("itemCount").textContent = String(entries.length);
  itemsList.replaceChildren();

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const icon = document.createElement("div");
    icon.className = "empty-icon";
    icon.textContent = "▤";
    const heading = document.createElement("strong");
    heading.textContent = "Your clipboard is empty";
    const detail = document.createElement("div");
    detail.textContent = "Save your first link, note or code above. It will sync to your other devices.";
    empty.append(icon, heading, detail);
    itemsList.append(empty);
    return;
  }

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No saved items match your search.";
    itemsList.append(empty);
    return;
  }

  for (const [id, item] of filtered) {
    const card = document.createElement("article");
    card.className = "item-card";
    const top = document.createElement("div");
    top.className = "item-card-top";
    const headingWrap = document.createElement("div");
    const heading = document.createElement("h4");
    heading.className = "item-title";
    heading.textContent = item?.title?.trim() || "Untitled item";
    const date = document.createElement("div");
    date.className = "item-date";
    date.textContent = `Saved ${formatDate(item?.createdAt)}`;
    headingWrap.append(heading, date);
    top.append(headingWrap);

    const content = document.createElement("p");
    content.className = "item-content";
    content.textContent = item?.text || "";

    const actions = document.createElement("div");
    actions.className = "item-actions";
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "action-button copy-action";
    copyButton.append(makeIcon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'));
    copyButton.append(document.createTextNode("Copy"));
    copyButton.addEventListener("click", () => copyText(item?.text || ""));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "action-button delete-action";
    deleteButton.append(makeIcon('<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>'));
    deleteButton.append(document.createTextNode("Delete"));
    deleteButton.addEventListener("click", async () => {
      if (!currentUser || !db) return;
      if (!window.confirm("Delete this saved item from all your devices?")) return;
      deleteButton.disabled = true;
      try {
        await remove(ref(db, `users/${currentUser.uid}/items/${id}`));
        showToast("Item deleted.");
      } catch (error) {
        showToast(friendlyError(error));
        deleteButton.disabled = false;
      }
    });

    actions.append(copyButton, deleteButton);
    card.append(top, content, actions);
    itemsList.append(card);
  }
}

el("itemText").addEventListener("input", () => {
  el("characterCount").textContent = `${el("itemText").value.length.toLocaleString()} / 20,000`;
});
el("searchInput").addEventListener("input", renderItems);

el("itemForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  if (!db) {
    showMessage(itemMessage, "The Realtime Database URL is not configured yet. Follow the README setup steps.", "error");
    return;
  }
  const text = el("itemText").value.trim();
  const title = el("itemTitle").value.trim();
  if (!text) {
    showMessage(itemMessage, "Enter some text or a link before saving.", "error");
    return;
  }
  const saveButton = el("saveItemBtn");
  saveButton.disabled = true;
  showMessage(itemMessage, "Saving to the cloud…");
  try {
    const itemsRef = ref(db, `users/${currentUser.uid}/items`);
    const newItemRef = push(itemsRef);
    await set(newItemRef, { title, text, createdAt: Date.now() });
    el("itemForm").reset();
    el("characterCount").textContent = "0 / 20,000";
    showMessage(itemMessage, "Saved successfully. It will appear on your other devices.", "success");
  } catch (error) {
    showMessage(itemMessage, friendlyError(error), "error");
  } finally {
    saveButton.disabled = false;
  }
});

function startWorkspace(user) {
  currentUser = user;
  authSection.classList.add("hidden");
  workspaceSection.classList.remove("hidden");
  el("signOutBtn").classList.remove("hidden");
  el("accountLabel").textContent = user.email || "Signed in";

  if (!databaseConfigured) {
    el("databaseSetupNotice").classList.remove("hidden");
    el("syncStatus").textContent = "Database setup needed";
    itemsList.innerHTML = '<div class="empty-state">Your account is connected. Add the Realtime Database URL to enable cloud saving.</div>';
    el("itemCount").textContent = "0";
    return;
  }

  el("databaseSetupNotice").classList.add("hidden");
  el("syncStatus").textContent = "Sync connected";
  if (itemsUnsubscribe) itemsUnsubscribe();
  const itemsRef = ref(db, `users/${user.uid}/items`);
  itemsUnsubscribe = onValue(itemsRef, (snapshot) => {
    savedItems = snapshot.val() || {};
    renderItems();
    el("syncStatus").textContent = "Live sync on";
  }, (error) => {
    el("syncStatus").textContent = "Sync error";
    showToast(friendlyError(error));
  });
}

function stopWorkspace() {
  currentUser = null;
  savedItems = {};
  if (itemsUnsubscribe) {
    itemsUnsubscribe();
    itemsUnsubscribe = null;
  }
  workspaceSection.classList.add("hidden");
  authSection.classList.remove("hidden");
  el("signOutBtn").classList.add("hidden");
  el("passwordInput").value = "";
  showMessage(authMessage, "");
}

onAuthStateChanged(auth, (user) => {
  if (user) startWorkspace(user);
  else stopWorkspace();
});
