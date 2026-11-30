'use client';

import { Pixel } from '@react-pixel-ui/react';
import type { ComponentPropsWithoutRef } from 'react';

type PixelSurfaceProps = ComponentPropsWithoutRef<'span'> & { size: number };

export default function PixelSurface({ size, ...props }: PixelSurfaceProps) {
  return (
    <Pixel size={size}>
      <span {...props} />
    </Pixel>
  );
}
