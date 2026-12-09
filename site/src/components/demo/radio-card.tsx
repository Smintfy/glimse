import type { ReactNode } from 'react';
import type { IconComponent } from '@/components/icons';
import { Label } from '@/components/ui/label';
import { RadioGroupItem } from '@/components/ui/radio-group';

type RadioCardProps = { value: string; icon: IconComponent; disabled?: boolean; children: ReactNode };

export function RadioCard({ value, icon: Icon, disabled, children }: RadioCardProps) {
  return (
    <Label className="relative h-9 cursor-pointer gap-2.5 rounded-lg px-2.5 leading-normal bg-background shadow-edge transition-[background-color,box-shadow] hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring forced-colors:has-data-checked:border-2 has-data-checked:shadow-[0_0_0_1px_var(--foreground),0_1px_2px_var(--shadow-drop)] has-data-checked:text-foreground has-data-disabled:pointer-events-none has-data-disabled:opacity-50">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      {children}
      <RadioGroupItem value={value} disabled={disabled} className="absolute opacity-0" />
    </Label>
  );
}
