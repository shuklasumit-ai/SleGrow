import * as React from "react";
import { format, subDays, subMonths, subYears, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface DateRange {
  from: Date;
  to: Date;
}

interface DateRangePickerProps {
  className?: string;
  date?: DateRange;
  onDateChange?: (range: DateRange | undefined) => void;
}

const PRESET_RANGES = {
  "last-7-days": {
    label: "Last 7 Days",
    range: () => ({
      from: subDays(new Date(), 6),
      to: new Date(),
    }),
  },
  "last-30-days": {
    label: "Last 30 Days", 
    range: () => ({
      from: subDays(new Date(), 29),
      to: new Date(),
    }),
  },
  "last-3-months": {
    label: "Last 3 Months",
    range: () => ({
      from: subMonths(new Date(), 3),
      to: new Date(),
    }),
  },
  "last-6-months": {
    label: "Last 6 Months",
    range: () => ({
      from: subMonths(new Date(), 6),
      to: new Date(),
    }),
  },
  "this-month": {
    label: "This Month",
    range: () => ({
      from: startOfMonth(new Date()),
      to: endOfMonth(new Date()),
    }),
  },
  "this-year": {
    label: "This Year",
    range: () => ({
      from: startOfYear(new Date()),
      to: endOfYear(new Date()),
    }),
  },
};

export function DateRangePicker({
  className,
  date,
  onDateChange,
}: DateRangePickerProps) {
  const [selectedRange, setSelectedRange] = React.useState<DateRange | undefined>(
    date || PRESET_RANGES["last-6-months"].range()
  );
  const [selectedPreset, setSelectedPreset] = React.useState<string>("last-6-months");
  const [isOpen, setIsOpen] = React.useState(false);

  React.useEffect(() => {
    if (onDateChange && selectedRange) {
      onDateChange(selectedRange);
    }
  }, [selectedRange, onDateChange]);

  const handlePresetSelect = (presetKey: string) => {
    if (presetKey === "custom") {
      setSelectedPreset("custom");
      return;
    }
    
    const preset = PRESET_RANGES[presetKey as keyof typeof PRESET_RANGES];
    if (preset) {
      const range = preset.range();
      setSelectedRange(range);
      setSelectedPreset(presetKey);
      setIsOpen(false);
    }
  };

  const handleDateSelect = (range: any) => {
    if (range?.from && range?.to) {
      setSelectedRange({ from: range.from, to: range.to });
      setSelectedPreset("custom");
      setIsOpen(false);
    } else if (range?.from) {
      setSelectedRange({ from: range.from, to: range.from });
      setSelectedPreset("custom");
    }
  };

  const formatDateRange = (range: DateRange) => {
    return `${format(range.from, "MMM d, yyyy")} - ${format(range.to, "MMM d, yyyy")}`;
  };

  const getDisplayText = () => {
    if (!selectedRange) return "Select date range";
    
    if (selectedPreset !== "custom") {
      const preset = PRESET_RANGES[selectedPreset as keyof typeof PRESET_RANGES];
      return preset?.label || formatDateRange(selectedRange);
    }
    
    return formatDateRange(selectedRange);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-auto justify-start text-left font-normal",
            !selectedRange && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {getDisplayText()}
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="end">
        <div className="p-2">
          <div className="space-y-1">
            {Object.entries(PRESET_RANGES).map(([key, preset]) => (
              <Button
                key={key}
                variant={selectedPreset === key ? "default" : "ghost"}
                className="w-full justify-start text-sm h-8 px-2"
                onClick={() => handlePresetSelect(key)}
              >
                {preset.label}
              </Button>
            ))}
            <div className="border-t my-2"></div>
            <Button
              variant={selectedPreset === "custom" ? "default" : "ghost"}
              className="w-full justify-start text-sm h-8 px-2"
              onClick={() => handlePresetSelect("custom")}
            >
              Custom Range
            </Button>
          </div>
          {selectedPreset === "custom" && (
            <div className="border-t mt-2 pt-2">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={selectedRange?.from}
                selected={{
                  from: selectedRange?.from,
                  to: selectedRange?.to,
                }}
                onSelect={handleDateSelect}
                numberOfMonths={1}
                className="w-full text-xs"
                classNames={{
                  months: "space-y-0",
                  month: "space-y-2",
                  caption: "flex justify-center pt-1 relative items-center text-xs",
                  caption_label: "text-xs font-medium",
                  nav: "space-x-1 flex items-center",
                  nav_button: "h-6 w-6 bg-transparent p-0 hover:opacity-100",
                  nav_button_previous: "absolute left-1",
                  nav_button_next: "absolute right-1",
                  table: "w-full border-collapse space-y-1",
                  head_row: "flex",
                  head_cell: "text-muted-foreground rounded-md w-7 font-normal text-[10px]",
                  row: "flex w-full mt-1",
                  cell: "text-center text-xs p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                  day: "h-7 w-7 p-0 font-normal text-xs aria-selected:opacity-100",
                  day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                  day_today: "bg-accent text-accent-foreground",
                  day_outside: "text-muted-foreground opacity-50",
                  day_disabled: "text-muted-foreground opacity-50",
                  day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                  day_hidden: "invisible",
                }}
              />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}