import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const fileName = () => `sipp-backup-${new Date().toISOString().slice(0, 10)}.json`;

/** Salva il backup in un file e apre il foglio di condivisione (File, Drive, AirDrop, email…). */
export async function shareBackup(json: string): Promise<'ok' | 'unavailable'> {
  const file = new File(Paths.cache, fileName());
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Backup di Sipp', UTI: 'public.json' });
  return 'ok';
}

/** Fa scegliere un file di backup e ne restituisce il testo (null se annullato). */
export async function pickBackup(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  return new File(r.assets[0].uri).text();
}
