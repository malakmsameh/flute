const fs = require("fs"),
  prettier = require("prettier"),
  out = __dirname + "/";
const refs = [
  "Admin courses",
  "Admin payments",
  "Admin reports",
  "Admin rewards",
  "Admin updated",
  "Admin users",
  "Admin",
  "Adult preferences",
  "Agenda",
  "Approval",
  "Approved",
  "Beatmaking course",
  "Certificate",
  "Checkout",
  "Classical preferences",
  "Coach",
  "Component kit",
  "Confidence preferences",
  "Course editor",
  "Course saved",
  "Course",
  "Create event",
  "Discount checkout",
  "Discount confirmed",
  "Discount history",
  "Drum pad pressed",
  "Drum preferences",
  "Drums lab",
  "Ear training",
  "Event details",
  "Event registered",
  "Explore piano",
  "Explore",
  "Follow-up requested",
  "Free lesson 2",
  "Free lesson",
  "Free preview playing",
  "Generated quiz",
  "Guitar chord pressed",
  "Guitar course",
  "Guitar lab",
  "Guitar preferences",
  "History",
  "Instructor analytics",
  "Instructor events",
  "Instructor pending",
  "Instructor students",
  "Instructor",
  "Intermediate preferences",
  "Interval feedback",
  "Interval retry",
  "Junior preferences",
  "Junior studio",
  "Lesson editor",
  "Lesson playing",
  "Lesson",
  "Mobile agenda",
  "Mobile course",
  "Mobile event registered",
  "Mobile explore",
  "Mobile lesson",
  "Mobile practice",
  "Moderation item",
  "Moderation resolved",
  "Moderation",
  "Onboarding junior",
  "Onboarding teen",
  "Onboarding",
  "Order confirmed",
  "PayPal checkout",
  "PayPal confirmed",
  "PayPal history",
  "Piano chords",
  "Piano key pressed",
  "Practice notes",
  "Practice",
  "Profile saved",
  "Profile",
  "Quiz editor",
  "Quiz",
  "Register instructor",
  "Register",
  "Reset password",
  "Reset sent",
  "Results",
  "Rewards",
  "Rhythm feedback",
  "Rhythm lab",
  "Sign in",
  "Studio light",
  "Studio mobile",
  "Studio",
  "Teen preferences",
  "Try again",
  "Verify",
];
const slug = (x) => x.toLowerCase().replaceAll(" ", "-"),
  pages = {},
  group = {};
const div = (c, s) => '<div class="' + c + '">' + s + "</div>",
  card = (s, c = "") => '<section class="card ' + c + '">' + s + "</section>",
  row = (...s) => div("row", s.join("")),
  split = (a, b, c = "") => div("split " + c, div("", a) + div("", b)),
  k = (x) => "<small>" + x + "</small>",
  h = (x) => "<h2>" + x + "</h2>",
  p = (x) => "<p>" + x + "</p>",
  big = (x) => div("big", x),
  gap = (n = 24) => '<div style="height:' + n + 'px"></div>',
  link = (t, x, c = "") =>
    '<a class="' +
    c +
    '" href="' +
    slug(x).replace(/^(.*?)\?(.*)$/, "$1.html?$2") +
    (x.includes("?") ? "" : ".html") +
    '">' +
    t +
    "</a>",
  b = (t, x, on = false) => link(t, x, "btn" + (on ? " primary" : "")),
  go = (t, x) => b(t, x, true),
  field = (t, v) =>
    "<label>" +
    k(t) +
    '<input autocomplete="off" type="' +
    (t == "Password" ? "password" : t.startsWith("Email") ? "email" : "text") +
    '" value="' +
    v +
    '"></label>',
  bar = (n) =>
    '<progress max="100" value="' +
    n +
    '" aria-label="' +
    n +
    ' percent"></progress>',
  head = (a, t, d, act = "") =>
    div("heading between", div("", k(a) + "<h1>" + t + "</h1>" + p(d)) + act);
const theme =
    '<button class="theme" data-theme-toggle aria-label="Switch theme"></button>',
  logo = link(
    '<i class="mark"><i></i><i></i><i></i><i></i></i>WATTAR <sub lang="ar">وتّر</sub>',
    "directory",
    "logo",
  );
const menus = {
  Student: [
    "Studio",
    "Explore",
    "Lesson",
    "Practice",
    "Agenda",
    "Rewards",
    "Coach",
  ],
  Admin: [
    "Admin",
    "Admin users",
    "Approval",
    "Admin courses",
    "Admin payments",
    "Admin rewards",
    "Admin reports",
    "Moderation",
  ],
  Instructor: [
    "Instructor",
    "Course editor",
    "Lesson editor",
    "Quiz editor",
    "Instructor students",
    "Instructor events",
    "Instructor analytics",
  ],
};
const labels = {
  Student:
    "Overview|Explore courses|My learning|Practice lab|Agenda|Rewards|AI coach",
  Admin: "Overview|Users|Approvals|Courses|Payments|Rewards|Reports|Moderation",
  Instructor: "Overview|Courses|Lessons|Quizzes|Students|Events|Analytics",
};
const mobileNav = (i) =>
  "<footer>" +
  ["Studio mobile", "Mobile explore", "Mobile practice", "Mobile agenda"]
    .map((x, j) =>
      link(
        "<strong>" +
          ["⌂", "◈", "♫", "▦"][j] +
          "</strong>" +
          ["Studio", "Explore", "Practice", "Agenda"][j],
        x,
        i == j ? "current" : "",
      ),
    )
    .join("") +
  "</footer>";
function page(name, i, body, role = "Student", modal = "") {
  let student = role == "Student",
    admin = role == "Admin",
    tabs = labels[role].split("|"),
    title = student && i !== 0 ? name : tabs[i] || name;
  let nav = menus[role]
    .map((x, j) =>
      link(
        "<span>" +
          [...(student ? "⌂◈▤♫▦◇✦" : admin ? "⌂♙✓◈$◇▥⚑" : "⌂◈▤◇♙▦↗")][j] +
          "</span>" +
          tabs[j],
        x,
        j == i ? "active" : "",
      ),
    )
    .join("");
  let aside =
    "<aside>" +
    logo +
    k(role + " workspace") +
    "<nav>" +
    nav +
    "</nav>" +
    (student
      ? "<hr>" +
        k("Account") +
        b("My profile", "Profile") +
        div(
          "push",
          card(
            k("Weekly goal") +
              "<strong>3 of 5 days</strong>" +
              bar(60) +
              "Make time to play.",
          ) + b("↪ Switch / sign out", "Sign in"),
        )
      : div(
          "push",
          card(
            k("Signed in as") +
              "<strong>" +
              (admin ? "Rami Mansour" : "Maya Haddad") +
              "</strong>" +
              p(admin ? "Platform admin" : "Approved instructor") +
              b("Switch / sign out", "Sign in"),
          ),
        )) +
    "</aside>";
  let header =
    "<header><span>" +
    role +
    " / " +
    title +
    '</span><button class="menu" aria-label="Toggle navigation">☰</button>' +
    logo +
    (student
      ? link("⌕  Search courses <b>⌘ K</b>", "Explore", "search")
      : k("Thursday, December 17, 2026")) +
    theme +
    (student ? link("<em>LN</em> Lina Nassar", "Profile", "user") : "") +
    "</header>";
  pages[name] = div(
    role,
    aside +
      header +
      "<main>" +
      body +
      "</main>" +
      (student ? mobileNav([0, 1, 0, 2, 3][i] || 0) : "") +
      modal,
  );
  group[name] = role;
}
function staff(name, i, t, d, body, admin = false, act = "") {
  let role = admin ? "Admin" : "Instructor";
  page(
    name,
    i,
    head(labels[role].split("|")[i] + " / " + role, t, d, act) + body,
    role,
  );
}
const chip = (x) =>
  '<span class="chip ' +
  (["Draft", "Refunded", "Paused", "Premium"].includes(x)
    ? "violet"
    : x == "Flagged"
      ? "bad"
      : ["In review", "Scheduled", "Pending review"].includes(x)
        ? "gold"
        : "") +
  '">' +
  x +
  "</span>";
