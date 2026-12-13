import {
  Badge,
  Card,
  Muted,
  SectionTitle,
  Segmented,
  Table,
  Td,
  Th,
  Thead,
  Tr,
} from '../../ui/index.js';

const TONE = { valid: 'ok', used: 'wa', cancelled: 'no', wrong: 'no' };

/** Recent gate scans log with All / Rejected filter. */
export function RecentScansCard({ scans, filter, onFilter, rejectedCount }) {
  const options = [
    { value: 'all', label: 'All' },
    { value: 'rejected', label: `Rejected (${rejectedCount})` },
  ];
  const rows = filter === 'rejected' ? scans.filter((s) => s.result !== 'valid') : scans;
  return (
    <Card>
      <div className="flex justify-between items-center flex-wrap gap-3 mb-2">
        <SectionTitle>Recent scans</SectionTitle>
        <Segmented label="Filter scans" options={options} value={filter} onChange={onFilter} />
      </div>
      {rows.length === 0 ? (
        <div className="py-6 text-center text-13 text-muted">No scans recorded yet.</div>
      ) : (
        <>
          <div className="sm:hidden flex flex-col divide-y divide-line-soft">
            {rows.map((s) => (
              <div key={s.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <b className="text-14 font-semibold text-ink truncate">{s.guest}</b>
                    <Muted size={12}>{s.ref}</Muted>
                  </div>
                  <Muted size={12} className="mt-0.5">
                    {s.qty} {s.qty === 1 ? 'ticket' : 'tickets'} · {s.gate} · {s.time}
                  </Muted>
                  {s.detail && (
                    <Muted size={12} className="mt-0.5">
                      {s.detail}
                    </Muted>
                  )}
                </div>
                <Badge tone={TONE[s.result] || 'ps'} className="shrink-0">
                  {s.label}
                </Badge>
              </div>
            ))}
          </div>
          <div className="hidden sm:block">
            <Table caption="Recent scans">
              <Thead>
                <Tr>
                  <Th>Time</Th>
                  <Th>Guest</Th>
                  <Th>Qty</Th>
                  <Th>Gate</Th>
                  <Th>Result</Th>
                </Tr>
              </Thead>
              <tbody>
                {rows.map((s) => (
                  <Tr key={s.id}>
                    <Td>
                      <Muted as="span">{s.time}</Muted>
                    </Td>
                    <Td>
                      <b className="font-semibold text-ink">{s.guest}</b>
                      <Muted size={13}>{s.ref}</Muted>
                    </Td>
                    <Td>{s.qty}</Td>
                    <Td>{s.gate}</Td>
                    <Td>
                      <Badge tone={TONE[s.result] || 'ps'}>{s.label}</Badge>
                      <Muted size={12} className="mt-0.5">
                        {s.detail}
                      </Muted>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </Card>
  );
}
