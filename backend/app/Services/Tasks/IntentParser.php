<?php

namespace App\Services\Tasks;

use Carbon\Carbon;
use Carbon\CarbonInterface;

/**
 * Reads a WhatsApp reply about a task with plain rules (no paid AI needed).
 * Understands: done, postpone ("after 1 day", "tomorrow", "next week", "friday", "dec 12", "extend by 2 days"),
 * delete, status, help. Returns ['intent' => ..., 'when' => Carbon|null, 'relative' => bool, 'taskId' => int|null].
 */
class IntentParser
{
    private const NUM = ['a' => 1, 'an' => 1, 'one' => 1, 'two' => 2, 'three' => 3, 'four' => 4, 'five' => 5, 'six' => 6, 'seven' => 7, 'ten' => 10];
    private const DAYS = ['monday' => 1, 'tuesday' => 2, 'wednesday' => 3, 'thursday' => 4, 'friday' => 5, 'saturday' => 6, 'sunday' => 0, 'mon' => 1, 'tue' => 2, 'tues' => 2, 'wed' => 3, 'thu' => 4, 'thur' => 4, 'thurs' => 4, 'fri' => 5, 'sat' => 6, 'sun' => 0];
    private const MONTHS = ['jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4, 'may' => 5, 'jun' => 6, 'jul' => 7, 'aug' => 8, 'sep' => 9, 'oct' => 10, 'nov' => 11, 'dec' => 12];

    public static function parse(string $text, CarbonInterface $now, int $endHour = 17): array
    {
        $t = mb_strtolower(trim($text));
        $taskId = preg_match('/(?:#|\btask\s*(?:no\.?|number)?\s*)(\d+)/', $t, $m) ? (int) $m[1] : (preg_match('/^\s*(\d{1,6})\s*$/', $t, $m) ? (int) $m[1] : null);

        [$when, $relative, $delta] = self::when($t, Carbon::instance($now), $endHour);
        $hasTime = $when !== null || $delta !== null;
        $delete = (bool) preg_match('/\b(delete|remove|cancel|drop|scrap|discard|forget (about )?it|no longer needed|not needed|ignore (this|it))\b/', $t) && ! preg_match('/\b(don\'?t|do not|never)\s+(delete|remove|cancel)/', $t);
        $done = (bool) preg_match('/\b(done|finished|completed?|already did|all set|published it|posted it)\b/', $t);

        $intent = match (true) {
            $hasTime && $delete => 'ambiguous',
            $hasTime => 'postpone',
            $done => 'done',
            $delete => 'delete',
            (bool) preg_match('/\b(status|pending|what.?s (due|left|on)|my tasks|list|which tasks|what tasks)\b/', $t) => 'status',
            (bool) preg_match('/\b(help|commands?|what can you do)\b/', $t) => 'help',
            default => 'unknown',
        };

        return ['intent' => $intent, 'when' => $when, 'relative' => $relative, 'delta' => $delta, 'taskId' => $taskId];
    }

    /** @return array{0:?Carbon,1:bool,2:?array} a new time, or a delta (unit, n) to add to the task's current due date */
    private static function when(string $t, Carbon $now, int $endHour): array
    {
        $eod = fn (Carbon $d) => $d->copy()->setTime($endHour, 0);
        $relative = (bool) preg_match('/\b(extend|another|add|push|delay)\b/', $t);

        if (preg_match('/\b(\d{4})-(\d{2})-(\d{2})\b/', $t, $m)) {
            return [$eod(Carbon::create((int) $m[1], (int) $m[2], (int) $m[3])), false, null];
        }
        $months = implode('|', array_keys(self::MONTHS));
        if (preg_match('/\b('.$months.')[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/', $t, $m) || preg_match('/\b(\d{1,2})(?:st|nd|rd|th)?\s+('.$months.')[a-z]*\b/', $t, $m2)) {
            [$mon, $day] = isset($m2) && $m2 ? [$m2[2], (int) $m2[1]] : [$m[1], (int) $m[2]];
            $d = Carbon::create($now->year, self::MONTHS[substr($mon, 0, 3)], $day);
            if ($d->lt($now->copy()->startOfDay())) {
                $d->addYear();
            }

            return [$eod($d), false, null];
        }
        if (preg_match('/\banother\s+(day|week|hour)\b/', $t, $m)) {
            return [null, true, ['unit' => $m[1], 'n' => 1]];
        }
        if (preg_match('/\b(after|in|within|for|by|another|extend(?:ed)?(?: by)?|add|push(?: it| this)?(?: by)?|delay(?: it| this)?(?: by)?)\s+(a|an|one|two|three|four|five|six|seven|ten|\d{1,3})\s*(minute|min|hour|hr|day|week)s?\b/', $t, $m)) {
            $n = self::NUM[$m[2]] ?? (int) $m[2];
            $unit = ['min' => 'minute', 'hr' => 'hour'][$m[3]] ?? $m[3];
            if ($relative) {
                return [null, true, ['unit' => $unit, 'n' => $n]];
            }
            $at = $now->copy()->add($unit, $n);

            return [in_array($unit, ['day', 'week'], true) ? $eod($at) : $at, false, null];
        }
        if (preg_match('/\bday after tomorrow\b/', $t)) {
            return [$eod($now->copy()->addDays(2)), false, null];
        }
        if (preg_match('/\b(tomorrow|tmrw|tmr)\b/', $t)) {
            return [$eod($now->copy()->addDay()), false, null];
        }
        if (preg_match('/\b(tonight|today|end of (the )?day|eod)\b/', $t) && ! preg_match('/\b(done|finished)\b/', $t)) {
            $d = $eod($now->copy());

            return [$d->gt($now) ? $d : $now->copy()->addHours(2), false, null];
        }
        if (preg_match('/\bnext week\b/', $t)) {
            return [$eod($now->copy()->next(Carbon::MONDAY)), false, null];
        }
        $dn = implode('|', array_keys(self::DAYS));
        if (preg_match('/\b(?:on|by|this|next|till|until)?\s*('.$dn.')\b/', $t, $m)) {
            $target = self::DAYS[$m[1]]; $d = $now->copy()->addDay();
            while ($d->dayOfWeek !== $target) {
                $d->addDay();
            }

            return [$eod($d), false, null];
        }

        return [null, false, null];
    }
}
