// Each student experience uses the same course routes and language settings.
function learner({ file, mode, ar, tr: t, read, save }) {
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const main = $("main"),
    route = file
      .replace(".html", "")
      .replace(/^mobile-/, "")
      .replace("studio-mobile", "studio");
  const home = ["studio", "studio-light", "junior-studio"].includes(route),
    student = $(".Student,.phone");
  const link = (href, text, cls = "") =>
    '<a class="' + cls + '" href="' + href + '.html">' + text + "</a>";
  const action = (text, id) => '<button id="' + id + '">' + text + "</button>";
  const title = (a, b) => "<small>" + a + "</small><h1>" + b + "</h1>";
  const card = (body, cls = "") =>
    '<section class="card ' + cls + '">' + body + "</section>";
  let ctx;
  function sound(hz, d = 0.34, kind = "sine", delay = 0) {
    if (!window.AudioContext) return;
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.type = kind;
    osc.frequency.value = hz;
    if (hz === 135) osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.exponentialRampToValueAtTime(0.16, now + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.001, now + d);
    osc.connect(amp).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + d + 0.02);
  }
  function drum(j) {
    if (!j) return sound(135, 0.32);
    sound(j === 1 ? 192 : 760, 0.09, "triangle");
    if (!ctx) return;
    const size = Math.floor(ctx.sampleRate * (j === 1 ? 0.19 : 0.08)),
      buf = ctx.createBuffer(1, size, ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let n = 0; n < size; n++)
      data[n] = (Math.random() - 0.5) * 0.32 * (1 - n / size) ** 3;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = j === 1 ? 900 : 6500;
    source.buffer = buf;
    source.connect(filter).connect(ctx.destination);
    source.start();
  }
  const buddy = `<svg class="buddy" viewBox="0 0 280 230" aria-hidden="true">
<ellipse cx="140" cy="209" rx="75" ry="9" fill="#3c296d" opacity=".14"/>
<g class="bounce" stroke="#2d204c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M102 174l-12 24h18m67-24 12 24h-18" fill="none"/>
<path d="M74 122Q15 78 40 143q20 33 56 19m101-43q61-74 49-10-7 42-50 50" fill="#9168ee"/>
<path d="M61 116Q64 40 139 42q78 0 80 81 4 73-81 67-82 2-77-74Z" fill="#af85ff"/>
<ellipse cx="140" cy="130" rx="62" ry="52" fill="#fff3d6" stroke="none"/>
<path d="M54 117C38-9 234-18 226 117" fill="none" stroke-width="16"/>
<path d="M54 117C38-9 234-18 226 117" fill="none" stroke="#ff8876" stroke-width="7"/>
<rect x="43" y="87" width="31" height="62" rx="15" fill="#ff8f72"/><rect x="207" y="87" width="31" height="62" rx="15" fill="#ff8f72"/>
<g class="blink" fill="#241e40" stroke="none"><ellipse cx="112" cy="117" rx="7" ry="11"/><ellipse cx="168" cy="117" rx="7" ry="11"/></g>
<path d="M128 130q12-10 24 0l-12 13Z" fill="#ffb02e" stroke-width="4"/>
<path d="M91 134h10m78 0h10" stroke="#ff9980" stroke-width="9"/>
</g><g fill="#493179" font-size="34" font-weight="bold"><text x="8" y="68">♫</text><text x="233" y="48">♪</text></g></svg>`;
  const icon = (j) =>
    '<svg class="toy" viewBox="0 0 90 74" fill="#fffaf1" stroke="#2d2147" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
    [
      '<rect x="7" y="12" width="76" height="51" rx="7"/><path d="M22 12v50m15-50v50m16-50v50m15-50v50"/><path d="M22 13v27m15-27v27m31-27v27" stroke-width="9"/>',
      '<path d="M12 30v24c0 19 66 19 66 0V30Z" fill="#ff8f72"/><path d="M13 34l12 26 18-20 18 21 16-29" fill="none"/><ellipse cx="45" cy="30" rx="33" ry="11"/><path d="M34 27L14 5m39 21L75 4" stroke-width="6"/>',
      '<path d="M16 47C7-4 82-7 75 47" fill="none" stroke-width="9"/><rect x="10" y="33" width="16" height="30" rx="8"/><rect x="65" y="33" width="16" height="30" rx="8"/><path d="M36 43v7m9-16v25m9-18v11"/>',
      '<path d="M45 4l12 21 25 5-18 18 3 22-22-11-22 11 3-22L8 30l25-5Z" fill="#ffda56"/><path d="M35 36v4m20-4v4m-15 7q5 6 10 0" fill="none"/>',
      '<path d="M45 35Q28 20 23 40C-6 47 22 79 39 63Q60 63 54 46L82 17 74 8Z" fill="#ffae65"/><circle cx="37" cy="47" r="7" fill="#281741"/>',
    ][j] +
    "</svg>";
  const games = [
    "practice",
    "drums-lab",
    "ear-training",
    "rewards",
    "guitar-lab",
  ];
  const names = t(
    ["Piano", "Drums", "Guess the sound", "My stars", "Guitar"],
    ["البيانو", "الطبول", "خمّن الصوت", "نجومي", "الغيتار"],
  );
  function tiles(ids) {
    return (
      '<div class="toys">' +
      ids
        .map((j) => link(games[j], icon(j) + names[j], "toycard toy" + j))
        .join("") +
      "</div>"
    );
  }
  const choices = [0, 4, 1],
    selected = new Set(
      (read("instruments") ?? "0")
        .split(",")
        .filter(Boolean)
        .map(Number)
        .filter((x) => choices.includes(x)),
    );
  function multi(container) {
    container.innerHTML =
      '<fieldset class="multi"><legend>' +
      t("Choose one or more instruments", "اختر آلة واحدة أو أكثر") +
      "</legend><div>" +
      choices
        .map(
          (j) =>
            '<label><input type="checkbox" name="instrument" value="' +
            j +
            '" ' +
            (selected.has(j) ? "checked" : "") +
            "><span>" +
            icon(j) +
            names[j] +
            "</span></label>",
        )
        .join("") +
      '</div><output aria-live="polite"></output></fieldset>';
    const box = container.querySelector(".multi");
    function update() {
      box.querySelector("output").textContent = selected.size
        ? t("Selected: ", "عدد الآلات المختارة: ") + selected.size
        : t("Pick an instrument to start.", "اختر آلة لتبدأ.");
      const next = $("main > a.primary");
      if (next) {
        next.setAttribute("aria-disabled", !selected.size);
        next.onclick = (e) => {
          if (!selected.size) {
            e.preventDefault();
            box.querySelector("input").focus();
          }
        };
      }
    }
    box.onchange = (e) => {
      const n = +e.target.value;
      if (e.target.checked) selected.add(n);
      else selected.delete(n);
      save("instruments", [...selected].join(","));
      update();
    };
    update();
  }
  if (["adult-preferences", "teen-preferences"].includes(route)) {
    const row = all("main .row")[1];
    row.className = "instrumentRow";
    multi(row);
  }
  if (route.startsWith("profile") && mode !== "kids") {
    const label = all("main label")[3];
    const wrap = document.createElement("div");
    label.replaceWith(wrap);
    multi(wrap);
  }
  if (
    mode === "kids" &&
    ["junior-preferences", "onboarding-junior"].includes(route)
  ) {
    $(".poster .record").replaceWith(
      document.createRange().createContextualFragment(buddy),
    );
    if (route === "junior-preferences") {
      main.innerHTML =
        title(
          t("Step 2 of 2", "الخطوة ٢ من ٢"),
          t("What shall we play?", "ماذا نعزف؟"),
        ) +
        '<div id="instruments"></div>' +
        link("junior-studio", t("Let’s play!", "لنلعب!"), "btn primary") +
        " " +
        link("onboarding-junior", t("Back", "رجوع"), "btn");
      multi($("#instruments"));
      return;
    }
    $(".heading p").textContent = t("Pick your age.", "اختر عمرك.");
    $(".auth .card").innerHTML =
      "<h2>" +
      t("Hi! I’m Pip.", "أهلًا! أنا بيب.") +
      "</h2>" +
      t("Play a sound. Win a star!", "اعزف نغمة واكسب نجمة!");
  }
  if (!student && route !== "junior-studio") return;
  if (mode === "kids") {
    const points = () =>
      ["practice", "drums", "ear", "guitar", "rhythm", "quiz"].filter(
        (k) => read("star." + k) === "1",
      ).length;
    const starLabel = () => "★ " + points() + " / 6";
    const nav = () =>
      [
        ["studio", t("Home", "الرئيسية"), "⌂"],
        ["explore", t("Games", "الألعاب"), "♫"],
        ["rewards", t("Stars", "النجوم"), "★"],
        ["profile", t("Me", "أنا"), "☺"],
      ]
        .map(([url, label, s]) =>
          link(
            url,
            "<strong>" + s + "</strong>" + label,
            url === route ? "current" : "",
          ),
        )
        .join("");
    if (student) {
      student.classList.add("little");
      $("footer").innerHTML = nav();
      $("header .logo").href = "studio.html";
      $("header .menu")?.remove();
      $("header .theme").insertAdjacentHTML(
        "beforebegin",
        '<div class="littleNav">' +
          nav() +
          "</div>" +
          link("rewards", starLabel(), "starTotal"),
      );
    } else {
      $(".auth").className = "Student little";
      $(".poster").remove();
      $("main").insertAdjacentHTML(
        "beforebegin",
        "<header>" +
          link("studio", t("♫ WATTAR", "♫ وتّر"), "logo") +
          '<div class="littleNav">' +
          nav() +
          "</div>" +
          link("rewards", starLabel(), "starTotal") +
          "</header>",
      );
      $("header").append($(".theme"));
      $(".little").insertAdjacentHTML(
        "beforeend",
        "<footer>" + nav() + "</footer>",
      );
    }

    const paths = ["course", "beatmaking-course", "guitar-course"],
      labs = ["practice", "drums-lab", "guitar-lab"],
      ids = [0, 1, 4];
    const picked = ids.filter((x) => selected.has(x));
    const tracks = t(
      ["My first melody", "My first beat", "My first chord"],
      ["لحني الأول", "إيقاعي الأول", "أول تآلف لي"],
    );
    const teachers = t(
      ["Maya Haddad", "Noor Amin", "Omar Saleh"],
      ["مايا حداد", "نور أمين", "عمر صالح"],
    );
    const progress = (i) =>
      [0, 1, 2].map((n) => !!read("lesson." + i + "." + n));
    function library() {
      return (
        '<section class="school"><div class="between"><h2>' +
        t("My courses", "دوراتي") +
        "</h2><b>" +
        t("Free for kids", "مجانًا للأطفال") +
        '</b></div><div class="books">' +
        [...new Set([...picked, ...ids])]
          .map((id) => {
            const i = ids.indexOf(id),
              n = progress(i).filter(Boolean).length;
            return link(
              paths[i],
              icon(id) +
                "<small>" +
                names[id] +
                " · " +
                teachers[i] +
                "</small><h3>" +
                tracks[i] +
                '</h3><progress value="' +
                n +
                '" max="3"></progress><b><bdi dir=ltr>' +
                n +
                " / 3</bdi> · " +
                (n === 3
                  ? t("Review", "مراجعة")
                  : n
                    ? t("Continue", "متابعة")
                    : t("Start course", "ابدأ الدورة")) +
                "</b>",
              "book",
            );
          })
          .join("") +
        "</div></section>"
      );
    }
    if (/checkout|confirmed|history/.test(route)) {
      main.innerHTML = library();
      return;
    }
    if (home || route.startsWith("explore")) {
      main.innerHTML =
        '<div class="nursery">' +
        (home
          ? '<div class="greet"><div>' +
            title(
              t("Pip’s music club", "نادي بيب الموسيقي"),
              t("Let’s play, Lina!", "لنلعب يا لينا!"),
            ) +
            "<p>" +
            t(
              "Can you find the star on the piano?",
              "أين النجمة على البيانو؟",
            ) +
            "</p>" +
            link("practice", t("▶ Play with Pip", "▶ العب مع بيب"), "btn") +
            "</div>" +
            buddy +
            "</div><h2>" +
            t("Play for fun", "العب للمتعة") +
            "</h2>"
          : title(
              t("Pip’s music club", "نادي بيب الموسيقي"),
              t("Pick a game", "اختر لعبة"),
            )) +
        tiles(home ? [1, 2, 4] : [0, 1, 4, 2]) +
        '<div class="moreGames">' +
        link("rhythm-lab", t("♩ Tap along", "♩ انقر معي")) +
        link("quiz", t("✦ Sound quiz", "✦ سؤال موسيقي")) +
        link("rewards", t("★ My stars", "★ نجومي")) +
        "</div></div>";
      $(".nursery").insertAdjacentHTML("afterbegin", library());
      if (home) $(".nursery").prepend($(".greet"));
      return;
    }
    if (route === "rewards" || route === "results") {
      main.innerHTML =
        title(t("Music club", "نادي الموسيقى"), t("My stars", "نجومي")) +
        card(
          '<div class="starShelf">' +
            Array.from(
              { length: 6 },
              (_, n) =>
                '<span class="' + (n < points() ? "won" : "") + '">★</span>',
            ).join("") +
            "</div><h2>" +
            points() +
            " / 6</h2><p>" +
            t("Win a star in each game.", "اكسب نجمة في كل لعبة.") +
            "</p>",
          "trophy",
        ) +
        '<div class="moreGames">' +
        ["practice", "drums", "ear", "guitar", "rhythm", "quiz"]
          .map((k, j) =>
            link(
              [
                "practice",
                "drums-lab",
                "ear-training",
                "guitar-lab",
                "rhythm-lab",
                "quiz",
              ][j],
              (read("star." + k) ? "★ " : "☆ ") +
                [
                  names[0],
                  names[1],
                  names[2],
                  names[4],
                  t("Tap along", "انقر معي"),
                  t("Quiz", "سؤال"),
                ][j],
            ),
          )
          .join("") +
        "</div>";
      return;
    }
    if (
      [
        "lesson",
        "lesson-playing",
        "free-lesson",
        "free-lesson-2",
        "course",
        "practice-notes",
        "coach",
        "free-preview-playing",
        "guitar-course",
        "beatmaking-course",
        "piano-chords",
      ].includes(route)
    ) {
      const i = Math.max(0, paths.indexOf(route)),
        j = ids[i];
      const steps = t(
        [
          ["Listen to C, E and G", "Find middle C", "Keep four beats"],
          ["Hear two drums", "Play the red drum", "Keep four beats"],
          ["Hear a C chord", "Strum the strings", "Keep four beats"],
        ],
        [
          ["اسمع دو ومي وصول", "اعثر على دو الوسطى", "حافظ على أربع نبضات"],
          ["اسمع طبلين", "اعزف على الطبل الأحمر", "حافظ على أربع نبضات"],
          ["اسمع تآلف دو", "اعزف على الأوتار", "حافظ على أربع نبضات"],
        ],
      )[i];
      function outline() {
        const done = progress(i);
        main.innerHTML =
          '<div class="greet"><div>' +
          title(names[j] + " · " + teachers[i], tracks[i]) +
          "<p>" +
          t("3 short lessons · Free", "٣ دروس قصيرة · مجانًا") +
          '</p><progress max="3" value="' +
          done.filter(Boolean).length +
          '"></progress></div>' +
          buddy +
          '</div><div class="syllabus">' +
          steps
            .map((x, n) => {
              const label =
                "<b>" +
                (done[n] ? "✓ " : n + 1 + " · ") +
                x +
                "</b><span>" +
                [t("▶ Listen", "▶ استمع"), t("Play", "اعزف"), t("Tap", "انقر")][
                  n
                ] +
                "</span>";
              return n
                ? '<a href="' +
                    (n === 1 ? labs[i] : "rhythm-lab") +
                    ".html?track=" +
                    i +
                    '">' +
                    label +
                    "</a>"
                : '<button id="hear">' + label + "</button>";
            })
            .join("") +
          '</div><p aria-live="polite">' +
          (done.every(Boolean)
            ? t("★ Course complete!", "★ أكملت الدورة!")
            : t("Listen, then try it yourself.", "استمع ثم جرّب بنفسك.")) +
          "</p>" +
          link("studio", t("All courses", "كل الدورات"), "btn");
        $("#hear").onclick = () => {
          save("lesson." + i + ".0", "1");
          outline();
          $("#hear").focus();
          if (j === 1) {
            drum(0);
            setTimeout(() => drum(1), 350);
          } else
            (j === 4 ? [131, 165, 196, 262, 330] : [262, 330, 392]).forEach(
              (n, k) =>
                sound(n, 0.65, "triangle", k * (j === 4 ? 0.055 : 0.36)),
            );
        };
      }
      outline();
      return;
    }
    if (route === "profile" || route === "profile-saved") {
      main.innerHTML =
        title(t("My music", "موسيقاي"), t("Hi, Lina!", "أهلًا يا لينا!")) +
        '<div id="instruments"></div><div class="moreGames">' +
        link("agenda", t("My calendar", "مواعيدي")) +
        link("onboarding-junior", t("My age", "عمري")) +
        link("sign-in", t("Sign out", "خروج")) +
        "</div>" +
        library();
      multi($("#instruments"));
      return;
    }
    const game = $(".lab") || $(".keys") || $(".quiz");
    if (!game) return;
    const type = /drum/.test(route)
      ? "drums"
      : /guitar/.test(route)
        ? "guitar"
        : /rhythm/.test(route)
          ? "rhythm"
          : /ear|interval/.test(route)
            ? "ear"
            : $(".quiz")
              ? "quiz"
              : "practice";
    const prompt = {
      practice: t("Tap the star!", "اضغط على النجمة!"),
      drums: t("Tap the red drum!", "اضرب الطبل الأحمر!"),
      guitar: t("Tap the strings!", "المس الأوتار!"),
      rhythm: t("Tap four times!", "انقر أربع مرات!"),
      ear: t("High or low?", "حاد أم غليظ؟"),
      quiz: t("Which one has keys?", "أين المفاتيح؟"),
    }[type];
    const notes = t(["C", "D", "E", "F", "G"], ["دو", "ري", "مي", "فا", "صول"]);
    const instrument = {
      practice:
        '<div class="tinyKeys" dir="ltr">' +
        notes
          .map(
            (n, j) =>
              '<button data-play="' +
              j +
              '">' +
              (!j ? "<b>★</b>" : "") +
              n +
              "</button>",
          )
          .join("") +
        "</div>",
      drums:
        '<div class="tinyDrums">' +
        [0, 1, 2]
          .map(
            (j) =>
              '<button data-play="' +
              j +
              '">' +
              icon(1) +
              t(["Blue", "Red", "Yellow"][j], ["أزرق", "أحمر", "أصفر"][j]) +
              "</button>",
          )
          .join("") +
        "</div>",
      guitar:
        '<button class="strum" aria-label="' +
        names[4] +
        '" data-play="0">' +
        "<i></i>".repeat(6) +
        "</button>",
      rhythm: '<button class="tap" data-play="0">♩ <span>0 / 4</span></button>',
      ear:
        action(t("▶ Listen", "▶ اسمع"), "listen") +
        '<div class="moreGames"><button data-play="0">↑ ' +
        t("High", "حاد") +
        '</button><button data-play="1">↓ ' +
        t("Low", "غليظ") +
        "</button></div>",
      quiz: tiles([0, 1]),
    }[type];
    main.innerHTML =
      '<div class="miniPlay"><div class="ask">' +
      buddy +
      "<h1>" +
      prompt +
      "</h1></div>" +
      card(instrument + '<h2 aria-live="polite" id="reply"></h2>', "playBox") +
      '<div class="moreGames">' +
      link("explore", t("All games", "كل الألعاب")) +
      link("rewards", t("My stars", "نجومي")) +
      "</div></div>";
    const trackId = Number(
      new URLSearchParams(location.search).get("track") ?? -1,
    );
    const inCourse =
      paths[trackId] && (labs[trackId] === route || route === "rhythm-lab");
    if (inCourse)
      $(".miniPlay").insertAdjacentHTML(
        "afterbegin",
        link(
          paths[trackId],
          t("Back to course · ", "العودة للدورة · ") + tracks[trackId],
          "btn",
        ),
      );
    let taps = 0,
      heard = false,
      high = Math.random() > 0.5;
    if ($("#listen"))
      $("#listen").onclick = () => {
        heard = true;
        sound(high ? 784 : 147, 0.85);
        $("#reply").textContent = t("Now pick one!", "اختر الآن!");
      };
    all("[data-play],.playBox .toycard").forEach(
      (el, j) =>
        (el.onclick = (e) => {
          e.preventDefault();
          let correct = j === 0;
          if (type === "practice")
            sound([262, 294, 330, 349, 392][j], 0.7, "triangle");
          if (type === "drums") {
            drum(j);
            correct = j === 1;
          }
          if (type === "guitar")
            [131, 165, 196, 262, 330].forEach((n, m) =>
              sound(n, 0.85, "triangle", m * 0.045),
            );
          if (type === "ear") {
            if (!heard) {
              $("#reply").textContent = t(
                "Tap Listen first.",
                "اضغط على اسمع أولًا.",
              );
              return;
            }
            correct = high ? j === 0 : j === 1;
          }
          if (type === "rhythm") {
            drum(0);
            taps = (taps % 4) + 1;
            $(".tap span").textContent = taps + " / 4";
            if (taps !== 4) {
              $("#reply").textContent = t("Keep going!", "تابع!");
              return;
            }
          }
          const first = !read("star." + type);
          if (correct) {
            if (inCourse) {
              save(
                "lesson." + trackId + "." + (route === "rhythm-lab" ? 2 : 1),
                "1",
              );
              if (!$(".returnCourse"))
                $("#reply").insertAdjacentHTML(
                  "afterend",
                  link(
                    paths[trackId],
                    t("✓ Continue course", "✓ متابعة الدورة"),
                    "btn primary returnCourse",
                  ),
                );
            }
            save("star." + type, "1");
            if ($(".starTotal")) $(".starTotal").textContent = starLabel();
            if (first)
              [523, 659, 784].forEach((n, k) =>
                sound(n, 0.25, "sine", 0.35 + k * 0.12),
              );
          }
          $("#reply").textContent = correct
            ? first
              ? t("★ You won a star!", "★ كسبت نجمة!")
              : t("★ Great job!", "★ أحسنت!")
            : t("Try again!", "حاول مرة أخرى!");
          $("#reply").classList.remove("pop");
          void $("#reply").offsetWidth;
          $("#reply").classList.add("pop");
          if (correct && type === "ear") {
            high = !high;
            heard = false;
          }
        }),
    );
    return;
  }

  if (mode === "teen") {
    if (home || $(".pads")) {
      const grid = Array.from({ length: 24 }, (_, j) =>
        [0, 4, 10, 14, 16, 18, 20, 22].includes(j) ? 1 : 0,
      );
      const rows = t(["Kick", "Snare", "Hi-hat"], ["باس", "سنير", "هاي هات"]);
      const board =
        '<section class="remix"><div class="between"><small>' +
        t("Beat lab / 01", "مختبر الإيقاع / 01") +
        "</small><span>96 BPM</span></div><h2>" +
        t("Build your own loop", "اصنع إيقاعك") +
        "</h2><p>" +
        t(
          "Switch on a few pads, then press play.",
          "فعّل بعض المربعات ثم اضغط على تشغيل.",
        ) +
        '</p><div class="steps" dir="ltr">' +
        rows
          .map(
            (x, j) =>
              "<b>" +
              x +
              "</b>" +
              grid
                .slice(j * 8, j * 8 + 8)
                .map(
                  (v, k) =>
                    '<button aria-label="' +
                    x +
                    " " +
                    (k + 1) +
                    '" aria-pressed="' +
                    !!v +
                    '"></button>',
                )
                .join(""),
          )
          .join("") +
        '</div><div class="row">' +
        action(t("▶ Play", "▶ تشغيل"), "runLoop") +
        action(t("Clear", "مسح"), "clearLoop") +
        action(t("Shuffle", "خلط"), "shuffleLoop") +
        "</div></section>";
      const track = [
        ["lesson", t("Watch the riff", "شاهد اللحن")],
        ["practice", t("Play it back", "جرّب العزف")],
        ["quiz", t("Beat the quiz", "اختبر نفسك")],
      ];
      if (home) {
        const cards = $(".compact")?.outerHTML || "";
        main.innerHTML =
          '<div class="beatHome"><div class="between"><div>' +
          title(
            t("Level 04 / Weekly challenge", "المستوى 04 / تحدّي الأسبوع"),
            t("Your session, Lina", "جلستك يا لينا"),
          ) +
          "</div>" +
          link("rewards", "ϟ 2,340 XP", "btn") +
          '</div><div class="rack">' +
          board +
          card(
            "<small>" +
              t("Piano / +80 points", "بيانو / 80 نقطة") +
              "</small><h2>" +
              t("Left-hand challenge", "تحدّي اليد اليسرى") +
              "</h2>" +
              track
                .map(([url, name], j) =>
                  link(
                    url,
                    "<b>0" +
                      (j + 1) +
                      "</b>" +
                      name +
                      "<span>" +
                      t("↗", "↖") +
                      "</span>",
                    "mission",
                  ),
                )
                .join("") +
              link("coach", t("✦ Get a tip", "✦ نصيحة من المدرّب"), "btn"),
            "missions",
          ) +
          '</div><div class="between"><h2>' +
          t("Next up", "اختر مسارك") +
          "</h2>" +
          link("explore", t("All courses ↗", "كل الدورات ↖"), "btn") +
          "</div>" +
          cards +
          "</div>";
      } else $(".lab").outerHTML = board;
      const pads = all(".steps button");

      $(".steps").insertAdjacentHTML(
        "beforebegin",
        '<div class="genres">' +
          t(
            ["Lo-fi", "House", "Trap", "My beat"],
            ["لو فاي", "هاوس", "تراب", "إيقاعي"],
          )
            .map((v, i) => action(v, "genre" + i))
            .join("") +
          "</div>",
      );
      $("#shuffleLoop").insertAdjacentHTML(
        "afterend",
        action(t("Save beat", "حفظ الإيقاع"), "storeBeat") +
          '<output aria-live="polite" id="beatStatus"></output>',
      );
      $("#storeBeat").onclick = () => {
        save("beat", grid.join(""));
        $("#beatStatus").textContent = t("✓ Saved", "✓ تم الحفظ");
      };
      [
        [0, 5, 10, 14, 16, 18, 20, 22],
        [0, 2, 4, 6, 10, 14, 17, 19, 21, 23],
        [0, 3, 7, 12, 16, 18, 19, 20, 22, 23],
        null,
      ].forEach(
        (pattern, i) =>
          ($("#genre" + i).onclick = () => {
            const saved = read("beat");
            if (!pattern && !saved) {
              $("#beatStatus").textContent = t(
                "Save a beat first",
                "احفظ إيقاعًا أولاً",
              );
              return;
            }
            grid.forEach(
              (_, k) => (grid[k] = pattern ? +pattern.includes(k) : +saved[k]),
            );
            draw();
          }),
      );
      let loop,
        step = 0;
      function draw() {
        $("#beatStatus").textContent = "";
        pads.forEach((el, j) => el.setAttribute("aria-pressed", !!grid[j]));
      }
      pads.forEach(
        (el, j) =>
          (el.onclick = () => {
            grid[j] = 1 - grid[j];
            draw();
            if (grid[j]) drum(Math.floor(j / 8));
          }),
      );
      function play() {
        pads.forEach((el, j) => {
          el.classList.toggle("beat", j % 8 === step);
          if (j % 8 === step && grid[j]) drum(Math.floor(j / 8));
        });
        step = (step + 1) % 8;
      }
      function stop() {
        clearInterval(loop);
        loop = null;
        step = 0;
        pads.forEach((el) => el.classList.remove("beat"));
        $("#runLoop").textContent = t("▶ Play", "▶ تشغيل");
      }
      $("#runLoop").onclick = () => {
        if (loop) return stop();
        play();
        loop = setInterval(play, 60000 / 192);
        $("#runLoop").textContent = t("Ⅱ Pause", "Ⅱ إيقاف");
      };
      $("#clearLoop").onclick = () => {
        stop();
        grid.fill(0);
        draw();
      };
      $("#shuffleLoop").onclick = () => {
        grid.forEach((_, j) => (grid[j] = +(Math.random() < 0.38)));
        grid[0] = 1;
        draw();
      };
      window.addEventListener("pagehide", stop);
    }
    if ($(".lab,.player,.quiz")) {
      main.insertAdjacentHTML(
        "afterbegin",
        '<div class="trail">' +
          ["lesson", "practice", "quiz"]
            .map((x, j) =>
              link(
                x,
                "0" +
                  (j + 1) +
                  " " +
                  t(["Learn", "Play", "Quiz"][j], ["تعلّم", "اعزف", "اختبر"])[j],
                ($(".player") && j === 0) ||
                  ($(".lab") && j === 1) ||
                  ($(".quiz") && j === 2)
                  ? "selected"
                  : "",
              ),
            )
            .join("") +
          "</div>",
      );
    }
    return;
  }
  if (mode !== "advanced") return;
  if (home) {
    const courses = $(".compact")?.outerHTML || "";
    main.innerHTML =
      '<div class="pro"><div class="between"><div>' +
      title(
        t("Piano foundations / Week 04", "أساسيات البيانو / الأسبوع 04"),
        t("Practice overview", "ملخّص التدريب"),
      ) +
      "</div>" +
      link("agenda", t("View schedule ↗", "عرض المواعيد ↖"), "btn") +
      '</div><div class="proGrid">' +
      card(
        '<div class="between"><small>' +
          t("Practice time", "وقت التدريب") +
          '</small><select id="range" aria-label="' +
          t("Chart period", "فترة الرسم") +
          '"><option>' +
          t("This week", "هذا الأسبوع") +
          "</option><option>" +
          t("Last week", "الأسبوع الماضي") +
          '</option></select></div><div class="big" id="duration"></div><div class="minutes"></div>',
        "graph",
      ) +
      card(
        "<small>" +
          t("Technique / Lesson 03", "التقنية / الدرس 03") +
          "</small><h2>" +
          t("Left-hand independence", "استقلالية اليد اليسرى") +
          "</h2><p>" +
          t("14 min · Maya Haddad", "14 دقيقة · مايا حداد") +
          '</p><progress value="36" max="100"></progress><p>' +
          t("36% complete", "تم إنجاز 36%") +
          '</p><div class="row">' +
          link("lesson", t("▶ Resume", "▶ متابعة"), "btn primary") +
          link("practice-notes", t("Sheet music", "ورقة التدريب"), "btn") +
          "</div>",
        "nextLesson",
      ) +
      '</div><div class="proGrid" id="sessions">' +
      card(
        "<small>" +
          t("Skills / Current accuracy", "المهارات / الدقة الحالية") +
          "</small><h2>" +
          t("Practice priorities", "أولويات التدريب") +
          "</h2>" +
          ["ear-training", "rhythm-lab", "practice"]
            .map((x, j) =>
              link(
                x,
                "<span>" +
                  t(
                    ["Ear training", "Rhythm", "Piano"][j],
                    ["تدريب الأذن", "الإيقاع", "البيانو"][j],
                  ) +
                  '</span><progress max="100" value="' +
                  [42, 58, 72][j] +
                  '"></progress><b>' +
                  [42, 58, 72][j] +
                  "% " +
                  t("↗", "↖") +
                  "</b>",
                "skill",
              ),
            )
            .join(""),
      ) +
      "</div><h2>" +
      t("Recommended courses", "دورات مقترحة") +
      "</h2>" +
      courses +
      "</div>";
    $("#sessions").insertAdjacentHTML(
      "beforebegin",
      '<section class="journal"><div><small>' +
        t("Practice journal", "سجل التدريب") +
        "</small><h2>" +
        t("Next session", "الجلسة القادمة") +
        '</h2></div><textarea maxlength="380" aria-label="' +
        t("Practice notes", "ملاحظات التدريب") +
        '" placeholder="' +
        t("Which passage needs another take?", "أي مقطع يحتاج إلى تكرار؟") +
        '"></textarea><div>' +
        action(t("Save note", "حفظ الملاحظة"), "saveNote") +
        '<output aria-live="polite"></output></div></section>',
    );
    const note = $(".journal textarea");
    note.value = read("journal") || "";
    note.oninput = () => ($(".journal output").textContent = "");
    $("#saveNote").onclick = () => {
      save("journal", note.value);
      $(".journal output").textContent = t("Saved locally", "حُفظت محليًا");
    };
    function chart() {
      const vals = $("#range").selectedIndex
        ? [18, 35, 20, 26, 15, 42, 24]
        : [30, 18, 37, 25, 39, 21, 34];
      const total = vals.reduce((a, b) => a + b);
      $("#duration").textContent =
        Math.floor(total / 60) + t("h ", " س ") + (total % 60) + t("m", " د");
      $(".minutes").innerHTML = vals
        .map(
          (v, j) =>
            "<div><b>" +
            v +
            '</b><i style="height:' +
            v * 2.45 +
            'px"></i>' +
            t(
              ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"][j],
              ["ج", "س", "ح", "ن", "ث", "ر", "خ"][j],
            ) +
            "</div>",
        )
        .join("");
    }
    $("#range").onchange = chart;
    chart();
  }
  if (home || $(".lab,.player")) {
    const tools = card(
      '<div class="between"><small>' +
        t("Metronome", "المترونوم") +
        '</small><strong id="bpm">72 BPM</strong></div><input id="tempo" aria-label="' +
        t("Tempo", "السرعة") +
        '" type="range" min="40" max="200" value="72"><div class="ticks"><i></i><i></i><i></i><i></i></div><div class="between">' +
        action(t("▶ Start", "▶ ابدأ"), "startClick") +
        '<output id="elapsed">00:00</output>' +
        action(t("Reset", "تصفير"), "resetClock") +
        "</div>",
      "metro",
    );
    if (home) $("#sessions").insertAdjacentHTML("beforeend", tools);
    else main.insertAdjacentHTML("beforeend", tools);
    let timer,
      beat = 0,
      started,
      elapsed = 0;
    const ticks = all(".ticks i");
    function tick() {
      sound(beat ? 650 : 980, 0.08);
      ticks.forEach((el, j) => el.classList.toggle("lit", j === beat));
      beat = (beat + 1) % 4;
    }
    function set() {
      clearInterval(timer);
      timer = setInterval(tick, 60000 / +$("#tempo").value);
    }
    function halt() {
      if (timer) elapsed += Date.now() - started;
      clearInterval(timer);
      timer = null;
      beat = 0;
      ticks.forEach((e) => e.classList.remove("lit"));
      $("#startClick").textContent = t("▶ Start", "▶ ابدأ");
    }
    $("#tempo").oninput = (e) => {
      $("#bpm").textContent = e.target.value + " BPM";
      if (timer) set();
    };
    $("#startClick").onclick = () => {
      if (timer) return halt();
      started = Date.now();
      tick();
      set();
      $("#startClick").textContent = t("Ⅱ Pause", "Ⅱ إيقاف");
    };
    $("#resetClock").onclick = () => {
      halt();
      elapsed = 0;
      $("#elapsed").textContent = "00:00";
    };
    setInterval(() => {
      if (timer) {
        let seconds = Math.floor((elapsed + Date.now() - started) / 1000);
        $("#elapsed").textContent = [Math.floor(seconds / 60), seconds % 60]
          .map((n) => String(n).padStart(2, "0"))
          .join(":");
      }
    }, 200);
    window.addEventListener("pagehide", halt);
  }
}
