import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const fileName = () => `sipp-backup-${new Date().toISOString().slice(0, 10)}.json`;

/** Salva un file e apre il foglio di condivisione (File, Drive, AirDrop, email…). */
export async function shareFile(content: string, name: string, mimeType: string, UTI: string, title: string): Promise<'ok' | 'unavailable'> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: title, UTI });
  return 'ok';
}

export const shareBackup = (json: string) => shareFile(json, fileName(), 'application/json', 'public.json', 'Backup di Sipp');

/** Esportazione in CSV (Sipp Plus). */
export const shareCsv = (csv: string) =>
  shareFile(csv, `sipp-storico-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv', 'public.comma-separated-values-text', 'Storico di Sipp');

/** Fa scegliere un file di backup e ne restituisce il testo (null se annullato). */
export async function pickBackup(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  return new File(r.assets[0].uri).text();
}
