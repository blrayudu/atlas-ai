import { mockCalendarProvider, mockNotificationProvider } from "@/lib/integrations/mock";
import type { AppointmentRequest, AppointmentResult, NotificationRequest } from "@/lib/integrations/types";

export async function bookAppointment(input: AppointmentRequest): Promise<AppointmentResult> {
  return mockCalendarProvider.bookAppointment(input);
}

export async function notifyBusiness(input: NotificationRequest) {
  return mockNotificationProvider.send(input);
}
