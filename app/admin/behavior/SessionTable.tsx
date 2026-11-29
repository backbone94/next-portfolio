import Link from 'next/link';
import { Empty, number, pageName, Table } from '../ui';
import type { VisitSession } from './data';

export default function SessionTable({ sessions, selected, href }: {
  sessions: VisitSession[];
  selected?: string;
  href: (session: string) => string;
}) {
  if (sessions.length === 0) return <Empty />;

  return (
    <Table head={['시작', '처음 본 페이지', '페이지', '세션']} numeric={[2]}>
      {sessions.map(({ id, at, count, firstPath }) => (
        <tr key={id} className="border-t align-top">
          <td className="whitespace-nowrap py-2 pr-4 tabular-nums">{at}</td>
          <td className="py-2 pr-4">{pageName(firstPath)}</td>
          <td className="py-2 pr-4 text-right tabular-nums">{number(count)}</td>
          <td className="whitespace-nowrap py-2 pr-4">
            <Link href={href(id)} className="font-medium text-accent underline-offset-4 hover:underline" aria-current={selected === id ? 'true' : undefined} prefetch={false}>열기</Link>
          </td>
        </tr>
      ))}
    </Table>
  );
}
