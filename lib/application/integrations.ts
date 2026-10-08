import { getCalendarProvider, getNotificationProvider } from "@/lib/integrations/providers";
import type { AppointmentRequest, AppointmentResult, IntegrationProvider, NotificationRequest } from "@/lib/integrations/types";

export async function bookAppointment(input: AppointmentRequest, provider: IntegrationProvider = "mock"): Promise<AppointmentResult> {
  return getCalendarProvider(provider).bookAppointment(input);
}

export async function notifyBusiness(input: NotificationRequest, provider: IntegrationProvider = "mock") {
  return getNotificationProvider(provider).send(input);
}
