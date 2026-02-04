document.addEventListener("DOMContentLoaded", () => {
  const page = document.querySelector(".page");

  // Animación de entrada
  page.classList.add("show");

  // Capturar clics en enlaces
  document.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", e => {
      const href = link.getAttribute("href");

      // Evitar enlaces vacíos o anclas
      if (!href || href.startsWith("#")) return;

      e.preventDefault();

      // Animación de salida
      page.classList.remove("show");
      page.classList.add("hide");

      setTimeout(() => {
        window.location.href = href;
      }, 400); // debe coincidir con el CSS
    });
  });
});
