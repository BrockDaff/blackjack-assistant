function toggleMenu() {
  const menu = document.getElementById("menu");
  const overlay = document.getElementById("overlay");
  const isOpen = menu.classList.contains("open");
  if (isOpen) {
    menu.classList.remove("open");
    overlay.classList.add("hidden");
  } else {
    menu.classList.add("open");
    overlay.classList.remove("hidden");
  }
}

function showPage(id, btn) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  const nextPage = document.getElementById(id);
  if (nextPage) nextPage.classList.add("active");
  document.querySelectorAll(".menu-link").forEach(link => link.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const menu = document.getElementById("menu");
  if (menu.classList.contains("open")) toggleMenu();
  if (id === "strategyPage" && typeof renderStrategy === "function") renderStrategy();
  if (id === "quizPage" && typeof initQuizPage === "function") initQuizPage();
  if (id === "simPage" && typeof initSimulator === "function") initSimulator();
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof renderStrategy === "function") renderStrategy();
  if (typeof initQuizPage === "function") initQuizPage();
  if (typeof newShoe === "function") newShoe();
  if (typeof initSimulator === "function") initSimulator();
});
