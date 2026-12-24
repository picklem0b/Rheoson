import { useRouter } from 'expo-router';

import { FeedScreen } from '@/features/feed/FeedScreen';

export default function FeedRoute() {
  const router = useRouter();

  return <FeedScreen onOpenGallery={() => router.push('/gallery')} />;
}
