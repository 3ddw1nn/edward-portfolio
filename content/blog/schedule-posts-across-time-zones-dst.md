---
title: How to Schedule Posts Across Time Zones Without DST Bugs
excerpt: A 9 AM slot isn't a fixed UTC time, and a day isn't always 24 hours. How to convert wall-clock times with Intl, and the bug that skipped a whole Sunday.
tags: TypeScript, Time zones, Scheduling
---
Post Train is a tool I built for scheduling social media posts. You set up weekly queue slots, such as "9:00 AM, Monday to Friday", and each new post goes into the next free one.

![Post Train's scheduling dashboard](/images/projects/posttrain.webp)

It sounds like a loop and a date comparison. Daylight saving time makes it harder, in three separate ways.

## Store the wall-clock time, not UTC

In Los Angeles, 9:00 AM is 17:00 UTC in winter and 16:00 UTC in summer. If you convert a recurring slot to UTC when the user saves it, every post is an hour off after the next clock change.

So a slot stores what the user meant: a local time and the days it runs.

```ts
type QueueSlot = {
  time_local: string; // "09:00"
  days: string;       // "1111100", Monday to Sunday
};
```

The time zone is stored separately as an IANA name like `America/Los_Angeles`. An offset like `-08:00` won't do, because it's only right for part of the year. The conversion to UTC happens once per post, for one specific date.

## Convert local time to UTC with Intl

JavaScript's `Intl.DateTimeFormat` can tell you what the clock says in any time zone. It can't go the other way, but you can work backwards by finding the offset:

```ts
function tzOffsetMinutes(tz: string, at: Date): number {
  const parts: Record<string, string> = {};
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  for (const p of dtf.formatToParts(at)) parts[p.type] = p.value;
  const asUtc = Date.UTC(
    +parts.year, +parts.month - 1, +parts.day,
    +parts.hour % 24, +parts.minute, +parts.second
  );
  return Math.round((asUtc - at.getTime()) / 60000);
}
```

The `% 24` is there because some engines format midnight as `24` with these options.

The offset depends on the instant, and the instant is what you're trying to find. So guess, correct the guess, then correct it again:

```ts
function wallTimeToUtc(tz: string, y: number, m: number, d: number, hh: number, mm: number): Date {
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    guess = wall - tzOffsetMinutes(tz, new Date(guess)) * 60000;
  }
  return new Date(guess);
}
```

The second pass matters when the first guess lands on the wrong side of a clock change.

## Don't add 24 hours to get tomorrow

My first version looked for the next free slot by moving forward one day at a time:

```ts
const day = new Date(after.getTime() + offset * 86_400_000);
```

This breaks on the short day in spring. Say someone in Los Angeles queues a post at 11:30 PM on Saturday, March 7, 2026. The clocks go forward that night, so Sunday has only 23 hours. Adding 24 hours gives 12:30 AM on **Monday**. The loop never looks at Sunday, and any free Sunday slot is skipped without an error.

The fix is to step through calendar dates and leave hours out of it. Get today's date in the user's time zone, then do the date arithmetic in UTC, where every day has 24 hours:

```ts
// y, m, d: today's date in the user's time zone
for (let offset = 0; offset <= 90; offset++) {
  const day = new Date(Date.UTC(y, m - 1, d + offset));
  const weekday = (day.getUTCDay() + 6) % 7; // Monday = 0
  // For each slot active on this weekday, call wallTimeToUtc() with
  // day.getUTCFullYear(), day.getUTCMonth() + 1 and day.getUTCDate()
}
```

Here `Date.UTC` is only a calendar. It handles month ends and leap years, and no clock change can affect it.

## Decide what happens to times that don't exist

On March 8, 2026, there is no 2:30 AM in Los Angeles. The clock goes from 1:59 to 3:00. In November, 1:30 AM happens twice.

The two-pass function above returns an answer for both:

| Requested time | Result |
|---|---|
| 2:30 AM on March 8 (doesn't exist) | 1:30 AM PST |
| 1:30 AM on November 1 (happens twice) | 1:30 AM PDT, the first one |

For a social post, that's fine. For payroll or medication reminders, it may not be. Either way, choose the behavior on purpose and write a test for it.

## Dates to put in your tests

Bugs like these only show up a couple of days a year, so test those days directly:

- The same slot in January and in July
- Late evening on the night before the clocks go forward
- A time inside the missing hour, and one inside the repeated hour
- A time zone with a half-hour offset, such as `Asia/Kolkata`

You can see Post Train and my other projects on the [apps page](/portfolio/applications).
