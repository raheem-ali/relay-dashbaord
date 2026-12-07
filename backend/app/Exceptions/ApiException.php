<?php

namespace App\Exceptions;

use RuntimeException;

/** A business-rule failure that is shown to the user as { "error": message }. */
class ApiException extends RuntimeException
{
    public function __construct(string $message, public int $status = 400)
    {
        parent::__construct($message);
    }

    public static function forbidden(): self
    {
        return new self('Your role cannot do this', 403);
    }

    public static function limit(string $message): self
    {
        return new self($message, 402);
    }
}
