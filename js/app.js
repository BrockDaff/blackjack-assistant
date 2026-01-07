function toggleMenu() {
  document.getElementById("menu").classList.toggle("hidden");
}

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  toggleMenu();
}
