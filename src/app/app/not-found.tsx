import { Oops } from "@/components/oops";
import { ButtonLink } from "@/components/ui";

// notFound() inside the app (a check or expert that isn't there): the tabs stay, so people can move on.
export default function AppNotFound() {
  return (
    <div className="pt-6">
      <Oops code={404} title="We couldn't find that">
        <p className="mt-3 text-ink-2">It may have been removed, or the link is old.</p>
        <ButtonLink href="/app/today" variant="ink" className="mt-6">Back to Today</ButtonLink>
      </Oops>
    </div>
  );
}
