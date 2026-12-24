import Loading from '@/shared/components/Loading';
import { ReactNode, Suspense } from 'react';

export default function LazyComponent({
  children
}: {
  readonly children?: ReactNode;
}) {
  return <Suspense fallback={<Loading top="50%" />}>{children}</Suspense>;
}
