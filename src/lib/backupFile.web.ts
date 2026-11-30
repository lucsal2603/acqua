const fileName = () => `sipp-backup-${new Date().toISOString().slice(0, 10)}.json`;

function download(content: string, name: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Sul web il backup si scarica come file. */
export async function shareBackup(json: string): Promise<'ok' | 'unavailable'> {
  download(json, fileName(), 'application/json');
  return 'ok';
}

export async function shareCsv(csv: string): Promise<'ok' | 'unavailable'> {
  download(csv, `sipp-storico-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  return 'ok';
}

export function pickBackup(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      f.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}
