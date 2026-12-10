<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CustomerPaymentRule;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private function product(int $stock = 5, int $price = 10000): Product
    {
        $category = Category::create([
            'name' => 'Chaussures',
            'slug' => 'chaussures-'.uniqid(),
        ]);

        return Product::create([
            'category_id' => $category->id,
            'sku' => 'TEST-'.strtoupper(str()->random(8)),
            'name' => 'Produit de test',
            'slug' => 'produit-test-'.str()->random(8),
            'price' => $price,
            'stock' => $stock,
            'colors' => [],
            'sizes' => [],
            'gallery' => [],
            'is_active' => true,
        ]);
    }

    private function orderPayload(Product $product, array $overrides = []): array
    {
        return array_replace([
            'idempotency_key' => 'test-'.str()->uuid(),
            'first_name' => 'Awa',
            'last_name' => 'Ndiaye',
            'phone' => '+221 77 123 45 67',
            'email' => 'awa@example.com',
            'delivery_mode' => 'delivery',
            'address' => 'Route des Almadies',
            'city' => 'Dakar',
            'payment_method' => 'cod',
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 2,
                'size' => 'M',
                'color' => 'Noir',
            ]],
        ], $overrides);
    }

    public function test_creating_a_cash_on_delivery_order_decrements_stock_and_creates_payment(): void
    {
        $product = $this->product(5, 10000);

        $response = $this->postJson('/api/orders', $this->orderPayload($product));

        $response->assertCreated()
            ->assertJsonPath('order.payment_method', 'cod')
            ->assertJsonPath('order.deposit_amount', 0)
            ->assertJsonPath('order.total', 22000);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 3]);
        $this->assertDatabaseHas('payments', ['method' => 'cod', 'status' => 'cod']);
        $this->assertDatabaseHas('order_items', ['product_id' => $product->id, 'quantity' => 2]);
    }

    public function test_order_is_rejected_when_stock_is_insufficient(): void
    {
        $product = $this->product(1);

        $this->postJson('/api/orders', $this->orderPayload($product))
            ->assertStatus(422);

        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 1]);
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_order_is_rejected_when_honeypot_is_filled(): void
    {
        $product = $this->product(5);

        $this->postJson('/api/orders', $this->orderPayload($product, ['website_url' => 'https://spam.example']))
            ->assertStatus(422)
            ->assertJsonPath('message', 'Impossible d’enregistrer cette commande.');

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 5]);
    }

    public function test_idempotency_key_does_not_create_a_second_order_or_decrement_stock_twice(): void
    {
        $product = $this->product(5);
        $payload = $this->orderPayload($product, ['idempotency_key' => 'same-request-key']);

        $first = $this->postJson('/api/orders', $payload)->assertCreated();
        $second = $this->postJson('/api/orders', $payload)->assertOk();

        $second->assertJsonPath('duplicate', true)
            ->assertJsonPath('order.id', $first->json('order.id'));
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 3]);
    }

    public function test_cancelling_an_order_restores_stock_only_once(): void
    {
        $product = $this->product(5);
        $order = Order::create([
            'reference' => 'DT-TEST-CANCEL',
            'first_name' => 'Awa',
            'last_name' => 'Ndiaye',
            'phone' => '+221771234567',
            'delivery_mode' => 'delivery',
            'address' => 'Dakar',
            'city' => 'Dakar',
            'payment_method' => 'cod',
            'subtotal' => 20000,
            'shipping_fee' => 2000,
            'total' => 22000,
            'deposit_amount' => 0,
            'payment_status' => 'cod_pending',
            'order_status' => 'pending_confirmation',
        ]);
        $order->items()->create(['product_id' => $product->id, 'product_name' => $product->name, 'sku' => $product->sku, 'unit_price' => 10000, 'quantity' => 2, 'line_total' => 20000]);
        $product->decrement('stock', 2);

        $this->patchJson('/api/admin/orders/'.$order->id, ['order_status' => 'cancelled'])
            ->assertStatus(401);

        $this->actingAs($this->admin())->patchJson('/api/admin/orders/'.$order->id, ['order_status' => 'cancelled'])->assertOk();
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 5]);
        $this->assertNotNull($order->fresh()->stock_restored_at);

        $this->actingAs($this->admin())->patchJson('/api/admin/orders/'.$order->id, ['order_status' => 'cancelled'])->assertOk();
        $this->assertDatabaseHas('products', ['id' => $product->id, 'stock' => 5]);
    }

    public function test_cancelled_order_cannot_be_reactivated(): void
    {
        $order = Order::create([
            'reference' => 'DT-TEST-REACTIVATE',
            'first_name' => 'Awa', 'last_name' => 'Ndiaye', 'phone' => '+221771234567',
            'delivery_mode' => 'pickup', 'payment_method' => 'cod', 'subtotal' => 10000,
            'shipping_fee' => 0, 'total' => 10000, 'deposit_amount' => 0,
            'payment_status' => 'cod_pending', 'order_status' => 'cancelled',
        ]);

        $this->actingAs($this->admin())->patchJson('/api/admin/orders/'.$order->id, ['order_status' => 'confirmed'])
            ->assertStatus(422);
    }

    public function test_risky_phone_cannot_use_cash_on_delivery_but_can_use_deposit_payment(): void
    {
        $product = $this->product(5, 10000);
        CustomerPaymentRule::create([
            'phone' => '+221 77 123 45 67',
            'phone_key' => '221771234567',
            'reason' => 'Commande non honorée',
            'requires_deposit' => true,
        ]);

        $this->postJson('/api/orders', $this->orderPayload($product))
            ->assertStatus(422)
            ->assertJsonPath('message', 'Ce numéro doit régler un acompte de 50 % avant la livraison. Choisissez Wave ou Orange Money.');

        $this->postJson('/api/orders', $this->orderPayload($product, [
            'payment_method' => 'wave',
            'idempotency_key' => 'wave-deposit-key',
        ]))->assertCreated()->assertJsonPath('order.deposit_amount', 11000);
    }

    public function test_order_tracking_requires_the_matching_phone_number(): void
    {
        $product = $this->product(5);
        $order = $this->postJson('/api/orders', $this->orderPayload($product))->json('order');

        $this->getJson('/api/orders/'.$order['reference'].'?phone=770000000')
            ->assertNotFound();
        $this->getJson('/api/orders/'.$order['reference'].'?phone=771234567')
            ->assertOk()
            ->assertJsonPath('reference', $order['reference']);
    }

    private function admin()
    {
        return \App\Models\User::factory()->create([
            'email' => 'test-admin-'.str()->random(8).'@example.com',
            'is_admin' => true,
        ]);
    }
}
