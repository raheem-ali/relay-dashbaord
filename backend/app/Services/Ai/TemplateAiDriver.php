<?php

namespace App\Services\Ai;

/** Template-based drafting used for demos and tests. It reads the client's brand brain. */
class TemplateAiDriver implements AiDriver
{
    private const OPEN = [
        'friendly' => ['Hey there!', 'Good news:', 'Big smiles today:'],
        'professional' => ['Announcement:', 'We are pleased to share:', 'Update:'],
        'bold' => ['Stop scrolling.', 'Here it is.', 'No excuses:'],
    ];

    public function caption(array $brand, string $idea, string $network): string
    {
        $opens = self::OPEN[strtolower($brand['tone'] ?? 'friendly')] ?? self::OPEN['friendly'];
        $parts = [$opens[abs(crc32($idea)) % count($opens)], rtrim(trim($idea), '.').'.'];
        if (! empty($brand['offer'])) {
            $parts[] = 'Right now: '.rtrim($brand['offer'], '.').'.';
        }
        $text = implode(' ', $parts);
        if ($tags = $this->hashtags($brand, $network)) {
            $text .= ' '.implode(' ', $tags);
        }
        $limit = config("relay.networks.$network", 280);

        return mb_strlen($text) > $limit ? rtrim(mb_substr($text, 0, $limit - 1)).'…' : $text;
    }

    public function reply(array $brand, string $text, string $who): string
    {
        $t = strtolower($text);
        $offer = ! empty($brand['offer']) ? ' '.rtrim($brand['offer'], '.').'.' : '';
        $who = trim($who) ?: 'there';

        return match (true) {
            $this->has($t, ['deliver', 'ship', 'arriv', 'when']) => "Hi {$who}, thanks for asking! We deliver and will confirm the time once you order.{$offer}",
            $this->has($t, ['price', 'cost', 'offer', 'discount', 'much']) => "Hi {$who}, great question.{$offer} Message us the details and we will send an exact price.",
            $this->has($t, ['problem', 'broken', 'late', 'wrong', 'refund', 'bad']) => "Hi {$who}, we are sorry about that. Please send us your order details and a person will fix it today.",
            default => "Hi {$who}, thank you for your message! We will get back to you shortly.{$offer}",
        };
    }

    public function plan(array $brand): array
    {
        $aud = $brand['audience'] ?? 'your customers';
        $offer = $brand['offer'] ?? 'this week’s offer';
        $rows = [
            ['Monday', 'Behind the scenes', "Show how things are made for {$aud}."],
            ['Tuesday', 'Customer story', "Share a real result from {$aud}."],
            ['Wednesday', 'Tip or how-to', "One practical tip {$aud} can use today."],
            ['Thursday', 'Product spotlight', 'Feature one item in detail.'],
            ['Friday', 'Offer reminder', "Remind people: {$offer}"],
            ['Saturday', 'Community', 'Ask a question and reply to every answer.'],
            ['Sunday', 'Week ahead', 'Preview what is coming next week.'],
        ];

        return array_map(fn ($r) => ['day' => $r[0], 'theme' => $r[1], 'idea' => $r[2]], $rows);
    }

    public function seo(array $brand, string $idea): array
    {
        $topic = trim($idea) ?: 'your service';

        return [
            'title' => ucfirst($topic).': a practical guide',
            'outline' => ['Why it matters', 'What to look for', 'Step-by-step', 'Common mistakes', 'Next steps'],
            'keywords' => array_values(array_unique([strtolower($topic), strtolower($topic).' near me', 'best '.strtolower($topic)])),
        ];
    }

    private function has(string $t, array $needles): bool
    {
        foreach ($needles as $n) {
            if (str_contains($t, $n)) {
                return true;
            }
        }

        return false;
    }

    private function hashtags(array $brand, string $network): array
    {
        $raw = $brand['hashtags'] ?? [];
        $raw = is_array($raw) ? $raw : preg_split('/[\s,]+/', (string) $raw);
        $tags = array_values(array_filter(array_map(fn ($h) => '#'.ltrim(trim((string) $h), '#'), $raw), fn ($h) => $h !== '#'));
        $max = match ($network) { 'X' => 2, 'LinkedIn' => 3, default => 5 };

        return array_slice($tags, 0, $max);
    }
}
