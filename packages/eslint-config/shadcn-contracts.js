/**
 * Component restyle contracts for `shadcn/no-restyle`, modeled on
 * `/home/martin/Downloads/oxlintrc.json`.
 *
 * Covers every primitive and custom UI component exported from
 * `packages/ui/src/components/`.
 */
export const shadcnContracts = [
  {
    pattern: "^Alert$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertAction$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^AlertTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^AlertDialog$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogAction$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogCancel$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^AlertDialogFooter$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^AlertDialogHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^AlertDialogMedia$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogOverlay$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^AlertDialogPortal$",
    allow: ["layout"],
  },
  {
    pattern: "^AlertDialogTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^AlertDialogTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Badge$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Button$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Calendar$",
    allow: ["layout", "spacing"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^CalendarDayButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Card$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^CardAction$",
    allow: ["layout", "gap"],
  },
  {
    pattern: "^CardContent$",
    allow: ["layout"],
  },
  {
    pattern: "^CardDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^CardFooter$",
    allow: ["layout", "spacing", "border-t"],
  },
  {
    pattern: "^CardHeader$",
    allow: ["layout", "spacing", "border-b"],
  },
  {
    pattern: "^CardTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^ChartContainer$",
    allow: ["layout"],
  },
  {
    pattern: "^ChartLegend$",
    allow: ["layout"],
  },
  {
    pattern: "^ChartLegendContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^ChartStyle$",
    allow: ["layout"],
  },
  {
    pattern: "^ChartTooltip$",
    allow: ["layout"],
  },
  {
    pattern: "^ChartTooltipContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Dialog$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DialogClose$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DialogContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DialogDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^DialogFooter$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^DialogHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^DialogOverlay$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DialogPortal$",
    allow: ["layout"],
  },
  {
    pattern: "^DialogTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^DialogTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenu$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuCheckboxItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuGroup$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^DropdownMenuItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuLabel$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^DropdownMenuPortal$",
    allow: ["layout"],
  },
  {
    pattern: "^DropdownMenuRadioGroup$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^DropdownMenuRadioItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuSeparator$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuShortcut$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^DropdownMenuSub$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuSubContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuSubTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^DropdownMenuTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Empty$",
    allow: ["layout", "border"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^EmptyContent$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^EmptyDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^EmptyHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^EmptyMedia$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^EmptyTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^Field$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FieldContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FieldDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^FieldError$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^FieldGroup$",
    allow: ["layout", "spacing"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FieldLabel$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^FieldLegend$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^FieldSeparator$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FieldSet$",
    allow: ["layout", "spacing"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FieldTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^Frame$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^FrameDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^FrameFooter$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^FrameHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^FramePanel$",
    allow: ["layout"],
  },
  {
    pattern: "^FrameTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^Input$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroup$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroupAddon$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroupButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroupInput$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroupText$",
    allow: ["layout", "typography"],
    deny: ["font-*", "h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputGroupTextarea$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputOTP$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputOTPGroup$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^InputOTPSeparator$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^InputOTPSlot$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Label$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^LicensePlateBadge$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Popover$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^PopoverContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^PopoverDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^PopoverHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^PopoverTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^PopoverTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Select$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectGroup$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SelectItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectLabel$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^SelectScrollDownButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectScrollUpButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectSeparator$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SelectValue$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^Separator$",
    allow: ["layout"],
  },
  {
    pattern: "^Sheet$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SheetClose$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SheetContent$",
    allow: ["layout"],
  },
  {
    pattern: "^SheetDescription$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^SheetFooter$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SheetHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SheetTitle$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^SheetTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Sidebar$",
    allow: ["layout"],
  },
  {
    pattern: "^SidebarContent$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarFooter$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarGroup$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarGroupAction$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarGroupContent$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarGroupLabel$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^SidebarHeader$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarInput$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarInset$",
    allow: ["layout"],
  },
  {
    pattern: "^SidebarMenu$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarMenuAction$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuBadge$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuSkeleton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuSub$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^SidebarMenuSubButton$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarMenuSubItem$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^SidebarProvider$",
    allow: ["layout"],
  },
  {
    pattern: "^SidebarRail$",
    allow: ["layout"],
  },
  {
    pattern: "^SidebarSeparator$",
    allow: ["layout"],
  },
  {
    pattern: "^SidebarTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Skeleton$",
    allow: ["layout"],
  },
  {
    pattern: "^Switch$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size", "w", "min-w", "max-w"],
  },
  {
    pattern: "^Table$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^TableBody$",
    allow: ["layout"],
  },
  {
    pattern: "^TableCaption$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^TableCell$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^TableFooter$",
    allow: ["layout"],
  },
  {
    pattern: "^TableHead$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
  },
  {
    pattern: "^TableHeader$",
    allow: ["layout"],
  },
  {
    pattern: "^TableRow$",
    allow: ["layout"],
  },
  {
    pattern: "^Tabs$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^TabsContent$",
    allow: ["layout", "spacing"],
  },
  {
    pattern: "^TabsList$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^TabsTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Textarea$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^ThemeToggle$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Toaster$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Tooltip$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^TooltipContent$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^TooltipProvider$",
    allow: ["layout"],
  },
  {
    pattern: "^TooltipTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
]