function table(title, s, extra = "") {
  let [keys, ...rows] = s.split(";");
  return card(
    (title ? "<h3>" + title + "</h3>" : "") +
      div(
        "scroll",
        "<table><thead><tr>" +
          keys
            .split("|")
            .map((x) => "<th>" + x + "</th>")
            .join("") +
          "</tr></thead><tbody>" +
          rows
            .map(
              (r) =>
                "<tr>" +
                r
                  .split("|")
                  .map(
                    (x) =>
                      "<td>" +
                      (x.startsWith("*") ? chip(x.slice(1)) : x) +
                      "</td>",
                  )
                  .join("") +
                "</tr>",
            )
            .join("") +
          "</tbody></table>",
      ) +
      extra,
    "data",
  );
}
const stats = (s) =>
  div(
    "stats",
    s
      .split(";")
      .map((x) => {
        let [t, v, d] = x.split("|");
        return card(k(t) + big(v) + "<b>" + d + "</b>");
      })
      .join(""),
  );
const chart = (dates, heights) =>
  div(
    "chart",
    dates
      .split("|")
      .map(
        (x, i) =>
          '<div><i style="height:' + heights[i] + 'px"></i>' + k(x) + "</div>",
      )
      .join(""),
  );
const info = (a, t, d, action, c = "") =>
  card(k(a) + h(t) + p(d) + gap(20) + action, "info " + c);
for (let [t, d, s] of [
  [
    "Users",
    "Manage student, instructor, and admin access.",
    "Name|Email|Role|Status;Lina Nassar|lina.nassar@example.com|Student|*Active;Maya Haddad|maya.haddad@example.com|Instructor|*Approved;Nadia Faris|nadia.faris@example.com|Instructor|" +
      b("Review", "Approval"),
  ],
  [
    "Courses",
    "Review the course catalog and publishing status.",
    "Course|Instructor|Enrollments|Status;Piano Foundations|Maya Haddad|186|*Published;Beatmaking 101|Noor Amin|142|*Published;Sight-reading Clinic|Maya Haddad|—|*Draft",
  ],
  [
    "Payments",
    "Review settlements and transaction records.",
    "Order|Learner|Method|Amount|Status;WT-1048|Lina Nassar|Stripe|$39.00|*Paid;WT-1047|Adam Malik|PayPal|$42.00|*Paid;WT-1039|Samira Khalil|Stripe|$24.00|*Refunded",
  ],
  [
    "Rewards",
    "Review points redemptions, challenges, and reward rules.",
    "Reward|Trigger|Benefit|Status;Course credit|Every 1,000 points|$5 off|*Active;Weekly practice|Practice 3 days|120 XP|*Active;First Note badge|Finish a lesson|Badge|*Active",
  ],
  [
    "Reports",
    "Track platform health and engagement across roles.",
    "Report|Period|Value|Status;Active learners|Last 30 days|4,821|*Available;Average completion|Last 30 days|71%|*Available;New instructors|December|12|*Available",
  ],
  [
    "Moderation",
    "Review flagged content and protect the learning community.",
    "Item|Reason|Date|Action;Review on Piano Foundations|Spam or promotion|Dec 17|" +
      b("Review", "Moderation item") +
      ";Review on Beatmaking 101|Off topic|Dec 16|*Flagged;Instructor profile edit|Reported content|Dec 15|*In review",
  ],
])
  staff(
    t == "Moderation" ? t : "Admin " + t.toLowerCase(),
    labels.Admin.split("|").indexOf(t),
    t,
    d,
    table(t + " overview", s) + gap(52) + b("Return to overview", "Admin"),
    true,
  );
for (let done of [false, true]) {
  staff(
    done ? "Admin updated" : "Admin",
    0,
    "Platform overview.",
    "Monitor learning activity, instructor approvals, payments, and safety.",
    stats(
      "Active users|4,821|↑ 9% vs. last month;Instructor applications|" +
        (done ? "6|1 approved just now" : "7|3 submitted this week") +
        ";Net sales|$12,480|↑ 12% vs. last month;Open flags|4|2 need attention today",
    ) +
      split(
        card(
          k("Past 6 weeks") +
            h("Net course revenue") +
            chart(
              "Nov 12|Nov 19|Nov 26|Dec 03|Dec 10|Dec 17",
              [37, 63, 58, 88, 78, 116],
            ),
        ),
        card(
          k("Operations queue") +
            h("Needs review") +
            p(
              "Nadia Faris · " +
                (done ? "application approved" : "instructor application"),
            ) +
            gap(12) +
            (done
              ? b("View approved record", "Approved")
              : b("Review application ↗", "Approval")) +
            gap(10) +
            p("4 flagged course reviews") +
            gap(12) +
            b("Open moderation", "Moderation"),
        ),
        "dashboard",
      ) +
      gap(22) +
      table(
        "Recent transactions",
        "Order|Course|Amount|Method|Status;WT-1048|Piano Foundations|$39.00|Stripe|*Paid;WT-1047|Beatmaking 101|$42.00|PayPal|*Paid",
      ),
    true,
    go("Review approvals →", "Approval"),
  );
  staff(
    done ? "Approved" : "Approval",
    2,
    done ? "Instructor approved." : "Review instructor application",
    "APP-0248  /  Submitted Dec 17, 2026",
    split(
      card(
        chip(done ? "Approved" : "Pending review") +
          gap(14) +
          big("Nadia Faris") +
          p("Classical piano instructor · 8 years teaching experience") +
          gap(26) +
          field("Email", "nadia.faris@example.com") +
          field("Certification", "Music Education diploma / reviewed") +
          gap(10) +
          (done
            ? go("Back to platform overview", "Admin updated")
            : row(
                go("Approve instructor →", "Approved"),
                b("Request more information", "Follow-up requested"),
              )) +
          gap(18),
      ),
      info(
        "Instructor trust",
        "Application checks",
        "Identity, credentials, and teaching sample",
        chip("Checks complete"),
      ),
    ),
    true,
  );
  staff(
    done ? "Moderation resolved" : "Moderation item",
    7,
    done ? "Review removed." : "Review flagged content",
    "Report #MOD-0062 / Piano Foundations",
    info(
      done ? "Removed" : "Flagged review",
      done ? "Resolved · promotional spam" : "Reported for promotional spam",
      done
        ? "The review is no longer visible to students."
        : "“Get my course notes at a discount—message me for the link.”",
      done
        ? go("Back to moderation", "Moderation")
        : go("Remove review →", "Moderation resolved"),
      "medium",
    ),
    true,
  );
}
staff(
  "Follow-up requested",
  2,
  "Follow-up requested.",
  "APP-0248 remains pending until Nadia submits additional information.",
  info(
    "Pending response",
    "Nadia Faris",
    "The application is still in the review queue.",
    go("Return to approval", "Approval"),
    "medium",
  ),
  true,
);
staff(
  "Instructor",
  0,
  "Your teaching studio.",
  "Good evening, Maya. Here’s how your courses are performing.",
  stats(
    "Active learners|284|↑ 18% vs. last month;Course completion|71%|↑ 6 percentage points;Average rating|4.9|86 verified reviews;Upcoming workshops|2|Next: Saturday, 6 PM",
  ) +
    split(
      card(
        k("Last 7 days") +
          h("Course enrollments") +
          chart("Fri|Sat|Sun|Mon|Tue|Wed|Thu", [39, 66, 52, 74, 87, 70, 111]),
      ),
      card(
        k("Upcoming event") +
          h("Live Piano Lab") +
          p("Dec 19 · 6:00 PM · Google Meet") +
          p("18 / 30 seats reserved") +
          gap() +
          go("Manage event", "Instructor events") +
          gap(12) +
          b("Open event details", "Event details"),
      ),
      "dashboard",
    ) +
    gap(22) +
    table(
      "Your courses",
      "Course|Enrolled|Completion|Status;Piano Foundations|186|74%|*Published;Sight-reading for Beginners|98|65%|*Published",
    ),
  false,
  go("Edit a course →", "Course editor"),
);
staff(
  "Instructor analytics",
  6,
  "Measure the learning.",
  "Enrollment, completion, and student outcomes for the last 30 days.",
  stats(
    "New enrollments|84|↑ 12%;Active learners|284|↑ 18%;Pass rate|86%|↑ 4 pts;Watch hours|312|↑ 27 h",
  ) +
    card(
      h("Enrollments over time") +
        gap(44) +
        chart("Nov 19|Nov 26|Dec 03|Dec 10|Dec 17", [45, 72, 59, 91, 118]) +
        gap(10) +
        b("View student performance", "Instructor students"),
      "medium",
    ),
);
staff(
  "Instructor students",
  4,
  "Your students",
  "Track participation and learning progress across your courses.",
  table(
    "Your students",
    "Learner|Course|Progress|Latest grade|Status;Lina Nassar|Piano Foundations|36%|100%|*Active;Samira Khalil|Piano Foundations|85%|93%|*Active;Adam Malik|Sight-reading|42%|82%|*Paused",
  ) +
    gap(40) +
    go("Open course analytics", "Instructor analytics"),
);
staff(
  "Instructor events",
  5,
  "Live workshops",
  "Plan sessions and review workshop registrations.",
  table(
    "Live workshops",
    "Event|Date / time|Location|Signups|Action;Live Piano Lab|Dec 19 · 6:00 PM|Google Meet|18 / 30|" +
      b("Open", "Event details") +
      ";Sight-reading clinic|Jan 9 · 5:00 PM|Google Meet|6 / 20|*Scheduled",
  ) +
    gap(80) +
    go("Create event →", "Create event"),
);
const fields = (s) =>
  s
    .split(";")
    .map((x) => field(...x.split("|")))
    .join("");
