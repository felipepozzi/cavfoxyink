import { getProfile, getChannels, getDeniedAttempts } from '@/lib/queries';
import ConfigClient from './ConfigClient';

export const dynamic = 'force-dynamic';

export default function ConfigPage() {
  return <ConfigClient profile={getProfile()} channels={getChannels()} denied={getDeniedAttempts()} />;
}
