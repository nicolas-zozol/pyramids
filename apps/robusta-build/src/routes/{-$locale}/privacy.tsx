import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPage, privacyHead } from '@/privacy/index.ts';

export const Route = createFileRoute('/{-$locale}/privacy')({
  head: ({ params }) => privacyHead(params.locale),
  component: Privacy,
});

function Privacy() {
  const { locale } = Route.useParams();
  return <PrivacyPage locale={locale} />;
}
