import { getMaterials } from '@/lib/queries';
import MaterialsClient from './MaterialsClient';

export const dynamic = 'force-dynamic';

export default function MateriaisPage({ searchParams }: { searchParams: { bemvinda?: string } }) {
  const materials = getMaterials();
  return <MaterialsClient materials={materials} welcome={searchParams.bemvinda === '1'} />;
}
