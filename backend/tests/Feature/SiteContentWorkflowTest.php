<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\SiteContent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SiteContentWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_save_a_section_with_selected_products(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $category = Category::create(['name' => 'Vêtements', 'slug' => 'vetements']);
        $product = Product::create([
            'category_id' => $category->id,
            'sku' => 'TEST-SECTION-1',
            'name' => 'Produit sélectionné',
            'slug' => 'produit-selectionne',
            'price' => 10000,
            'stock' => 5,
            'gallery' => [],
            'colors' => [],
            'sizes' => [],
            'is_active' => true,
        ]);

        $this->actingAs($admin)->putJson('/api/admin/site-content', [
            'hero_title' => 'Accueil',
            'hero_copy' => 'Texte',
            'hero_image' => '',
            'flash_title' => 'Flash',
            'flash_copy' => 'Texte flash',
            'flash_image' => '',
            'sections' => [[
                'title' => 'Sélection de la semaine',
                'image' => '',
                'product_ids' => [$product->sku],
            ]],
        ])->assertOk()->assertJsonPath('sections.0.product_ids.0', $product->sku);

        $this->assertSame([$product->sku], SiteContent::firstOrFail()->sections[0]['product_ids']);
    }
}
