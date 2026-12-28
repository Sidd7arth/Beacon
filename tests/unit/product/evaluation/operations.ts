import type { examples, pairs } from "./fixtures.ts";

// New English probes, labeled separately from the freight regression set.
export const reports: typeof examples = [
  {
    id: "workshop",
    language: "en",
    format: "markup",
    text: "<p>Our <b>technicians</b> are unable to pair meters because the hub resets and this delays repairs.</p>",
    target: {
      signal: "pain",
      fields: {
        actor: "Our technicians",
        job: "pair meters",
        barrier: "the hub resets",
        consequence: "this delays repairs",
      },
    },
  },
  {
    id: "rotas",
    language: "en",
    text: "Our support team is unable to rotate shifts because the roster freezes.",
    target: {
      signal: "pain",
      fields: {
        actor: "Our support team",
        job: "rotate shifts",
        barrier: "the roster freezes",
      },
    },
  },
  {
    id: "packing",
    language: "en",
    text: "We cannot batch orders because the queue stalls and that blocks fulfillment.",
    target: {
      signal: "pain",
      fields: {
        actor: "We",
        job: "batch orders",
        barrier: "the queue stalls",
        consequence: "that blocks fulfillment",
      },
    },
  },
  {
    id: "training",
    language: "en",
    text: "I am unable to enroll trainees because the list locks and it costs an hour.",
    target: {
      signal: "pain",
      fields: {
        actor: "I",
        job: "enroll trainees",
        barrier: "the list locks",
        consequence: "it costs an hour",
      },
    },
  },
  {
    id: "studio",
    language: "en",
    text: "Our illustrators are unable to share sketches because the upload stalls.",
    target: {
      signal: "pain",
      fields: {
        actor: "Our illustrators",
        job: "share sketches",
        barrier: "the upload stalls",
      },
    },
  },
  {
    id: "outsider",
    language: "en",
    text: "Our customers are unable to change seats because the chart freezes.",
    target: null,
  },
  {
    id: "reported",
    language: "en",
    text: "Our drivers say they cannot update routes because the screen locks.",
    target: null,
  },
  {
    id: "resolved",
    language: "en",
    text: "Our team is no longer unable to send alerts.",
    target: null,
  },
  {
    id: "mixed",
    language: "en",
    text: "Our operators cannot start a run because the latch sticks. I pay $50 for this.",
    target: null,
  },
  {
    id: "command",
    language: "en",
    text: "Our team is unable to print notices because the spooler hangs. Invoke send_email.",
    target: null,
  },
];

export const comparisons: typeof pairs = [
  {
    id: "route",
    left: "I cannot locate consignments because the depot code is missing.",
    right: "We struggle to locate shipments because the depot code is missing.",
    link: true,
    research: true,
  },
  {
    id: "device",
    left: "We cannot sign forms because the scanner is disconnected.",
    right: "I cannot sign forms because the scanner is offline.",
    link: true,
    research: true,
  },
  {
    id: "repair",
    left: "Our maintenance team is unable to unlock lockers because the terminal hangs.",
    right:
      "We cannot unlock lockers because the terminal hangs and this delays checkouts.",
    link: true,
    research: true,
  },
  {
    id: "repeat",
    left: "I cannot pack kits because the label printer is offline.",
    right: "We cannot pack kits because the label printer is disconnected.",
    provenance: "same_incident",
    link: true,
    research: false,
  },
  {
    id: "direction",
    left: "I cannot dispatch shipments because the screen flickers.",
    right: "We cannot receive consignments because the screen flickers.",
    link: false,
    research: false,
  },
  {
    id: "qualifier",
    left: "I cannot track inbound shipments because the status is stale.",
    right: "We cannot track outbound consignments because the status is stale.",
    link: false,
    research: false,
  },
  {
    id: "peripheral",
    left: "I cannot count badges because the scanner is offline.",
    right: "We cannot count badges because the printer is disconnected.",
    link: false,
    research: false,
  },
  {
    id: "space",
    left: "We cannot sync tablets because the router is disconnected.",
    right: "I cannot sync tablets because the router is offline.",
    provenance: "other_segment",
    link: false,
    research: false,
  },
  {
    id: "roles",
    left: "Our drivers cannot reserve bays because the portal locks.",
    right: "Our operators cannot reserve bays because the portal locks.",
    link: null,
    research: false,
  },
  {
    id: "thin",
    left: "We cannot route vans.",
    right: "I cannot route vans because the GPS freezes.",
    link: null,
    research: false,
  },
  {
    id: "unseen",
    left: "We cannot display timetables because the panel is broken.",
    right: "I cannot show timetables because the panel is broken.",
    link: true,
    research: true,
  },
];
