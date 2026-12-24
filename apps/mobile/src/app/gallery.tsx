import { useRouter } from 'expo-router';

import { GalleryScreen } from '@/features/gallery/GalleryScreen';

export default function GalleryRoute() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return <GalleryScreen onBack={handleBack} />;
}
