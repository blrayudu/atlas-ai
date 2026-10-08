import { mockCalendarProvider, mockNotificationProvider } from "@/lib/integrations/mock";
import { whatsappProvider } from "@/lib/integrations/whatsapp";
import { googleCalendarProvider } from "@/lib/integrations/google-calendar";
import { resendEmailProvider } from "@/lib/integrations/email";
import type { CalendarProvider, IntegrationProvider, NotificationProvider } from "@/lib/integrations/types";

export function getCalendarProvider(provider: IntegrationProvider = "mock"): CalendarProvider {
  if (provider === "mock") return mockCalendarProvider;
  if (provider === "google-calendar") return googleCalendarProvider;
  throw new Error(`Calendar provider ${provider} is not configured.`);
}

export function getNotificationProvider(provider: IntegrationProvider = "mock"): NotificationProvider {
  if (provider === "mock") return mockNotificationProvider;
  if (provider === "whatsapp") return whatsappProvider;
  if (provider === "email") return resendEmailProvider;
  throw new Error(`Notification provider ${provider} is not configured.`);
}
