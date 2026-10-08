import WidgetClient from "./widget-client";

export default async function WidgetPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string }>;
}) {
  const params = await searchParams;
  return <WidgetClient widgetKey={params.key || ""} />;
}
