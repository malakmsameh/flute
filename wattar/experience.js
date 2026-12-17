(() => {
  const html = document.documentElement,
    file = location.pathname.split("/").pop(),
    params = new URLSearchParams(location.search);
  function read(key) {
    try {
      return localStorage.getItem("wattar." + key);
    } catch {
      return null;
    }
  }
  function save(key, v) {
    try {
      localStorage.setItem("wattar." + key, v);
    } catch {}
  }
  const modes = ["kids", "teen", "advanced"],
    ages = ["5–12", "13–18", "19+"],
    start = [
      "onboarding-junior.html",
      "onboarding-teen.html",
      "onboarding.html",
    ],
    prefs = [
      "junior-preferences.html",
      "teen-preferences.html",
      "adult-preferences.html",
    ];
  const fixed = Math.max(
    start.indexOf(file),
    prefs.indexOf(file),
    file === "junior-studio.html" ? 0 : -1,
  );
  const mode =
      modes[fixed] ||
      [params.get("mode"), read("mode")].find((x) => modes.includes(x)) ||
      "advanced",
    i = modes.indexOf(mode);
  const ar = (params.get("lang") || read("lang")) === "ar",
    tr = (en, arab) => (ar ? arab : en);
  html.lang = tr("en", "ar");
  html.dir = tr("ltr", "rtl");
  html.dataset.mode = mode;
  save("lang", html.lang);
  save("mode", mode);
  window.addEventListener("pageshow", (e) => {
    if (
      e.persisted &&
      (read("lang") !== html.lang || (fixed < 0 && read("mode") !== mode))
    )
      location.reload();
  });
  document.addEventListener("DOMContentLoaded", () => {
    const $ = (x) => document.querySelector(x),
      all = (x) => Array.from(document.querySelectorAll(x));
    if (ar) {
      const translate = (x) => arabic[x.trim().replace(/\s+/g, " ")];
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode,
          t = translate(node.data);
        if (t) node.data = " " + t + " ";
      }
      for (const e of all("[title],[placeholder],[aria-label],input"))
        for (const attr of ["title", "placeholder", "aria-label", "value"]) {
          const value = e.getAttribute(attr);
          if (value && translate(value)) {
            e.setAttribute(attr, translate(value));
            if (attr === "value") e.value = translate(value);
          }
        }
      all(".logo sub").forEach((e) => (e.textContent = "WATTAR"));
      all(".days b").forEach(
        (el, j) => (el.textContent = ["ن", "ث", "ر", "خ", "ج", "س", "ح"][j]),
      );
      document.title =
        "وتّر · " +
        (translate(document.title.split(" · ")[1]) || $("h1").innerText);
    }
    const bar = document.createElement("div");
    bar.className = "settings";
    const titles = tr(
      ["Kids", "Intermediate", "Advanced"],
      ["أطفال", "متوسط", "متقدم"],
    );
    bar.innerHTML =
      "<label>" +
      tr("Learning mode", "واجهة التعلّم") +
      '<select aria-label="' +
      tr("Learning mode", "واجهة التعلّم") +
      '">' +
      modes
        .map(
          (m, j) =>
            '<option value="' +
            m +
            '" ' +
            (i === j ? "selected" : "") +
            ">" +
            titles[j] +
            " · ⁦" +
            ages[j] +
            "⁩</option>",
        )
        .join("") +
      '</select></label><button lang="' +
      tr("ar", "en") +
      '">' +
      tr("العربية", "English") +
      "</button>";
    document.body.prepend(bar);
    function change(key, value) {
      save(key, value);
      const j = modes.indexOf(value);
      let target = location.href;
      if (key === "mode" && fixed >= 0)
        target = start.includes(file)
          ? start[j]
          : prefs.includes(file)
            ? prefs[j]
            : "studio.html";
      const url = new URL(target, location.href);
      url.searchParams.delete("mode");
      url.searchParams.delete("lang");
      if (read(key) !== value) url.searchParams.set(key, value);
      if (url.href === location.href) location.reload();
      else location.assign(url.href);
    }
    bar.querySelector("button").onclick = () => change("lang", tr("ar", "en"));
    bar.querySelector("select").onchange = (e) =>
      change("mode", e.target.value);
    all("a").forEach((a) => {
      const href = a.getAttribute("href");
      if (
        href === "onboarding.html" &&
        file !== "directory.html" &&
        !start.includes(file)
      )
        a.href = start[i];
      if (
        href === "adult-preferences.html" &&
        !start.includes(file) &&
        !prefs.includes(file) &&
        file !== "directory.html"
      )
        a.href = prefs[i];
      if (file === "junior-studio.html" && href === "studio.html")
        a.onclick = () => save("mode", "advanced");
    });

    if (start.includes(file) || prefs.includes(file)) {
      all("main .row:first-of-type a, main small + div + .row a").forEach(
        (a) => {
          const j = ages.indexOf(a.textContent.trim());
          if (j >= 0) a.textContent = titles[j] + " · ⁦" + ages[j] + "⁩";
        },
      );
    }
    if (i === 2 && $(".mix")) {
      all(".mix > div")
        .slice(1)
        .forEach((item, j) => {
          const link = document.createElement("a");
          link.href = ["practice", "ear-training", "rhythm-lab"][j] + ".html";
          link.innerHTML = item.innerHTML;
          link.querySelector("b").append(tr(" ↗", " ↖"));
          item.replaceWith(link);
        });
    }
    if (file.startsWith("profile"))
      all("main input")[2].value =
        ages[i] +
        " / " +
        tr(
          ["Play my first song", "Learn a full song", "Learn a full song"][i],
          ["أعزف أغنيتي الأولى", "تعلّم أغنية كاملة", "تعلّم أغنية كاملة"][i],
        );
    learner({ file, mode, ar, tr, read, save });
    if ($(".overlay")) $(".overlay").prepend(bar);
  });
})();

