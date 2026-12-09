import { createFileRoute } from '@tanstack/react-router';
import { LeavePage, leaveHead } from '@/privacy/index.ts';

export const Route = createFileRoute('/{-$locale}/leave')({
  head: ({ params }) => leaveHead(params.locale),
  component: Leave,
});

function Leave() {
  const { locale } = Route.useParams();
  return <LeavePage locale={locale} />;
}
