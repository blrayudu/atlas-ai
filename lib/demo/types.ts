export type DemoLeadStatus =
  | "NEW"
  | "QUALIFYING"
  | "QUALIFIED"
  | "HOT"
  | "BOOKED";

export type DemoLead = {
  id: string;
  name: string;
  contact: string;
  service: string;
  preferredTime: string;
  notes: string;
  status: DemoLeadStatus;
  score: number;
  createdAt: string;
};

export type DemoAppointment = {
  id: string;
  leadId: string;
  name: string;
  service: string;
  preferredTime: string;
  createdAt: string;
};

export type DemoConversation = {
  id: string;
  role: "assistant" | "user";
  content: string;
  createdAt: string;
};

export type DemoState = {
  lead?: DemoLead;
  appointment?: DemoAppointment;
};