const editor = (s, action) => card(fields(s) + gap(16) + action, "editor");
staff(
  "Create event",
  5,
  "Schedule a workshop",
  "Set a time, workshop capacity, and a link for attendees.",
  editor(
    "Title|Piano warm-up club;Date & time|January 16, 2027 / 5:00 PM AST;Google Meet|meet.google.com / demo link;Capacity|30 attendees",
    go("Return to events", "Instructor events"),
  ),
);
const save = go("Save and return", "Course saved"),
  question = "In 4/4 time, what gets one beat?",
  quiz = "Rhythm & timing check";
staff(
  "Lesson editor",
  2,
  "Edit lesson",
  "Edit lesson details, preview access, and the practice resource.",
  editor(
    "Lesson title|Left-hand independence;Video|left-hand-independence.mp4 · 14:00;Lesson resource|Left-hand practice sheet;Lesson access|Premium  /  enrolled students",
    save,
  ),
);
for (let done of [false, true]) {
  staff(
    done ? "Generated quiz" : "Quiz editor",
    3,
    quiz,
    "Create questions manually or generate a draft from your lesson.",
    editor(
      "Quiz title|" +
        quiz +
        ";Passing score|70%;Question|" +
        (done
          ? question + ";Correct answer|Quarter note"
          : "How many quarter-note beats are in a bar of 4/4?;Correct answer|Four beats"),
      done
        ? go("Review as a student ↗", "Quiz")
        : row(save, b("✦ Generate draft with AI", "Generated quiz")),
    ),
  );
  let edit = b("Edit", "Lesson editor");
  staff(
    done ? "Course saved" : "Course editor",
    1,
    "Piano Foundations",
    done
      ? "Course draft saved. This is your preview of the updated course."
      : "Manage course content, free previews, and premium lessons.",
    split(
      table(
        "Curriculum",
        "Lesson|Length|Access|Action;Meet the keys|8 min|*Free|" +
          edit +
          ";Your first five notes|11 min|*Free|" +
          edit +
          ";Left-hand independence|14 min|*Premium|" +
          edit,
        b("Add lesson", "Lesson editor"),
      ),
      info(
        "Published course",
        "Course details",
        "Beginner / Piano / $39.00",
        b("Preview student course", "Course"),
      ) +
        gap() +
        info(
          "Assessment",
          "Rhythm & timing",
          "3 questions / 70% passing score",
          b("Open quiz editor", "Quiz editor"),
        ),
    ),
    false,
    go(
      done ? "✓ Draft saved" : "Save draft",
      done ? "Course editor" : "Course saved",
    ),
  );
}
function auth(n, a, t, d, s, top = 100, j = false) {
  pages[n] = div(
    "auth" + (j ? " junior" : ""),
    div(
      "poster",
      logo +
        k("The music learning studio") +
        div(
          "slogan",
          j
            ? "Ready to<br>make noise?"
            : "Learn it.<br>Play it.<br>Make it yours.",
        ) +
        div("record", "") +
        k("01 / Your next sound"),
    ) +
      '<main style="--top:' +
      top +
      'px">' +
      head(a, t, d) +
      s +
      "</main>" +
      theme,
  );
  group[n] = "Account & onboarding";
}
const back = b("Back to sign in", "Sign in"),
  email = field("Email address", "lina.nassar@example.com"),
  pw = field("Password", "demo-example");
auth(
  "Sign in",
  "Welcome back / 01",
  "Find your next sound.",
  "Sign in to pick up where you left off.",
  email +
    pw +
    b("Reset password", "Reset password") +
    gap(22) +
    row(go("Sign in as Lina →", "Studio"), b("Create an account", "Register")) +
    gap(22) +
    "<hr>" +
    k("Explore a demo workspace") +
    gap(14) +
    row(
      b("Student", "Studio"),
      b("Instructor", "Instructor"),
      b("Admin", "Admin"),
      b("Mobile studio", "Studio mobile"),
    ),
  140,
);
auth(
  "Reset password",
  "Account recovery",
  "Reset your password.",
  "Enter the email address associated with your account.",
  email + gap(8) + go("Send reset link →", "Reset sent") + gap(30) + back,
  162,
);
auth(
  "Reset sent",
  "Account recovery",
  "Check your inbox.",
  "If an account exists, a reset link has been sent.",
  go("Back to sign in", "Sign in"),
  162,
);
for (let teacher of [false, true])
  auth(
    teacher ? "Register instructor" : "Register",
    "New account",
    teacher ? "Teach on WATTAR." : "Start your music journey.",
    teacher
      ? "Apply to publish courses and lead live sessions."
      : "Choose your role and create your WATTAR profile.",
    row(
      b("Student", "Register", !teacher),
      b("Instructor", "Register instructor", teacher),
    ) +
      gap() +
      field("Display name", teacher ? "Nadia Faris" : "Lina Nassar") +
      (teacher ? field("Email address", "nadia.faris@example.com") : email) +
      pw +
      (teacher
        ? field("Teaching specialty", "Classical piano / 8 years teaching")
        : "") +
      gap(10) +
      (teacher
        ? go("Submit for approval →", "Instructor pending")
        : go("Create student account →", "Onboarding")) +
      gap() +
      back,
    112,
  );
