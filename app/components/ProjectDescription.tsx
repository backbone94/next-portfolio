export default function ProjectDescription({ html }: { html: string }) {
  return (
    <div
      className="max-w-prose leading-[1.75] text-text/90 [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4 [&_h3]:mb-2 [&_h3]:mt-9 [&_h3]:text-[1.0625rem] [&_h3]:font-bold [&_h3]:leading-snug [&_h3]:text-text [&>h3:first-child]:mt-0 [&_p+p]:mt-4 [&_strong]:font-semibold [&_strong]:text-text"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
