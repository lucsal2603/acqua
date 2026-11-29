import { Redirect } from 'expo-router';
import AppTabs from '@/components/AppTabs';
import { useSipp } from '@/lib/store';

export default function TabsLayout() {
  const { settings } = useSipp();
  if (!settings.onboarded) return <Redirect href="/onboarding" />;
  return <AppTabs />;
}
