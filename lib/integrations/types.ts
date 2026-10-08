export type IntegrationProvider = "mock" | "google-calendar" | "whatsapp" | "email";

export type AppointmentRequest = {
  businessId: string;
  leadId: string;
  name: string;
  contact: string;
  service: string;
  preferredTime: string;
  timezone: string;
};

export type AppointmentResult = {
  id: string;
  status: "CONFIRMED" | "PENDING";
  provider: IntegrationProvider;
  scheduledFor: string;
};

export type NotificationRequest = {
  businessId: string;
  recipient: string;
  subject: string;
  message: string;
  replyToMessageId?: string;
};

export interface CalendarProvider {
  bookAppointment(input: AppointmentRequest): Promise<AppointmentResult>;
}

export interface NotificationProvider {
  send(input: NotificationRequest): Promise<{ id: string; provider: IntegrationProvider }>;
}
