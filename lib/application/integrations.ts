import { getCalendarProvider, getNotificationProvider } from "@/lib/integrations/providers";
import type { AppointmentRequest, AppointmentResult, IntegrationProvider, NotificationRequest } from "@/lib/integrations/types";

function getConfiguredCalendarProvider(): IntegrationProvider {
  const provider = process.env.ATLAS_CALENDAR_PROVIDER?.trim();
  return provider === "google-calendar" ? "google-calendar" : "mock";
}

function getConfiguredNotificationProvider(): IntegrationProvider {
  const provider = process.env.ATLAS_NOTIFICATION_PROVIDER?.trim();
  if (provider === "whatsapp") return "whatsapp";
  if (provider === "email") return "email";
  return "mock";
}

export async function bookAppointment(
  input: AppointmentRequest,
  provider: IntegrationProvider = getConfiguredCalendarProvider(),
): Promise<AppointmentResult> {
  return getCalendarProvider(provider).bookAppointment(input);
}

export async function notifyBusiness(
  input: NotificationRequest,
  provider: IntegrationProvider = getConfiguredNotificationProvider(),
) {
  return getNotificationProvider(provider).send(input);
}
