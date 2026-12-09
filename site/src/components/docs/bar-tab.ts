/* A tab in the bar at the top of a box, such as a file tab. The active tab looks like the active tab of the default TabsList. The 1px border of the trigger is part of the 8px inset. The fill does not fade: a fill that fades between none and the opaque light theme fill shows the 1px of the ring under the tab. */
export const barTab =
  'h-6 flex-none px-[calc(--spacing(2)-1px)] text-xs font-normal transition-[color,box-shadow] duration-120 ease-[ease] data-active:bg-tab-mark data-active:text-foreground data-active:shadow-tab-mark motion-reduce:transition-none';
