# WATTAR front end

Extract the entire folder. Open index.html for sign-in or directory.html to review all 95 designs. The WATTAR logo opens the directory. The mobile demo pages use a centered 390px layout on desktop. Standard pages adapt to the available width. Tables scroll inside their panels.

## Team workflow

- Use styles.css for shared tokens, component rules and breakpoints. Light is the default. The moon or sun button changes the data-theme attribute. The browser stores the preference when local storage is available. Serve the folder from one origin for reliable persistence across browsers.
- Use templates.cjs for shared HTML and page content. Run npm install and npm run build in this directory with Node.js to regenerate all HTML. This overwrites direct HTML edits. The generated HTML, CSS, ui.js and Inter font work independently of Node.
- Use component-kit.html to compare controls and status colors. Lime marks primary actions and achievements. Olive keeps labels readable on pale surfaces. Lavender identifies coaching and admin navigation. Mint, lilac and peach distinguish the instrument families.
- The bundled Inter font is distributed under the license in Inter-LICENSE.txt.

## Demo scope

Use sample values only. The UI links between static examples. Form edits, approvals, registration, payments, progress, grades and certificates have no backend. Checkout and lesson previews use the supplied piano example even when opened from other course pages. AI suggestions, player states, rhythm feedback and meeting actions are mockups. The quiz starts at the final question. Piano tones, interval playback, count-in and catalog filtering run locally. No private data or payment details are needed.

## Languages and age modes

Use the top language button and learning mode selector on any page. English, light appearance and advanced layout are initial defaults. Age selection during onboarding chooses Kids (5–12), Intermediate (13–18), or Advanced (19+). Age 18 belongs to Intermediate. Opening an age-specific onboarding, preferences or junior studio example selects its matching mode. The selector allows a manual override. The browser stores a mode name, language and theme, without a birth date.


Kids mode replaces checkout and billing with free courses. Mode selection is a visual demo only. Enforce age eligibility and access on a server before accepting payments. Course progress, one beat and a practice note use local browser storage shared by demo users.
