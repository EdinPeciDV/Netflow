interface Flow {
  id: string;
  srcAddr: string;
  dstAddr: string;
  srcPort: number;
  dstPort: number;
  protocol: number;
  bytes: number;
  packets: number;
  createdAt: string;
}

const PROTOCOL_NAMES: Record<number, string> = {
  1: 'ICMP',
  6: 'TCP',
  17: 'UDP',
};

function flowToCsvRow(f: Flow): string {
  return [
    f.createdAt,
    f.srcAddr,
    f.srcPort,
    f.dstAddr,
    f.dstPort,
    PROTOCOL_NAMES[f.protocol] ?? f.protocol,
    f.bytes,
    f.packets,
  ].join(',');
}

export function flowsToCsv(flows: Flow[]): string {
  const header = 'Time,Source IP,Source Port,Dest IP,Dest Port,Protocol,Bytes,Packets';
  return [header, ...flows.map(flowToCsvRow)].join('\n');
}

export function flowsToJson(flows: Flow[]): string {
  return JSON.stringify(
    flows.map((f) => ({
      time: f.createdAt,
      srcAddr: f.srcAddr,
      srcPort: f.srcPort,
      dstAddr: f.dstAddr,
      dstPort: f.dstPort,
      protocol: PROTOCOL_NAMES[f.protocol] ?? f.protocol,
      bytes: f.bytes,
      packets: f.packets,
    })),
    null,
    2,
  );
}

export function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