auth(
  "Instructor pending",
  "Application received",
  "You’re in the queue.",
  "Your instructor application is awaiting a WATTAR admin review.",
  card(
    k("Pending review  /  APP-0248") +
      h("Nadia Faris") +
      p("Classical piano · submitted Dec 17, 2026"),
  ) +
    gap(34) +
    go("Back to sign in", "Sign in"),
  168,
);
const step = " / Your music profile";
for (let [i, x] of ["Junior", "Teen", "Adult"].entries()) {
  let j = !i,
    age = (second) =>
      k("Age group") +
      gap(12) +
      row(
        ...["5–12", "13–18", "19+"].map((v, m) =>
          b(
            v,
            second
              ? ["Junior", "Teen", "Adult"][m] + " preferences"
              : ["Onboarding junior", "Onboarding teen", "Onboarding"][m],
            m == i,
          ),
        ),
      );
  auth(
    ["Onboarding junior", "Onboarding teen", "Onboarding"][i],
    "Step 01" + step,
    j ? "Let’s play!" : "Make it sound like you.",
    "We’ll tailor the way WATTAR looks and what it recommends.",
    age(false) +
      gap(42) +
      card(
        h(
          [
            "♫ Colorful quests",
            "Make practice your own.",
            "A studio that fits you.",
          ][i],
        ) +
          p(
            j
              ? "Short challenges, big rewards, and playful practice."
              : "Personalized courses, goals, and practice reminders.",
          ) +
          gap(20),
        j ? "purple" : "",
      ) +
      gap(40) +
      row(
        go("Continue →", x + " preferences"),
        b("Back to registration", "Register"),
      ),
    98,
    j,
  );
  let choice = (t, f, ...xs) =>
    gap(25) +
    k(t) +
    gap(10) +
    row(
      go("✓ " + f, x + " preferences"),
      ...xs.map((v) =>
        b(
          v,
          (v == "Drums" ? "Drum" : v == "Build confidence" ? "Confidence" : v) +
            " preferences",
        ),
      ),
    );
  auth(
    x + " preferences",
    "Step 02" + step,
    j ? "Pick your first quest!" : "Build your practice plan.",
    "Choose what you want to learn and how you’d like to practice.",
    age(true) +
      choice("Instruments", "Piano", "Guitar", "Drums") +
      choice("Interests", j ? "Game music" : "Pop", "Classical") +
      choice("Current skill", "Beginner", "Intermediate") +
      choice(
        "Practice goal",
        j ? "Play my first song" : "Learn a full song",
        "Build confidence",
      ) +
      gap(54) +
      (j
        ? go("Start my first quest →", "Junior studio")
        : go("Enter my studio →", "Studio")),
    98,
    j,
  );
}
for (let [x, y] of Object.entries({
  Guitar: "Acoustic guitar",
  Drum: "Drum kit",
  Classical: "Classical repertoire",
  Intermediate: "Intermediate",
  Confidence: "Build confidence",
}))
  auth(
    x + " preferences",
    "Step 02" + step,
    "Set your next direction.",
    "Here’s how WATTAR will tailor your starting point.",
    card(k("Selected preference") + h("✓ " + y) + gap(12)) +
      gap(40) +
      row(
        go("Enter my studio →", "Studio"),
        b("Back to preferences", "Adult preferences"),
      ),
    118,
  );
auth(
  "Junior studio",
  "Level 01 / First quest",
  "Hey, Lina!<br>Let’s play a note.",
  "Your first quest: discover middle C and earn 50 points.",
  card(
    k("♫ +50 points") +
      gap(16) +
      h("The middle C quest") +
      gap() +
      go("Play the piano →", "Practice") +
      gap(16),
    "purple",
  ) +
    gap(30) +
    b("Adult studio demo", "Studio"),
  166,
  true,
);
const courses = [
  [
    "Course",
    "Piano",
    "Piano Foundations",
    "Maya Haddad",
    12,
    4.9,
    "Meet the keys|Your first five notes|Left-hand independence",
  ],
  [
    "Guitar course",
    "Guitar",
    "Acoustic Guitar Essentials",
    "Omar Saleh",
    18,
    4.8,
    "Hold and tune your guitar|Your first two chords|Strumming in four",
  ],
  [
    "Beatmaking course",
    "Production",
    "Beatmaking 101",
    "Noor Amin",
    14,
    4.9,
    "Meet the sampler|Build a kick and snare loop|Add swing to the groove",
  ],
  [
    "Piano chords",
    "Piano",
    "Piano Chords & Voicings",
    "Hana Karim",
    9,
    4.8,
    "Meet the keys|Your first five notes|Left-hand independence",
  ],
];
const art = (type = "Piano", tag = false, content = "") =>
  div(
    "art " + type,
    div("pattern", type == "Production" ? "<i></i>".repeat(13) : "") +
      (tag ? k(type) : "") +
      content,
  );
const courseCards = (ids, compact = false) =>
  div(
    "courses" + (compact ? " compact" : ""),
    ids
      .map((i) => {
        let [n, type, t, name, count, r] = courses[i];
        return link(
          art(type, compact) +
            div(
              "caption",
              "<strong>" +
                t +
                "</strong>" +
                p(
                  name +
                    (compact
                      ? ""
                      : " · " + (i == 3 ? "Intermediate" : "Beginner")),
                ) +
                k("★ " + r + " · " + count + " lessons") +
                (compact ? "" : '<span class="btn">View course ↗</span>'),
            ),
          n,
          "course " + type + (i == 3 ? " extra" : ""),
        );
      })
      .join(""),
  );
const hero = div(
  "hero lime",
  k("◉ On repeat  /  Lesson 03") +
    "<h2>Find your<br>rhythm.</h2>Piano Foundations<span> · Left-hand independence</span>" +
    gap(16) +
    b("▶  Resume lesson", "Lesson") +
    div("record", "<b>╵╹│╹╵</b>"),
);
const studio =
  head(
    "Thursday, December 17  /  Your studio",
    "Good evening, Lina.",
    "A little practice goes a long way. Ready to play.",
    link("ϟ  7-day streak", "Rewards", "btn streak"),
  ) +
  div(
    "home",
    hero +
      card(
        k("Up next") +
          div("between", h("Your agenda") + b("See all ↗", "Agenda")) +
          gap(16) +
          div(
            "appointment",
            div("date", k("Dec") + "19") +
              "<div><b>Live Piano Lab</b>" +
              p("Sat · 6:00 PM / Google Meet") +
              b("View event ↗", "Event details") +
              "</div>",
          ) +
          "<hr>" +
          div(
            "appointment",
            k("20 Dec") +
              "<div><b>Weekly rhythm challenge</b>" +
              p("Sun · 4:30 PM / Practice Lab") +
              "</div>",
          ),
        "agenda",
      ) +
      div(
        "recommend",
        k("Made for your ears") +
          div(
            "between",
            h("Recommended for you") + b("Explore courses ↗", "Explore"),
          ) +
          courseCards([0, 1, 2], true),
      ) +
      card(
        k("✦ Wattar AI") +
          h("A note from<br>your coach.") +
          p(
            "Your timing is getting steadier.<br>Try 5 minutes of left-hand<br>practice at 72 BPM today.",
          ) +
          b("Open AI coach ↗", "Coach"),
        "purple tip",
      ) +
      card(
        div(
          "",
          k("Your practice mix") +
            h("Every note counts.") +
            p("3h 24m practiced this week"),
        ) +
          ["Piano", "Ear training", "Rhythm"]
            .map((x, i) => {
              let v = [72, 42, 58][i];
              return div(
                "",
                div("between", "<b>" + x + "</b>" + v + "%") + bar(v),
              );
            })
            .join(""),
        "mix",
      ),
  );
