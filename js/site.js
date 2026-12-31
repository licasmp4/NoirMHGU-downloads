(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const guarda = (f) => { try { return f(); } catch (e) { return null; } };

  /* ---------- abertura ---------- */
  const root = document.documentElement;
  if (root.classList.contains("com-intro")) {
    const intro = $("#intro");
    const curta = root.classList.contains("ab-curta");
    let saiu = false;
    const sair = () => {
      if (saiu) return; saiu = true;
      // a palavra voa até a do topo e o preto abre num círculo a partir dela
      const alvo = $(".topo__marca .palavra").getBoundingClientRect();
      intro.style.setProperty("--esc", (alvo.height / $(".intro__palavra").getBoundingClientRect().height).toFixed(3));
      const cx = alvo.left + alvo.width / 2, cy = alvo.top + alvo.height / 2;
      intro.style.setProperty("--vx", (cx - innerWidth / 2) + "px");
      intro.style.setProperty("--vy", (cy - innerHeight / 2) + "px");
      intro.style.setProperty("--cx", cx + "px");
      intro.style.setProperty("--cy", cy + "px");
      intro.classList.add("sai");
      root.classList.remove("com-intro-trava");
      document.body.style.overflow = "";
      setTimeout(() => { intro.classList.add("fora"); root.classList.remove("com-intro"); }, 900);
      guarda(() => { sessionStorage.setItem("nmh_intro", "1"); localStorage.setItem("nmh_intro_vista", "1"); });
    };
    // inteira ~2,5 s (1,9 s até pousar); curta ~1 s; qualquer clique, tecla, rolada ou toque pousa na hora
    setTimeout(sair, curta ? 120 : 1450);
    intro.addEventListener("click", sair);
    for (const ev of ["keydown", "wheel", "touchstart"]) addEventListener(ev, sair, { once: true, passive: true });
  }

  /* ---------- download: só Windows; no celular, manda o link pro computador ---------- */
  const win = /Windows/i.test(navigator.userAgent);
  const nota = $("#nota");
  if (!win) {
    nota.textContent = "O Noir MH roda no Windows. Mande o link pra abrir no computador:";
    $$(".baixar .botao").forEach((b) => { b.hidden = true; });
    const link = location.origin + location.pathname;
    const cel = document.createElement("div");
    cel.className = "baixar__celular";
    cel.innerHTML = '<button type="button" class="botao botao--claro">Copiar link</button>';
    $(".baixar").append(cel);
    const copiar = $("button", cel);
    copiar.addEventListener("click", () => guarda(() => navigator.clipboard.writeText(link).then(() => { copiar.textContent = "Link copiado"; setTimeout(() => { copiar.textContent = "Copiar link"; }, 2000); })));
  }
  /* ---------- versão: o link sempre baixa o mais novo; aqui mostra qual é e de quando ---------- */
  fetch("https://api.github.com/repos/licasmp4/NoirMHGU-downloads/releases/latest")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d || !win) return;
      const a = (d.assets || []).find((x) => x.name === "NoirMHGU-Setup.exe");
      const dia = new Date((a || d).updated_at || d.published_at).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
      nota.textContent = `Versão ${String(d.tag_name).replace(/^v/, "")}, de ${dia}${a ? " · " + Math.round(a.size / 1e6) + " MB" : ""} · Windows 10 ou 11 · de graça`;
    })
    .catch(() => {});

  /* ---------- topo some ao descer, volta ao subir ---------- */
  const topo = $(".topo");
  let ultimo = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (Math.abs(y - ultimo) < 10) return;
    topo.classList.toggle("escondido", y > ultimo && y > 300);
    ultimo = y;
  }, { passive: true });

  /* ---------- entradas ---------- */
  const surgir = $$(".sessao__cabeca, .numeros__lista > div, .jogos__cabeca, .jogo, .pergunta, .rodape__colunas");
  surgir.forEach((el) => {
    el.classList.add("surge");
    const irmaos = [...el.parentElement.children].filter((x) => x.classList.contains("surge"));
    el.style.setProperty("--atraso", Math.min(irmaos.indexOf(el), 3) * .07 + "s");
  });
  const entra = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); entra.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  surgir.forEach((el) => entra.observe(el));

  /* ---------- vídeos soltos (topo, passos no celular, final) tocam só quando aparecem ---------- */
  const soltos = $$("video").filter((v) => !v.closest(".sessao__janela"));
  if (calmo) soltos.forEach((v) => { v.removeAttribute("autoplay"); v.pause(); });
  const vendo = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && !calmo && !v.closest("[data-pausado]")) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .3 });
  soltos.forEach((v) => vendo.observe(v));

  /* ---------- a sessão: o capítulo no meio da tela escolhe a tela da janela ---------- */
  const caps = $$(".cap"), telas = [...$(".sessao__janela").children], marcas = $$(".sessao__marcas i"), palco = $(".sessao__palco");
  const mostrar = (i) => {
    caps.forEach((c, j) => c.classList.toggle("ativa", j === i));
    telas.forEach((t, j) => {
      t.classList.toggle("ativa", j === i);
      if (t.tagName === "VIDEO") { if (j === i && !calmo && !palco.hasAttribute("data-pausado")) { t.preload = "auto"; t.currentTime = 0; t.play().catch(() => {}); } else t.pause(); }
      else if (Math.abs(j - i) <= 1) t.loading = "eager";
    });
    marcas.forEach((m, j) => m.classList.toggle("ativa", j === i));
  };
  const meio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mostrar(+e.target.dataset.tela); }), { rootMargin: "-45% 0px -45% 0px" });
  caps.forEach((c) => meio.observe(c));
  mostrar(0);
  // clicar num passo leva ele pro meio da tela
  caps.forEach((c) => c.addEventListener("click", (e) => {
    if (c.classList.contains("ativa") || matchMedia("(max-width: 900px)").matches) return;
    c.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "center" });
  }));

})();

