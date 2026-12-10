<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ForceHttps
{
    public function handle(Request $request, Closure $next): Response
    {
        $forwardedProtocol = strtolower((string) $request->header('X-Forwarded-Proto'));
        $secure = $request->isSecure() || $forwardedProtocol === 'https';

        if (app()->environment('production') && ! $secure) {
            return redirect()->secure($request->getRequestUri(), 301);
        }

        return $next($request);
    }
}
