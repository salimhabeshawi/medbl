"use client"

import * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { DayPicker } from "react-day-picker"

import { buttonVariants } from "@/components/ui/button"

function Calendar({
  className,
  classNames,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const nav = cn(buttonVariants({ variant: "ghost", size: "icon" }), "z-10")
  return (
    <DayPicker
      data-slot="calendar"
      className={cn("w-fit", className)}
      classNames={{
        months: "relative flex flex-col gap-4",
        month: "flex flex-col gap-3",
        month_caption: "flex h-8 items-center justify-center text-sm font-medium",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: nav,
        button_next: nav,
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-9 text-xs font-normal text-muted-foreground",
        week: "mt-1 flex",
        day: "size-9 p-0 text-center text-sm",
        day_button:
          "size-9 cursor-pointer rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        today: "font-semibold underline underline-offset-4",
        outside: "text-muted-foreground opacity-60",
        range_middle: "bg-accent text-accent-foreground",
        range_start: "rounded-l-md bg-primary text-primary-foreground [&_button]:hover:bg-primary",
        range_end: "rounded-r-md bg-primary text-primary-foreground [&_button]:hover:bg-primary",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) => {
          const Icon =
            orientation === "left"
              ? ChevronLeftIcon
              : orientation === "right"
                ? ChevronRightIcon
                : ChevronDownIcon
          return <Icon className="size-4" aria-hidden="true" />
        },
      }}
      {...props}
    />
  )
}

export { Calendar }
