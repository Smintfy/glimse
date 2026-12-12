import type { ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function PropsTable({ children }: { children: ReactNode }) {
  return (
    // A block root lets the margins of the table collapse with the margins of the text around it, as for the other tables.
    <Accordion multiple hiddenUntilFound className="block">
      <Table className="min-w-140 table-fixed [--prop-column:28%]">
        <TableHeader>
          {/* The chevrons are the first column, so they show also when a narrow screen cuts the end of the table. */}
          <TableRow>
            <TableHead className="w-11">
              <span className="sr-only">Details</span>
            </TableHead>
            <TableHead className="w-(--prop-column)">Prop</TableHead>
            <TableHead className="w-[38%]">Type</TableHead>
            <TableHead>Default</TableHead>
          </TableRow>
        </TableHeader>
        {children}
      </Table>
    </Accordion>
  );
}

type PropProps = {
  name: string;
  type: string;
  detailedType?: string;
  default?: string;
  children: ReactNode;
};

function DefaultValue({ value }: { value: string | undefined }) {
  return value === undefined ? <span className="text-muted-foreground">None</span> : <code>{value}</code>;
}

function RowTrigger({ label }: { label: string }) {
  return (
    <AccordionTrigger className="static py-0 after:absolute after:inset-0">
      <span className="sr-only">{label}</span>
    </AccordionTrigger>
  );
}

export function Prop({ name, type, detailedType = type, default: defaultValue, children }: PropProps) {
  const id = `prop-${name}`;

  return (
    // Each prop is a table body with two rows: the summary and the details. Thus, the stripes go on the bodies, not on the rows, and the details have the fill of their summary.
    <AccordionItem
      id={id}
      value={name}
      render={<TableBody />}
      className="border-b last:border-b-0 [&>tr:nth-child(odd)]:bg-transparent [&:nth-of-type(odd)]:bg-muted"
    >
      <TableRow className="relative border-b-0">
        <TableCell>
          <RowTrigger label={name} />
        </TableCell>
        <TableCell>
          <code>{name}</code>
        </TableCell>
        <TableCell>
          <code>{type}</code>
        </TableCell>
        <TableCell>
          <DefaultValue value={defaultValue} />
        </TableCell>
      </TableRow>
      <TableRow className="border-b-0">
        <TableCell colSpan={4} className="h-auto p-0 first:pl-0 last:pr-0">
          <AccordionContent className="pt-2 pb-4 text-xs leading-5">
            {/* Inline code has a 2 px margin and a 6 px padding. The text moves 8 px right, so it starts where the letters of the code start. A chip at the start of a value moves back, so it stays in its column. A line of 20 px is the line of a table cell, so a long chip wraps as it does in a cell. */}
            <dl className="grid grid-cols-[calc(var(--spacing)*11)_var(--prop-column)_minmax(0,1fr)] [&_dt]:col-start-2 [&_dd]:col-start-3 items-baseline gap-y-2 [--code-inset:--spacing(2)] [&_dd]:pr-4 [&_dd]:pl-[calc(--spacing(2)+var(--code-inset))] [&_dd>a:first-child>code]:-ml-1.5 [&_dd>code:first-child]:-ml-1.5 [&_dt]:pr-2 [&_dt]:pl-[calc(--spacing(2)+var(--code-inset))] [&_dt]:tracking-normal [&_dt]:text-muted-foreground [&_p]:m-0">
              <dt>Name</dt>
              <dd>
                <a href={`#${id}`}>
                  <code>{name}</code>
                </a>
              </dd>
              <dt>Description</dt>
              <dd>{children}</dd>
              <dt>Type</dt>
              <dd>
                <code>{detailedType}</code>
              </dd>
              <dt>Default</dt>
              <dd>
                <DefaultValue value={defaultValue} />
              </dd>
            </dl>
          </AccordionContent>
        </TableCell>
      </TableRow>
    </AccordionItem>
  );
}
