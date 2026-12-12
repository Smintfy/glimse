"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    // The fade mask is on the viewport, because a mask on the root also hides its shadow and the fill under the faded edge.
    // The fade applies only while the table overflows. A scroll-driven animation that finished keeps its value after the overflow stops, so the fade stays when a scrolled table becomes wider than its content.
    // The viewport is the containing block of positioned content in the cells, such as an sr-only header label. Thus, it clips that content, and the content does not widen the page.
    <ScrollArea
      data-slot="table-container"
      scrollbars="none"
      className="my-block-gap w-full rounded-xl bg-background shadow-edge"
      viewportClassName="relative overflow-y-hidden! overscroll-x-none focus-visible:ring-inset data-has-overflow-x:scroll-fade-x"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-ui", className)}
        {...props}
      />
    </ScrollArea>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0 [&>tr:nth-child(odd)]:bg-muted", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-normal [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-left align-middle first:pl-4 last:pr-4 font-normal whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "h-10 p-2 align-top whitespace-normal first:pl-4 last:pr-4 [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
