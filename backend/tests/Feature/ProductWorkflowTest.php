<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_creation_generates_a_unique_sku_when_sku_is_omitted(): void
    {
        $category = Category::create(['name' => 'Chaussures', 'slug' => 'chaussures']);
        $admin = \App\Models\User::factory()->create(['is_admin' => true]);
        $payload = [
            'category_id' => $category->id,
            'name' => 'Basket Dakar',
            'price' => 25000,
            'stock' => 4,
            'description' => 'Produit de test',
            'gallery' => [],
            'colors' => [],
            'sizes' => [],
            'is_flash' => false,
            'is_active' => true,
        ];

        $first = $this->actingAs($admin)->postJson('/api/admin/products', $payload)->assertCreated();
        $second = $this->actingAs($admin)->postJson('/api/admin/products', [
            ...$payload,
            'name' => 'Basket Dakar 2',
        ])->assertCreated();

        $firstSku = $first->json('sku');
        $secondSku = $second->json('sku');
        $this->assertMatchesRegularExpression('/^CHAUSSURES-\d{6}$/', $firstSku);
        $this->assertNotSame($firstSku, $secondSku);
        $this->assertDatabaseCount('products', 2);
    }

    public function test_existing_sku_can_be_updated_without_being_rejected_as_duplicate(): void
    {
        $category = Category::create(['name' => 'Bijoux', 'slug' => 'bijoux']);
        $product = Product::create([
            'category_id' => $category->id,
            'sku' => 'BIJOUX-000001',
            'name' => 'Bracelet test',
            'slug' => 'bracelet-test',
            'price' => 10000,
            'stock' => 2,
            'gallery' => [],
            'colors' => [],
            'sizes' => [],
        ]);
        $admin = \App\Models\User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)->patchJson('/api/admin/products/'.$product->id, [
            'category_id' => $category->id,
            'sku' => 'BIJOUX-000001',
            'name' => 'Bracelet test modifié',
            'price' => 12000,
            'stock' => 2,
            'gallery' => [],
            'colors' => [],
            'sizes' => [],
            'is_flash' => false,
            'is_active' => true,
        ])->assertOk()->assertJsonPath('sku', 'BIJOUX-000001');
    }
}
