import { useRouter } from 'expo-router';

import { ShellScreen } from '@/features/shell/ShellScreen';

export default function IndexRoute() {
  const router = useRouter();

  return <ShellScreen onOpenGallery={() => router.push('/gallery')} />;
}
