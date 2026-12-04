// records.mjs — the record office. Renders the engine's reasoning for the
// chosen hour and deck: the ruling panel and every record's state.
// No dependencies.

import { CARDS, rulingAt, traceAt } from "./engine.mjs";
import { FOG_SHIFT } from "./shifts.mjs";

const byId = (id) => document.getElementById(id);
const slider = byId("hour-slider");
const hourLabel = byId("hour-label");
const ruling = byId("ruling");
const rows = byId("record-rows");
const prevButton = byId("prev-hour");
const nextButton = byId("next-hour");
const deckSelect = byId("deck");

const DECKS = {
  station: { label: "Station shift", records: CARDS },
  fog: { label: "Fog shift", records: FOG_SHIFT.cards },
};

const fmt = (hour) => `${hour}:00`;

function effectiveWindow(record) {
  const from = fmt(record.from);
  const until = record.until === 24 ? "midnight" : fmt(record.until);
  return `${from} to ${until}`;
}

const STATE_TEXT = {
  future: "not yet in force",
  expired: "expired",
  rumour: "rumour — no authority",
  active: "in force, superseded",
  controlling: "controlling",
};

function renderRow(record) {
  const tr = document.createElement("tr");
  tr.dataset.state = record.state;

  const issuer = document.createElement("th");
  issuer.scope = "row";
  issuer.textContent = record.issuer;

  const kind = document.createElement("td");
  kind.textContent = record.kind[0].toUpperCase() + record.kind.slice(1);

  const window = document.createElement("td");
  window.className = "window";
  window.textContent = effectiveWindow(record);

  const slot = document.createElement("td");
  slot.textContent = record.slot;

  const state = document.createElement("td");
  state.className = "state";
  state.dataset.state = record.state;
  state.textContent = STATE_TEXT[record.state] || record.state;

  tr.append(issuer, kind, window, slot, state);
  return tr;
}

function render() {
  const hour = Number(slider.value);
  const deck = DECKS[deckSelect.value] || DECKS.station;
  const label = fmt(hour);

  hourLabel.textContent = label;
  byId("ruling-hour").textContent = label;
  byId("table-hour").textContent = label;

  const { status, reason, explain } = rulingAt(hour, deck.records);
  ruling.dataset.status = status;
  byId("ruling-status").textContent = status;
  byId("ruling-explain").textContent = explain;
  byId("ruling-reason").textContent = reason;

  rows.replaceChildren(...traceAt(hour, deck.records).map(renderRow));

  prevButton.disabled = hour <= Number(slider.min);
  nextButton.disabled = hour >= Number(slider.max);
}

slider.addEventListener("input", render);
deckSelect.addEventListener("change", render);
prevButton.addEventListener("click", () => {
  slider.value = Number(slider.value) - 1;
  render();
  slider.focus();
});
nextButton.addEventListener("click", () => {
  slider.value = Number(slider.value) + 1;
  render();
  slider.focus();
});

render();