for (let n of ["Studio", "Studio light"]) page(n, 0, div("studio", studio));
for (let piano of [false, true])
  page(
    piano ? "Explore piano" : "Explore",
    1,
    head(
      "The course catalog",
      piano ? "Explore piano courses" : "Explore courses",
      "Find your next sound. Start with two free lessons on every course.",
    ) +
      div(
        "finder" + (piano ? " piano-filter" : ""),
        '⌕<input aria-label="Search courses" placeholder="Search by instrument, course, or instructor" value="' +
          (piano ? "Piano" : "") +
          '">' +
          (piano
            ? go("Clear", "Explore")
            : '<button class="primary" id="find">Search</button>'),
      ) +
      row(
        b("All courses", "Explore", !piano),
        b("Piano", "Explore piano", piano),
        ...["Guitar", "Production", "Beginner"].map(
          (x) => '<button data-filter="' + x + '">' + x + "</button>",
        ),
      ) +
      gap(32) +
      k(piano ? "2 piano courses" : "Popular this week") +
      gap(9) +
      courseCards([0, 1, 2, 3]) +
      (piano
        ? ""
        : gap(36) +
          card(
            div(
              "between",
              div(
                "",
                k("Try before you enroll") +
                  h("Start at the keys.") +
                  p(
                    "Play your first five notes with Maya in an eight-minute preview.",
                  ),
              ) + go("Open free lesson ↗", "Free lesson"),
            ),
            "purple",
          )),
  );
const line = (t, d, a, x) =>
  link(
    div("", "<strong>" + t + "</strong>" + p(d)) + "<b>" + a + "</b>",
    x,
    "line",
  );
function queue(i, lesson = false, paid = false) {
  return courses[i][6]
    .split("|")
    .map((t, m) =>
      line(
        "0" + (m + 1) + " " + t,
        [
          "Introduction · 8 min",
          "Guided practice · 11 min",
          "Technique · 14 min",
        ][m],
        m == 2
          ? paid
            ? "Now playing"
            : "Premium ◇"
          : lesson
            ? "Free ▶"
            : "Free preview ▶",
        ["Free lesson", "Free lesson 2", paid ? "Lesson" : "Checkout"][m],
      ),
    )
    .join("");
}
courses.forEach(([n, type, t, name, count, r], i) =>
  page(
    n,
    1,
    head(
      "Course / " + type,
      t,
      name +
        " · " +
        [
          "Beginner / 12 lessons / 2h 40m",
          "Beginner / Self-paced",
          "Beginner / Self-paced",
          "Intermediate / 9 lessons",
        ][i],
    ) +
      split(
        art(type) +
          gap(26) +
          k("The curriculum") +
          h("What you’ll learn") +
          queue(i),
        card(
          k("Full course access") +
            big("$39.00") +
            p("One-time purchase. Learn at your own pace.") +
            gap(20) +
            go(
              i ? "Preview demo checkout →" : "Unlock full course →",
              "Checkout",
            ) +
            gap(14) +
            b("Apply points discount", "Discount checkout") +
            "<hr>" +
            k("Student reviews") +
            h("★ 4.9") +
            gap(18) +
            p("“The practice cues make it easy to keep going.”") +
            k("Samira K. / Verified learner") +
            gap(28) +
            p("“Finally, a lesson I can fit into my day.”") +
            k("Adam M. / Verified learner") +
            gap(28) +
            b("Back to catalog", "Explore"),
          "price",
        ),
      ),
  ),
);
const practiceLink = b("Back to lesson", "Lesson"),
  home = b("Back to studio", "Studio");
for (let n of [
  "Free lesson",
  "Free lesson 2",
  "Free preview playing",
  "Lesson",
  "Lesson playing",
]) {
  let paid = n.startsWith("Lesson"),
    play = n.endsWith("playing"),
    i = paid ? 2 : n.endsWith("2") ? 1 : 0;
  page(
    n,
    2,
    head(
      (paid ? "Lesson 03" : "Free preview") + " / Piano Foundations",
      courses[0][6].split("|")[i],
      "Maya Haddad  /  " +
        [8, 11, 14][i] +
        " min  /  " +
        (paid ? "Technique" : "Preview lesson"),
    ) +
      split(
        art(
          "Piano",
          false,
          div(
            "player",
            k(play ? "Playing / Prototype state" : "Wattar Studio sessions") +
              go(
                play ? "Ⅱ Pause preview" : "▶ Play preview",
                paid
                  ? play
                    ? "Lesson"
                    : "Lesson playing"
                  : play
                    ? "Free lesson"
                    : "Free preview playing",
              ) +
              div(
                "",
                bar(play ? 41 : 18) + (play ? "05:42" : "02:28") + " / 14:00",
              ),
          ),
        ) +
          gap() +
          card(
            k("Practice material") +
              h("Take it to the keys.") +
              p(
                "Practice in 4/4 at 72 BPM. Keep each note even before increasing tempo.",
              ) +
              gap(16) +
              row(
                b("Practice in the lab ↗", "Practice"),
                paid
                  ? go("Take lesson quiz →", "Quiz")
                  : go("View full course", "Course"),
                b("Open practice notes", "Practice notes"),
              ),
          ),
        card(
          k("Lesson queue") +
            h("Piano Foundations") +
            queue(0, true, paid) +
            gap(18) +
            bar(paid ? 36 : 16) +
            k(paid ? "36% of course complete" : "2 free previews"),
          "queue",
        ),
      ),
  );
}
page(
  "Practice notes",
  2,
  head(
    "Lesson resource",
    "Left-hand practice sheet",
    "Piano Foundations / Maya Haddad",
  ) +
    card(
      k("8-minute practice routine") +
        h("Play slowly enough to listen.") +
        [
          "Set the metronome to 72 BPM.",
          "Repeat C–E–G–E with the left hand (5–3–1–3).",
          "Keep your wrist loose. Try four even repetitions.",
          "Add your right hand only when your pulse is steady.",
        ]
          .map((x, i) => gap(20) + p("0" + (i + 1) + "  " + x))
          .join("") +
        gap(52) +
        row(practiceLink, go("Open practice lab", "Practice")),
      "notes",
    ),
);
for (let saved of [false, true])
  page(
    saved ? "Profile saved" : "Profile",
    -1,
    head(
      "Account / Student",
      "Your profile",
      saved
        ? "Your demo profile preferences were saved."
        : "Manage your profile and learning preferences.",
    ) +
      split(
        editor(
          "Display name|Lina Nassar;Email|lina.nassar@example.com;Age group / goal|19+ / Learn a full song;Preferred instruments|Piano, guitar",
          row(
            go(
              saved ? "✓ Preferences saved" : "Save preferences",
              "Profile saved",
            ),
            b("Update onboarding choices", "Onboarding"),
          ),
        ),
        card(
          k("Account actions") +
            gap(20) +
            b("Payment history ↗", "History") +
            gap(16) +
            "<button data-theme-toggle>Switch theme</button>" +
            gap(16) +
            b("Sign out", "Sign in") +
            gap(14),
        ),
        "billing",
      ),
  );
