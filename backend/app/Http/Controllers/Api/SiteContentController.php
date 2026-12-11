<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteContent;
use Illuminate\Http\Request;

class SiteContentController extends Controller
{
    public function show()
    {
        return response()->json($this->content());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'hero_title' => ['required', 'string', 'max:255'],
            'hero_copy' => ['nullable', 'string'],
            'hero_image' => ['nullable', 'string', 'max:1000'],
            'flash_title' => ['required', 'string', 'max:255'],
            'flash_copy' => ['nullable', 'string'],
            'flash_image' => ['nullable', 'string', 'max:1000'],
            'sections' => ['required', 'array', 'max:30'],
            'sections.*.title' => ['required', 'string', 'max:120'],
            'sections.*.image' => ['nullable', 'string', 'max:1000'],
            'sections.*.product_ids' => ['nullable', 'array', 'max:100'],
            'sections.*.product_ids.*' => ['string', 'max:80'],
        ]);

        $content = SiteContent::query()->first() ?? new SiteContent(['id' => 1]);
        $content->fill($data);
        $content->save();

        return response()->json($content->fresh());
    }

    private function content(): SiteContent
    {
        return SiteContent::query()->firstOrCreate(
            ['id' => 1],
            [
                'hero_title' => 'Le style qui arrive avant toi.',
                'hero_copy' => 'Nouveaux looks, prix doux. Jusqu’à -50% sur une sélection qui part vite.',
                'hero_image' => 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1600&q=90&auto=format&fit=crop',
                'flash_title' => 'Flash Week — jusqu’à -50%',
                'flash_copy' => 'Des pièces repérées, des quantités limitées et la livraison à Dakar dès 2 000 FCFA.',
                'flash_image' => 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1600&q=90&auto=format&fit=crop',
                'sections' => [
                    ['title' => 'Ventes flash', 'image' => '', 'product_ids' => []],
                    ['title' => 'Nouveautés', 'image' => '', 'product_ids' => []],
                    ['title' => 'Meilleures ventes', 'image' => '', 'product_ids' => []],
                    ['title' => 'Bons plans à petit prix', 'image' => '', 'product_ids' => []],
                ],
            ]
        );
    }
}
