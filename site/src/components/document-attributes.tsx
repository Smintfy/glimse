'use client';

import { useTheme } from 'next-themes';
import { useLayoutEffect } from 'react';
import { applyDocumentAttributes } from '@/document-attributes';

export function DocumentAttributes() {
  const { theme } = useTheme();

  // The theme changes after the first paint, and React clears the <html> attributes when Strict Mode remounts in development.
  useLayoutEffect(applyDocumentAttributes, [theme]);

  return null;
}
