// Fog shift notices supplied by Kiro with consistency edits during integration.
export const FOG_SHIFT = {
  label: "Fog shift",
  watches: [19, 21, 23],
  cards: [
    {
      id: "fog-notice",
      issuer: "Stationmaster Quelby",
      kind: "notice",
      from: 19,
      until: 22,
      slot: "Platform 4 at 19:50",
      body: "All northbound services delayed by fog. Passengers wait behind the brass rail.",
    },

    {
      id: "fog-dispatch-A",
      issuer: "Controller Marnett",
      kind: "notice",
      from: 21,
      until: 24,
      slot: "Platform 2 at 21:25",
      body: "Wraithbound Express departs Platform 2 at 21:25. Wait beneath the iron canopy.",
    },
    {
      id: "fog-dispatch-B",
      issuer: "Deputy Comptroller Orvish",
      kind: "correction",
      from: 21,
      until: 24,
      slot: "Platform 6 at 21:25",
      body: "Wraithbound Express departs Platform 6 at 21:25. Use the east concourse.",
    },

    {
      id: "fog-clarification",
      issuer: "Night Superintendent Halvard",
      kind: "correction",
      from: 23,
      until: 24,
      slot: "Platform 6 at 23:40",
      body: "Both 21:00 dispatches are withdrawn. The Wraithbound Express is confirmed for Platform 6.",
    },

    {
      id: "fog-rumour",
      issuer: "Porter Kettick",
      kind: "rumour",
      from: 19,
      until: 24,
      slot: "Platform 9 at 21:25",
      body: "Kettick swears the driver told him the express vanishes into the fog and never arrives.",
    },
  ],
};
