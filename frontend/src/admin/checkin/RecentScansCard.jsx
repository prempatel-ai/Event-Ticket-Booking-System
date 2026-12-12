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
    </Card>
  );
}
