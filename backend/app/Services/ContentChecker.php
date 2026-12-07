<?php

namespace App\Services;

use App\Exceptions\ApiException;

/** Network length limits and banned words. The first failure is returned. */
class ContentChecker
{
    public function check(string $text, array $networks, array $banned): void
    {
        $limits = config('relay.networks');
        foreach ($networks as $network) {
            if (! isset($limits[$network])) {
                throw new ApiException("Unsupported network: {$network}");
            }
            if (mb_strlen($text) > $limits[$network]) {
                throw new ApiException("Too long for {$network} (limit {$limits[$network]} characters)");
            }
        }

        $lower = mb_strtolower($text);
        foreach ($banned as $word) {
            $word = trim((string) $word);
            // Plain substring match, as documented in the brand rules guide.
            if ($word !== '' && str_contains($lower, mb_strtolower($word))) {
                throw new ApiException("Banned word: \"{$word}\"");
            }
        }
    }
}
