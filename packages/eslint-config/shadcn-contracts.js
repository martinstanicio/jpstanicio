/**
 * Component restyle contracts for `shadcn/no-restyle`, modeled on
 * `/home/martin/Downloads/oxlintrc.json`.
 *
 * Scoped initially to core shadcn/ReUI components and expanded in Task 4 as
 * additional primitives are installed into `packages/ui/src/components/`.
 */
export const shadcnContracts = [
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
    pattern: "^DialogTitle$",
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
    pattern: "^Input$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
  {
    pattern: "^Label$",
    allow: ["layout", "typography"],
    deny: ["font-*"],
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
    pattern: "^TooltipTrigger$",
    allow: ["layout"],
    deny: ["h", "min-h", "max-h", "size"],
  },
]
