<?php

use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CustomerPaymentRuleController;
use App\Http\Controllers\Api\SiteContentController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Middleware\EnsureAdmin;

Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/site-content', [SiteContentController::class, 'show']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{product}', [ProductController::class, 'show']);
Route::get('/media/{path}', [ProductController::class, 'image'])->where('path', '.*');
Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:15,1');
Route::get('/payment-rule-check', [CustomerPaymentRuleController::class, 'check'])->middleware('throttle:30,1');
Route::post('/auth/login', [AuthController::class, 'localLogin'])->middleware(['web', 'throttle:8,1'])->name('api.auth.login');
Route::post('/auth/logout', [AuthController::class, 'logout'])->middleware('web')->name('api.auth.logout');
Route::middleware(['web', EnsureAdmin::class])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/admin/products', [ProductController::class, 'adminIndex']);
    Route::post('/admin/products', [ProductController::class, 'store']);
    Route::patch('/admin/products/{product}', [ProductController::class, 'update']);
    Route::delete('/admin/products/{product}', [ProductController::class, 'destroy']);
    Route::post('/admin/uploads/image', [ProductController::class, 'uploadImage']);
    Route::get('/admin/orders', [OrderController::class, 'index']);
    Route::get('/admin/customers', [OrderController::class, 'customers']);
    Route::get('/admin/dashboard', [OrderController::class, 'dashboard']);
    Route::patch('/admin/orders/{order}', [OrderController::class, 'update']);
    Route::get('/admin/payment-rules', [CustomerPaymentRuleController::class, 'index']);
    Route::post('/admin/payment-rules', [CustomerPaymentRuleController::class, 'store']);
    Route::patch('/admin/payment-rules/{paymentRule}', [CustomerPaymentRuleController::class, 'update']);
    Route::delete('/admin/payment-rules/{paymentRule}', [CustomerPaymentRuleController::class, 'destroy']);
    Route::get('/admin/site-content', [SiteContentController::class, 'show']);
    Route::put('/admin/site-content', [SiteContentController::class, 'update']);
});
Route::get('/orders/{reference}', [OrderController::class, 'show'])->middleware('throttle:10,1');
