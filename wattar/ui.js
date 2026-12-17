const root = document.documentElement;
function restore() {
  try {
    root.dataset.theme = localStorage.wattarTheme || "light";
  } catch {
    root.dataset.theme = "light";
  }
}
restore();
window.addEventListener("pageshow", restore);
document.addEventListener("DOMContentLoaded", () => {
  const $ = (x) => document.querySelector(x),
    all = (x) => [...document.querySelectorAll(x)];
  all("[data-theme-toggle]").forEach(
    (el) =>
      (el.onclick = () => {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.wattarTheme = root.dataset.theme;
        } catch {}
      }),
  );
  $(".menu")?.addEventListener("click", () =>
    document.body.classList.toggle("open"),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.body.classList.remove("open");
      if ($(".overlay")) location.href = "agenda.html";
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "k" && $(".search")) {
      e.preventDefault();
      location.href = "explore.html";
    }
  });
  const input = $(".finder input");
  function filter(value) {
    let q = value.trim().toLowerCase(),
      count = 0;
    all(".course").forEach((c) => {
      c.hidden = !(c.innerText + " " + c.textContent + " " + c.className)
        .toLowerCase()
        .includes(q);
      if (!c.hidden) count++;
    });
    $(".courses").previousElementSibling.previousElementSibling.textContent =
      root.lang==="ar"?"نتائج البحث: "+count:count + " matching courses";
  }
  all("[data-filter]").forEach(
    (el) =>
      (el.onclick = () => {
        if (!$("#find")) {
          location.href = "explore.html?filter=" + el.dataset.filter;
          return;
        }
        input.value = root.lang==="ar"?el.textContent.trim():el.dataset.filter;
        filter(input.value);
        all(".finder + .row > *").forEach((x) =>
          x.classList.toggle("primary", x === el),
        );
      }),
  );
  if (input) {
    input.oninput = () => filter(input.value);
    if ($("#find")) $("#find").onclick = () => filter(input.value);
    let preset = new URLSearchParams(location.search).get("filter");
    if (preset)
      setTimeout(
        () =>
          all("[data-filter]")
            .find((x) => x.dataset.filter === preset)
            ?.click(),
        0,
      );
  }
  let audio;
  function tone(n, delay = 0) {
    audio ??= new AudioContext();
    let osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    osc.frequency.value = 261.63 * 2 ** (n / 12);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 1);
  }
  all("[data-note]").forEach(
    (el) =>
      (el.onclick = () => {
        all("[data-note]").forEach((x) => x.classList.toggle("hit", x === el));
        tone(+el.dataset.note);
        if ($("#cue"))
          $("#cue").textContent =
            root.lang==="ar"?([0,12].includes(+el.dataset.note)?arabic["Nice! You found C. Repeat it on a steady pulse."]:"عزفت "+(el.getAttribute("aria-label")||el.textContent.trim())+". جرّب دو الآن."):el.textContent.trim() === "C"
              ? "Nice! You found C. Repeat it on a steady pulse."
              : "You played " +
                (el.getAttribute("aria-label") || el.textContent.trim()) +
                ". Try C next.";
      }),
  );
  $(".wave")?.addEventListener("click", () => {
    if ($("#count")) $("#count").click();
    else {
      tone(0);
      tone(7, 0.6);
    }
  });
  $("#count")?.addEventListener("click", () => {
    for (let i = 0; i < 4; i++) {
      tone(12, i * 0.833);
      setTimeout(
        () => ($("#cue").textContent = (root.lang==="ar"?"العدّ التمهيدي · ":"Count-in · ") + (i + 1)),
        i * 833,
      );
    }
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(".courses:not(.compact) .course");
  for (const c of cards)
    c.hidden = document.querySelector(".piano-filter")
      ? !c.classList.contains("Piano")
      : c.classList.contains("extra");
  const n = Number(new URLSearchParams(location.search).get("answer"));
  if (document.querySelector(".quiz .bad") && [2, 3].includes(n)) {
    document.querySelector(".quiz .bad").classList.remove("bad");
    document.querySelectorAll(".quiz .answer")[n].classList.add("bad");
    document.querySelector(".error").textContent =
      n === 2
        ? "A whole note lasts four beats in 4/4. Try another answer."
        : "A sixteenth note lasts a quarter of a beat in 4/4. Try another answer.";
  }
});