for (let mode of ["", "PayPal ", "Discount "]) {
  let pp = mode == "PayPal ",
    discount = mode == "Discount ",
    amount = discount ? "$34.00" : "$39.00",
    method = pp ? "PayPal" : "Stripe •••• 4242",
    payment = mode ? mode + "confirmed" : "Order confirmed",
    history = mode ? mode + "history" : "History";
  page(
    mode ? mode + "checkout" : "Checkout",
    1,
    head(
      "Enrollment / Secure checkout",
      "Unlock Piano Foundations",
      "Preview checkout. No money will be charged.",
    ) +
      split(
        card(
          k("Payment method") +
            gap(14) +
            row(
              b("Card · Stripe", "Checkout", !pp),
              b("PayPal", "PayPal checkout", pp),
            ) +
            gap(36) +
            div(
              "payment",
              pp
                ? field("PayPal account", "lina.nassar@example.com") +
                    p(
                      "This demo shows a PayPal confirmation without opening a wallet.",
                    )
                : fields(
                    "Name on card|Lina Nassar;Test card number|4242 4242 4242 4242",
                  ) +
                    split(
                      field("Expiry", "12 / 29"),
                      field("CVC", "123"),
                      "equal",
                    ),
            ) +
            go("Confirm demo payment · " + amount + " →", payment) +
            gap() +
            b("Back to course", "Course") +
            gap(8),
        ),
        card(
          k("Order summary") +
            h("Piano Foundations") +
            p("Lifetime access · 12 lessons · Maya Haddad") +
            "<hr>" +
            div("between", p("Subtotal") + p("$39.00")) +
            div(
              "between",
              p(discount ? "1,000 points applied" : "Rewards discount") +
                p(discount ? "−$5.00" : "$0.00"),
            ) +
            div("between", h("Total") + h(amount)) +
            gap(16) +
            (discount
              ? b("Remove discount", "Checkout")
              : b("Apply 1,000 points", "Discount checkout")) +
            gap(12),
        ),
        "billing",
      ),
  );
  page(
    payment,
    2,
    head(
      "Demo payment successful",
      "You’re ready to play.",
      "Piano Foundations has been added to your learning.",
    ) +
      card(
        k("✓ Paid  /  Order WT-1048") +
          big(amount) +
          p(
            "Piano Foundations · " +
              (pp ? method : "Stripe test card •••• 4242") +
              " · Dec 17, 2026",
          ) +
          (discount
            ? p("1,000 points redeemed  /  1,340 points remaining")
            : "") +
          gap(discount ? 38 : 72) +
          row(
            go("Go to your lesson →", "Lesson"),
            b("View payment history", history),
          ),
        "receipt",
      ),
  );
  page(
    history,
    -1,
    head(
      "Account / Billing",
      "Payment history",
      "Review course purchases and see your receipts.",
    ) +
      table(
        "",
        "Order|Course|Date|Method|Total|Status;WT-1048|Piano Foundations|Dec 17, 2026|" +
          method +
          "|" +
          amount +
          "|*Paid;WT-0992|Rhythm Essentials|Nov 26, 2026|PayPal|$24.00|*Paid",
        gap(16) + b("Back to profile", "Profile"),
      ),
  );
}
const keys = (on) =>
  div(
    "keys",
    [..."CDEFGABC"]
      .map(
        (x, i) =>
          '<button data-note="' +
          [0, 2, 4, 5, 7, 9, 11, 12][i] +
          '" class="' +
          (!i && on ? "hit" : "") +
          '">' +
          x +
          "</button>",
      )
      .join("") +
      [1, 2, 4, 5, 6]
        .map(
          (x, i) =>
            '<button class="black" aria-label="' +
            "CDFGA"[i] +
            ' sharp" data-note="' +
            [1, 3, 6, 8, 10][i] +
            '" style="left:' +
            12.5 * x +
            '%"></button>',
        )
        .join(""),
  );
const wave =
  '<button class="wave" aria-label="Listen">' +
  [
    13, 40, 59, 66, 59, 43, 26, 14, 14, 19, 33, 45, 49, 40, 20, 32, 58, 74, 76,
    64, 43, 21, 21, 27, 22, 15, 26, 30, 22, 22, 45, 66, 77, 74, 56, 31, 20,
  ]
    .map((n) => '<i style="height:' + n + 'px"></i>')
    .join("") +
  "</button>";
let labs = [
    "Practice",
    "Guitar lab",
    "Drums lab",
    "Ear training",
    "Rhythm lab",
  ],
  names = ["Piano", "Guitar", "Drums", "Ear training", "Rhythm"];
for (let [index, n] of [
  ...labs,
  "Piano key pressed",
  "Guitar chord pressed",
  "Drum pad pressed",
  "Interval feedback",
  "Rhythm feedback",
  "Interval retry",
].entries()) {
  let retry = index == 10,
    i = retry ? 3 : index % 5,
    done = index >= 5,
    desc = [
      "Select C to try the key state.",
      "Place your fingers at the highlighted frets.",
      "Kick on 1 and 3, snare on 2 and 4.",
      "Listen, count in, and choose your answer.",
      "Listen, count in, and choose your answer.",
    ][i];
  let feedback = retry
    ? "Not quite. C to E is a major third. C to G spans a fifth."
    : [
        "",
        "Good placement. Keep the open strings ringing.",
        "Snare hit! Keep the backbeat on 2 and 4.",
        "Correct. C to G is a perfect fifth: seven semitones.",
        "On beat! Keep tapping on counts 2 and 4.",
      ][i];
  let instrument = [
    keys(done),
    div("frets", link("<i>1</i><i>2</i><i>3</i>", "Guitar chord pressed")),
    div(
      "pads",
      ["Kick", "Snare", "Hi-hat", "Clap"]
        .map((x, j) =>
          link(
            k("0" + (j + 1) + " / Drum pad") + h(x),
            "Drum pad pressed",
            !j || (j == 1 && done) ? "hit" : "",
          ),
        )
        .join(""),
    ),
    wave +
      row(
        go("Perfect fifth", "Interval feedback"),
        b("Major third", "Interval retry"),
      ),
    wave +
      row(
        go("Tap beat", "Rhythm feedback"),
        '<button id="count">Show count-in</button>',
      ),
  ][i];
  page(
    n,
    3,
    head(
      "WATTAR lab / Practice",
      "Make some noise.",
      "Try an instrument, train your ear, or find the beat.",
    ) +
      row(...names.map((x, j) => b(x, labs[j], j == i))) +
      gap() +
      card(
        div(
          "between",
          div(
            "",
            k(
              names[i] + " / " + (!i && done ? "Response" : "Guided practice"),
            ) +
              h(
                [
                  "C major · One octave",
                  "Your first G chord",
                  "Build a backbeat",
                  "Identify the interval",
                  "Tap on beats 2 and 4",
                ][i],
              ) +
              '<p id="cue">' +
              (!i && done
                ? "Nice! You found C. Repeat it on a steady pulse."
                : desc) +
              "</p>",
          ) +
            (done && i
              ? div(
                  "feedback " + (retry ? "bad" : ""),
                  k(retry ? "Try again" : "✓ Nice work") + feedback,
                )
              : ""),
        ) +
          instrument +
          div(
            "end",
            i && done
              ? b(retry ? "Try again ↻" : "Repeat exercise ↻", labs[i])
              : i == 1
                ? go("Try G chord →", "Guitar chord pressed")
                : "",
          ),
        "lab " + (!i ? "purple" : ""),
      ) +
      gap(30) +
      row(practiceLink, go("Test your skills →", "Quiz")),
  );
}
for (let retry of [false, true])
  page(
    retry ? "Try again" : "Quiz",
    2,
    head(
      "Assessment / Piano Foundations",
      quiz,
      "Question 3 of 3 / Your answers so far: 2 correct",
    ) +
      split(
        card(
          bar(95) +
            gap(16) +
            h(question) +
            p("Choose one answer to check your understanding.") +
            gap(20) +
            ["Half", "Quarter", "Whole", "Sixteenth"]
              .map((x, i) =>
                link(
                  "ABCD"[i] + "  " + x + " note",
                  i == 1
                    ? "Results"
                    : i == 0
                      ? "Try again"
                      : "try-again?answer=" + i,
                  "answer " + (!i && retry ? "bad" : ""),
                ),
              )
              .join("") +
            (retry
              ? gap() +
                div(
                  "error",
                  "Not quite. In 4/4, a half note lasts two beats. Try another answer.",
                )
              : ""),
          "quiz",
        ),
        card(
          k("Passing score") +
            big("70%") +
            p("Retakes are unlimited.") +
            gap(12) +
            b("Return to lesson", "Lesson") +
            gap(10),
        ),
        "test",
      ),
  );
