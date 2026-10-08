import type {
  AppointmentRequest,
  AppointmentResult,
  CalendarProvider,
  NotificationProvider,
  NotificationRequest,
} from "@/lib/integrations/types";

export const mockCalendarProvider: CalendarProvider = {
  async bookAppointment(input: AppointmentRequest): Promise<AppointmentResult> {
    return {
      id: `mock-appointment-${Date.now()}`,
      status: "CONFIRMED",
      provider: "mock",
      scheduledFor: input.preferredTime,
    };
  },
};

export const mockNotificationProvider: NotificationProvider = {
  async send(input: NotificationRequest) {
    return {
      id: `mock-notification-${Date.now()}`,
      provider: "mock" as const,
    };
  },
};
