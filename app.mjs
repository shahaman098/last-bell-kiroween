import { CARDS, evaluateChoice } from "./logic.mjs";
import { FOG_SHIFT } from "./shifts.mjs";

const stationShift = { label: "Station shift", watches: [18, 20, 22], cards: CARDS };
const byId = (id) => document.getElementById(id);
const notices = byId("cards");
const result = byId("result");
const next = byId("next");
const guard = byId("guard");
const otherShift = byId("other-shift");
let shift = stationShift;
let choices = [];
let watch = 0;
let correctFirst = 0;
let attempted = false;
let resolved = false;

function cardButton(card) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.card = card.id;
  const issuer = document.createElement("strong");
  issuer.textContent = card.issuer;
  const details = document.createElement("span");
  const kind = card.kind[0].toUpperCase() + card.kind.slice(1);
  const expiry = card.until === 24 ? "midnight" : `${card.until}:00`;
  details.textContent = `${kind} · From ${card.from}:00 · Expires at ${expiry}`;
  const destination = document.createElement("span");
  destination.textContent = card.slot;
  const description = document.createElement("span");
  description.textContent = card.body;
  button.append(issuer, details, destination, description);
  button.addEventListener("click", () => choose(card.id));
  return button;
}

guard.dataset.card = "guard";
guard.addEventListener("click", () => choose("guard"));

function startShift(selected, focus = true) {
  shift = selected;
  watch = 0;
  correctFirst = 0;
  const buttons = shift.cards.map(cardButton);
  choices = [...buttons, guard];
  notices.replaceChildren(...buttons);
  byId("shift-name").textContent = shift.label;
  otherShift.textContent = shift === FOG_SHIFT ? "Play station shift" : "Play fog shift";
  byId("summary").hidden = true;
  byId("shift").hidden = false;
  showWatch(focus);
}

function showWatch(focus = false) {
  attempted = false;
  resolved = false;
  const { watches } = shift;
  const hour = `${watches[watch]}:00`;
  const heading = byId("watch-title");
  heading.textContent = `Watch ${watch + 1} of ${watches.length}`;
  byId("hour").dateTime = hour;
  byId("hour").textContent = hour;
  for (const button of choices) {
    button.disabled = false;
    delete button.dataset.selected;
  }
  result.textContent = "Choose a notice or ask the guard.";
  result.dataset.state = "waiting";
  next.hidden = true;
  next.textContent = watch === watches.length - 1 ? "Finish shift" : "Next watch";
  if (focus) heading.focus();
}

function choose(id) {
  if (resolved) return;
  const outcome = evaluateChoice(shift.watches[watch], id, shift.cards);
  result.textContent = outcome.feedback;
  result.dataset.state = outcome.status;
  if (outcome.correct) {
    if (!attempted) correctFirst += 1;
    resolved = true;
    for (const button of choices) {
      button.dataset.selected = String(button.dataset.card === id);
      button.disabled = true;
    }
    next.hidden = false;
    next.focus();
  } else {
    result.scrollIntoView({ block: "nearest" });
  }
  attempted = true;
}

next.addEventListener("click", () => {
  watch += 1;
  if (watch < shift.watches.length) {
    showWatch(true);
    return;
  }
  byId("shift").hidden = true;
  byId("summary").hidden = false;
  byId("score").textContent = `${correctFirst} of ${shift.watches.length} boarding calls correct on the first try.`;
  byId("summary-title").focus();
});

byId("again").addEventListener("click", () => startShift(shift));
otherShift.addEventListener("click", () => startShift(shift === FOG_SHIFT ? stationShift : FOG_SHIFT));

startShift(stationShift, false);