page(
  "Results",
  2,
  head(
    "Assessment complete",
    "You’re right on beat.",
    quiz + " / Grade recorded to Piano Foundations",
  ) +
    card(
      k("Passed  /  3 of 3 correct") +
        big("100%") +
        p("Correct: A quarter note receives one beat in 4/4 time.") +
        p("Practice streak kept. +80 points earned.") +
        gap(38) +
        row(
          go("View earned certificate →", "Certificate"),
          b("Retake quiz", "Quiz"),
        ) +
        gap(20) +
        home,
      "result",
    ),
);
for (let v of [false, true])
  page(
    v ? "Verify" : "Certificate",
    2,
    (v
      ? head(
          "Public credential check",
          "Verify a certificate",
          "Look up an issued WATTAR credential by its unique ID.",
        )
      : head(
          "Assessments / Credentials",
          "Your certificate",
          "Keep a record of the skills you’ve demonstrated.",
        )) +
      card(
        "<b>" +
          (v ? "✓  VERIFIED CREDENTIAL" : "WATTAR  /  وتّر") +
          "</b>" +
          h(v ? "Credential is valid" : "Certificate of achievement") +
          big("Lina Nassar") +
          "<h3>Rhythm & Timing · Piano Foundations</h3><strong>Issued Dec 17, 2026  ·  ID WAT-26-0318</strong>" +
          gap(42) +
          (v
            ? go("View certificate", "Certificate")
            : b("Verify certificate ↗", "Verify")),
        "certificate " + (v ? "" : "lime"),
      ) +
      gap(34) +
      home,
  );
page(
  "Coach",
  6,
  head(
    "WATTAR AI / Your session",
    "A coach in your corner.",
    "Personal recommendations based on your recent lessons and practice.",
  ) +
    split(
      card(
        k("✦ WATTAR AI") +
          gap(12) +
          h("Let’s steady your left hand.") +
          p(
            "Based on Piano Foundations · lesson 03 and your last 3 practice sessions.",
          ) +
          gap(22) +
          [
            "Set your metronome to 72 BPM.",
            "Play C–E–G–E with your left hand for two minutes.",
            "Replay the exercise once, focusing on even note length.",
          ]
            .map((x, i) => div("answer", "0" + (i + 1) + "  " + x))
            .join("") +
          gap() +
          row(
            go("Start guided practice", "Practice"),
            b("Generate a practice quiz ✦", "Quiz"),
          ) +
          gap(40) +
          '<input aria-label="Ask your coach" placeholder="Suggested prompt: Quiz me on time signatures">',
        "purple coach",
      ),
      card(
        k("Your learning signals") +
          h("Practice insights") +
          gap(22) +
          p("Timing consistency  ·  82% ↑ 8 pts") +
          bar(82) +
          gap(26) +
          p("Left-hand accuracy  ·  68% ↑ 4 pts") +
          bar(68) +
          gap(32) +
          p("Next recommendation: Rhythm basics") +
          b("Open rhythm lab ↗", "Rhythm lab"),
      ),
    ),
);
page(
  "Rewards",
  5,
  head(
    "Level 04 / In the groove",
    "Play. Progress. Repeat.",
    "Turn real practice into points, badges, and course discounts.",
  ) +
    split(
      card(
        k("Available points") +
          big("2,340") +
          "<b>Redeem every 1,000 points for $5 off a course.</b>" +
          gap() +
          b("Apply 1,000 points →", "Discount checkout"),
        "lime points",
      ),
      card(
        k("Streak  /  Week 51") +
          h("7 days in a row") +
          div("days", [..."MTWTFSS"].map((x) => "<b>" + x + "</b>").join("")) +
          gap(26) +
          bar(67),
      ),
      "equal",
    ) +
    gap(36) +
    k("Missions & skill tree") +
    gap(14) +
    split(
      line(
        "Weekly mission: Practice three days",
        "3 / 3 days  ·  completed",
        "+120 XP",
        "Practice",
      ) +
        line(
          "Piano: Left-hand technique",
          "Level 2 of 4  ·  unlocked",
          "Practice ↗",
          "Practice",
        ) +
        line(
          "Theory: Rhythm and meter",
          "Next node  ·  pass a lesson quiz",
          "Take quiz ↗",
          "Quiz",
        ),
      card(
        h("Badges earned") +
          div(
            "badges",
            "<b><i>♫</i>First Note</b><b><i>ϟ</i>On a Roll</b><b><i>◴</i>Timekeeper</b>",
          ) +
          gap(44),
      ),
    ),
);
let calendar = card(
  h("December 2026") +
    div(
      "calendar",
      "Mon Tue Wed Thu Fri Sat Sun".split(" ").map(k).join("") +
        Array.from({ length: 35 }, (_, i) =>
          i == 19
            ? link("19<b>Piano Lab</b>", "Event details")
            : i == 20
              ? link("20<b>Rhythm</b>", "Rhythm lab")
              : "<div>" + (i && i < 32 ? i : "") + "</div>",
        ).join(""),
    ) +
    gap(),
);
let agenda =
  head(
    "December 2026",
    "Your agenda",
    "Keep your practice sessions, workshops, and live events in time.",
  ) +
  split(
    calendar,
    card(
      k("Live workshops") +
        h("Up next") +
        gap(28) +
        "<h3>Live Piano Lab</h3>" +
        p("Sat, Dec 19 · 6:00 PM · 45 min") +
        p("Maya Haddad / Google Meet") +
        gap() +
        go("View event ↗", "Event details") +
        gap(40) +
        k("Sunday, Dec 20") +
        "<h3>Rhythm challenge</h3>" +
        gap(12) +
        b("Open practice lab", "Rhythm lab"),
    ),
    "schedule",
  );
