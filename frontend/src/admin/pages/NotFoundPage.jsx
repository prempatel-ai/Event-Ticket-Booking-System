import { Card, Muted, PageTitle, TextLink } from '../../ui/index.js';

/** Fallback 404 page built from shared UI primitives. */
export function NotFoundPage() {
  return (
    <Card className="m-8 max-w-modal">
      <PageTitle>Page not found</PageTitle>
      <Muted className="mt-2">The page you requested does not exist.</Muted>
      <TextLink to="/admin" className="inline-block mt-4">
        Back to Overview
      </TextLink>
    </Card>
  );
}
