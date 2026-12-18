import type {
  ChartProps,
  ClockProps,
  CountdownProps,
  CurrencyProps,
  HabitProps,
  LinkProps,
  NoteProps,
  PrayerTimesProps,
  TodoProps,
  WeatherProps,
  WidgetPropsByType,
  WidgetType,
} from '../shared/schema.ts';
import { ChartWidget } from './ChartWidget.tsx';
import { ClockWidget } from './ClockWidget.tsx';
import { CountdownWidget } from './CountdownWidget.tsx';
import { CurrencyWidget } from './CurrencyWidget.tsx';
import { HabitWidget } from './HabitWidget.tsx';
import { LinkWidget } from './LinkWidget.tsx';
import { NoteWidget } from './NoteWidget.tsx';
import { PrayerTimesWidget } from './PrayerTimesWidget.tsx';
import { TodoWidget } from './TodoWidget.tsx';
import { WeatherWidget } from './WeatherWidget.tsx';

export function WidgetRenderer({
  type,
  props,
  onUpdateProps,
  readonly = false,
}: {
  type: WidgetType;
  props: WidgetPropsByType[WidgetType];
  onUpdateProps?: (next: WidgetPropsByType[WidgetType]) => void;
  readonly?: boolean;
}) {
  switch (type) {
    case 'note':
      return <NoteWidget props={props as NoteProps} />;
    case 'todo':
      return (
        <TodoWidget
          props={props as TodoProps}
          onUpdateProps={onUpdateProps as ((n: TodoProps) => void) | undefined}
          readonly={readonly}
        />
      );
    case 'countdown':
      return <CountdownWidget props={props as CountdownProps} />;
    case 'clock':
      return <ClockWidget props={props as ClockProps} />;
    case 'weather':
      return <WeatherWidget props={props as WeatherProps} />;
    case 'prayer_times':
      return <PrayerTimesWidget props={props as PrayerTimesProps} />;
    case 'currency':
      return <CurrencyWidget props={props as CurrencyProps} />;
    case 'link':
      return <LinkWidget props={props as LinkProps} />;
    case 'habit':
      return (
        <HabitWidget
          props={props as HabitProps}
          onUpdateProps={onUpdateProps as ((n: HabitProps) => void) | undefined}
          readonly={readonly}
        />
      );
    case 'chart':
      return <ChartWidget props={props as ChartProps} />;
  }
}
