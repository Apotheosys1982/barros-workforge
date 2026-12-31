import { patterns } from "./prompt-patterns.js";
import { lessonCopy } from "./lesson-copy.js";
import { macroLessons } from "./macro-lessons.js";
import { articles, books, workGuide } from "./books.js";
import { esc as e } from "./board.js";
import { sales, baseSales, salesPrompt, follow } from "./output.js";
import { ordersHTML } from "./orders.js";

const guide = workGuide.sections.flatMap((s) => s.content.filter((x) => x.id));
const save = (name, text, label) =>
  `<button type="button" data-shelf-export="${e(name)}" data-shelf-content="${e(text)}">${e(label)}</button>`;
const byId = (id) => articles.find((a) => a.id === id);
const prompt = (a) => a.workedExample.fullCopyReadyPrompt;
const pair = (a) =>
  [
    a.title,
    ...(macroLessons[a.id] ? lessonCopy(a.id) : []),
    prompt(a),
    "Example result",
    a.workedExample.expectedOutput,
  ].join("\n\n");
export function promptShelf() {
  return `<article class="chapter practice-guide"><a href="#chat">← Your workspace</a>
    <h1>Prompt Library</h1>
    <p class="lead-skill">Choose a starting point. Replace the example facts with details you can share. Paste the request into your chosen assistant, then tell it what to keep or change.</p>
    <p>Use Edit template to work directly on a copy. Adapt in chat starts an unsent request in the matching lesson. Add the details you want to use, then send it to the guide. For code or connected tools, use an agent that has the right access and inspect the result separately.</p>
    ${patterns
      .map((pattern) => {
        const { title, key: id } = pattern;
        const a = byId(pattern.id);
        const text = pattern.example;
        return `<section><h2>${e(title)}</h2><p>${e(pattern.purpose)}</p>
      <blockquote style="white-space:pre-wrap" id="prompt-${id}">${e(text)}</blockquote>
      <button type="button" data-copy="prompt-${id}">Copy prompt</button>
      ${save(id + ".txt", text, "Save prompt")}
      <p>${e(pattern.reasoning)}</p><p>${e(pattern.check)}</p>
      <h3>Try a revision</h3>
      <blockquote id="revise-${id}">${e(pattern.revision)}</blockquote>
      <button type="button" data-copy="revise-${id}">Copy follow-up</button>
      <h3>Adapt it to your work</h3>
      <blockquote id="template-${id}">${e(pattern.template)}</blockquote>
      <button type="button" data-copy="template-${id}">Copy template</button>
      ${save(id + "-template.txt", pattern.template, "Save template")}
      <button type="button" data-customize="${e(id)}">Edit template</button>
      <button type="button" data-style-chat="${e(id)}">Adapt in chat</button>
      ${id === "WF-M04" ? "<p>Type the short Shortcut to insert the whole Phrase. Add today’s details in your own words. The full lesson includes both fields, the expanded draft and a worked answer.</p>" : ""}
      <p><a href="#${a.id}">${e(a.title)} ↗</a></p></section>`;
      })
      .join("")}</article>`;
}

export function resourceShelf() {
  return `<article class="chapter practice-guide"><a href="#chat">← Your workspace</a>
  <h1>Resources</h1>
  <p class="lead-skill">Take a worked example into another conversation or open a working file in your browser. These downloads contain public teaching examples only.</p>
  <h2>A portable project</h2>
  <p>Start with the role instructions. Use the handoff to produce a draft, compare it with the guide, then use the independent review request. Replace the example restart note with your own decisions before opening a new chat.</p>
  <p><a href="#method">Follow the worked example ↗</a></p>
  ${guide.map((x) => save(x.id + ".txt", x.text, { "method-role": "Role instructions", "method-challenge": "Review request", "guide-order": "Writing handoff", "guide-output": "Two-line guide", "method-resume": "Restart note" }[x.id] || x.id)).join(" ")}
  <h2>Browser dashboards</h2>
  <p>Open each HTML file in a browser. In the sales example, sorting should preserve the $500 total. Give the coding agent the April revision and check for $600 across four months.</p>
  ${save("sales.html", sales(baseSales).html, "Sales dashboard · HTML")}
  ${save("sales-brief.txt", salesPrompt + "\n\nFollow-up\n" + follow, "Sales brief and revision")}
  <p>In the orders example, changing the billed quantity on A from 100 to 10 should bring the $2,250 difference to zero.</p>
  ${save("orders.html", ordersHTML(), "Orders dashboard · HTML")}
  <p><a href="#B04-01">Build the dashboard with AI ↗</a></p>
  <h2>Textbook prompt packs</h2><p>Each plain text pack pairs the original requests with authored example results. Send just the request. Compare reasoning, assumptions and observable outcomes before reusing a reply.</p>
  ${books
    .map((b) => {
      const list = articles.filter((a) => a.book === b.id);
      return `<section><h3><a href="#${list[0].id}">${e(b.title)}</a></h3><p>${e(b.opening)}</p>${save(b.id + "-examples.txt", list.map(pair).join("\n\n————\n\n"), "Save " + b.title + " · TXT")}</section>`;
    })
    .join("")}</article>`;
}
