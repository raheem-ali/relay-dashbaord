<?php

namespace App\Services\Ai;

/** Anything that can draft content. Bind a class that calls a real language model in AppServiceProvider. */
interface AiDriver
{
    public function caption(array $brand, string $idea, string $network): string;

    public function reply(array $brand, string $text, string $who): string;

    /** @return list<array{day:string,theme:string,idea:string}> */
    public function plan(array $brand): array;

    /** @return array{title:string,outline:list<string>,keywords:list<string>} */
    public function seo(array $brand, string $idea): array;
}