page("Agenda", 4, agenda);
let meet =
  '<button class="primary" title="Demo event">Open Google Meet ↗</button>';
for (let reg of [false, true])
  page(
    reg ? "Event registered" : "Event details",
    4,
    agenda,
    "Student",
    div(
      "overlay",
      card(
        div(
          "between",
          k(reg ? "✓ You’re registered" : "Live workshop / 12 spots left") +
            row(theme, b("×", "Agenda")),
        ) +
          big("Live Piano Lab") +
          p("Sat, Dec 19 · 6:00–6:45 PM AST") +
          p("Maya Haddad  /  Virtual on Google Meet") +
          gap() +
          "Bring a keyboard and try a guided left-hand warm-up.<br>We’ll end with questions and a short group play-through." +
          gap(46) +
          row(
            reg ? meet : go("Reserve your spot →", "Event registered"),
            b(reg ? "Done" : "Maybe later", "Agenda"),
          ),
        "dialog",
      ),
    ),
  );
function phone(n, i, a, t, d, s) {
  pages[n] = div(
    "phone",
    "<header>" +
      logo +
      theme +
      (i ? b("Studio", "Studio mobile") : "") +
      "</header><main>" +
      head(a, t, d) +
      s +
      "</main>" +
      mobileNav(i),
  );
  group[n] = "Mobile";
}
phone(
  "Studio mobile",
  0,
  "Thu, Dec 17 / Your studio",
  "Good evening, Lina.",
  "Ready to play?",
  hero.replace("lesson.html", "mobile-lesson.html") +
    gap() +
    k("Made for your ears") +
    div("between", h("Recommended") + b("Explore ↗", "Mobile explore")) +
    courseCards([0, 2], true).replace("course.html", "mobile-course.html") +
    gap(18) +
    card(
      k("Up next / Sat, Dec 19 · 6 PM") +
        "<h3>Live Piano Lab</h3>" +
        b("View event ↗", "Mobile agenda"),
    ) +
    gap(12) +
    link("✦ A note from your coach", "Coach", "card purple"),
);
phone(
  "Mobile explore",
  1,
  "Course catalog",
  "Explore courses",
  "Your next sound is one lesson away.",
  art() +
    gap(12) +
    h("Piano Foundations") +
    p("Maya Haddad  ·  12 lessons  ·  ★ 4.9") +
    gap(8) +
    go("View course →", "Mobile course") +
    gap(30) +
    art("Guitar") +
    gap(12) +
    h("Acoustic Guitar Essentials") +
    p("Omar Saleh  ·  18 lessons  ·  ★ 4.8") +
    gap(8) +
    b("Open guitar lab ↗", "Guitar lab"),
);
phone(
  "Mobile course",
  1,
  "Piano / Beginner",
  "Piano Foundations",
  "Maya Haddad  ·  ★ 4.9  ·  12 lessons",
  art() +
    gap(16) +
    "<h3>Start with two free lessons.</h3>" +
    queue(0) +
    gap(20) +
    go("Unlock full course · $39 →", "Checkout"),
);
phone(
  "Mobile lesson",
  0,
  "Lesson 03 / Piano",
  "Left-hand practice",
  "Piano Foundations  ·  14 min",
  art("Piano", false, div("center", b("▶ Open lesson player", "Lesson"))) +
    gap(20) +
    card(
      k("Practice cue") +
        "<h3>Start slow at 72 BPM.</h3>Repeat C–E–G–E with your left hand.<br>Listen for an even pulse." +
        gap(18) +
        go("Open mobile practice", "Mobile practice"),
      "purple",
    ) +
    gap() +
    b("Take the lesson quiz", "Quiz"),
);
phone(
  "Mobile practice",
  2,
  "WATTAR lab / Piano",
  "Try the keys.",
  "One octave in C major.",
  card(k("Middle C / Guided practice") + keys(true), "purple") +
    gap(36) +
    go("Open full practice lab", "Practice"),
);
phone(
  "Mobile agenda",
  3,
  "Saturday, December 19",
  "Your agenda",
  "Workshops and practice in one place.",
  card(
    k("Live workshop") +
      gap(10) +
      h("Live Piano Lab") +
      p("Dec 19 · 6:00 PM AST · 45 min") +
      p("Maya Haddad / Google Meet") +
      gap(14) +
      "A guided left-hand warm-up and Q&A." +
      gap() +
      go("Reserve a spot →", "Mobile event registered") +
      gap(10),
  ),
);
phone(
  "Mobile event registered",
  3,
  "✓ Registration confirmed",
  "You’re registered.",
  "Live Piano Lab / Sat, Dec 19 at 6:00 PM AST",
  gap() + meet + gap(26) + b("Back to agenda", "Mobile agenda"),
);
pages["Component kit"] =
  '<main class="kit">' +
  theme +
  head(
    "WATTAR / Local design system",
    "Studio essentials",
    "Reusable actions and status chips with editable labels.",
  ) +
  gap(20) +
  k("Actions") +
  gap(15) +
  row(go("Primary action", "Studio"), b("Secondary action", "Directory")) +
  gap(32) +
  k("Status") +
  gap(12) +
  row(...["Published", "Pending review", "Draft", "Flagged"].map(chip)) +
  "</main>";
group["Component kit"] = "Design system";
const missing = refs.filter((x) => !pages[x]);
console.log("Coverage", refs.length, Object.keys(pages).length, missing);
pages.Directory =
  '<main class="kit">' +
  theme +
  head(
    "WATTAR / Team reference",
    "Screen directory",
    "95 screens and states. Switch themes here or on any page. Select the WATTAR logo to return.",
  ) +
  row(
    go("Sign in", "Sign in"),
    b("Student", "Studio"),
    b("Instructor", "Instructor"),
    b("Admin", "Admin"),
    b("Components", "Component kit"),
  ) +
  [
    "Account & onboarding",
    "Student",
    "Mobile",
    "Instructor",
    "Admin",
    "Design system",
  ]
    .map(
      (g) =>
        gap(32) +
        h(g) +
        div(
          "directory",
          refs
            .filter((n) => group[n] == g)
            .map((n) => link(n + " ↗", n, "card"))
            .join(""),
        ),
    )
    .join("") +
  "</main>";
pages.Index = pages["Sign in"];
async function build() {
  for (let [n, s] of Object.entries(pages)) {
    for (let [, url] of s.matchAll(/href="([^"]+)"/g))
      if (
        !Object.keys(pages).some((x) => slug(x) + ".html" == url.split("?")[0])
      )
        throw Error(url);
    let html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WATTAR · ' +
      (n == "Index" ? "Sign in" : n) +
      '</title><script src="ar.js"></script><script src="ui.js"></script><script src="learner.js"></script><script src="experience.js"></script><link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="experience.css"><link rel="stylesheet" href="learner.css"></head><body>' +
      s +
      "</body></html>";
    fs.writeFileSync(
      out + slug(n) + ".html",
      await prettier.format(html.replaceAll(" & ", " &amp; "), {
        parser: "html",
        printWidth: 110,
        htmlWhitespaceSensitivity: "ignore",
      }),
    );
  }
}
build();


