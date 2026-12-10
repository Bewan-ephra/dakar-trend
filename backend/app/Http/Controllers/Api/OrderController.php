<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CustomerPaymentRule;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $query = Order::with('payments')->latest();
        if ($request->filled('status')) $query->where('order_status', $request->string('status'));
        return response()->json($query->paginate(min((int) $request->input('per_page', 20), 50)));
    }

    public function customers()
    {
        $customers = Order::query()->where('order_status', '!=', 'cancelled')->latest()->get(['first_name', 'last_name', 'phone', 'email', 'total', 'created_at']);
        $rows = $customers->groupBy(fn ($order) => $this->phoneKey($order->phone))->map(function ($orders) {
            $latest = $orders->first();
            return [
                'name' => trim($latest->first_name.' '.$latest->last_name),
                'email' => $latest->email,
                'phone' => $latest->phone,
                'orders_count' => $orders->count(),
                'spent' => (int) $orders->sum('total'),
                'last_order_at' => $latest->created_at,
            ];
        })->values();
        return response()->json(['data' => $rows]);
    }

    public function dashboard()
    {
        $orders = Order::where('order_status', '!=', 'cancelled');
        $customers = $orders->clone()->get('phone')->map(fn ($order) => $this->phoneKey($order->phone))->unique()->count();
        return response()->json([
            'products_active' => Product::where('is_active', true)->count(),
            'orders_pending' => Order::where('order_status', 'pending_confirmation')->count(),
            'revenue' => (int) $orders->clone()->sum('total'),
            'customers' => $customers,
            'recent_orders' => Order::latest()->take(4)->get(['first_name', 'last_name', 'reference', 'total', 'order_status']),
            'top_products' => Product::withSum('orderItems', 'quantity')->with('category')->orderByDesc('order_items_sum_quantity')->take(4)->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'first_name' => ['required', 'string', 'max:80'], 'last_name' => ['required', 'string', 'max:80'],
            'phone' => ['required', 'string', 'max:30'], 'email' => ['nullable', 'email'],
            'website_url' => ['nullable', 'string', 'max:200'],
            'delivery_mode' => ['required', Rule::in(['delivery', 'pickup'])], 'address' => ['required_if:delivery_mode,delivery', 'nullable', 'string'],
            'city' => ['required_if:delivery_mode,delivery', 'nullable', 'string', 'max:100'],
            'payment_method' => ['required', Rule::in(['cod', 'wave', 'orange'])],
            'items' => ['required', 'array', 'min:1'], 'items.*.product_id' => ['required'], 'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.size' => ['nullable', 'string', 'max:30'], 'items.*.color' => ['nullable', 'string', 'max:50'],
        ]);

        if (! empty($data['website_url'])) abort(422, 'Impossible d’enregistrer cette commande.');

        if (! empty($data['idempotency_key'])) {
            $existing = Order::where('idempotency_key', $data['idempotency_key'])->with('items', 'payments')->first();
            if ($existing) return response()->json(['message' => 'Cette commande a déjà été enregistrée.', 'duplicate' => true, 'order' => $existing], 200);
        }

        if ($data['payment_method'] === 'cod' && CustomerPaymentRule::where('phone_key', $this->phoneKey($data['phone']))->where('requires_deposit', true)->exists()) {
            abort(422, 'Ce numéro doit régler un acompte de 50 % avant la livraison. Choisissez Wave ou Orange Money.');
        }
        $order = DB::transaction(function () use ($data) {
            $lines = [];
            $subtotal = 0;
            foreach ($data['items'] as $item) {
                $product = Product::where(fn ($query) => $query->whereKey($item['product_id'])->orWhere('sku', $item['product_id']))->where('is_active', true)->lockForUpdate()->firstOrFail();
                if ($product->stock < $item['quantity']) abort(422, "Stock insuffisant pour {$product->name}.");
                $lineTotal = $product->price * $item['quantity']; $subtotal += $lineTotal;
                $lines[] = [$product, $item, $lineTotal];
                $product->decrement('stock', $item['quantity']);
            }
            $shipping = $data['delivery_mode'] === 'pickup' || $subtotal >= 50000 ? 0 : 2000;
            $total = $subtotal + $shipping; $deposit = $data['payment_method'] === 'cod' ? 0 : (int) ceil($total / 2);
            $order = Order::create([...$data, 'reference' => 'DT-'.now()->format('Ymd').'-'.strtoupper(str()->random(5)), 'subtotal' => $subtotal, 'shipping_fee' => $shipping, 'total' => $total, 'deposit_amount' => $deposit, 'payment_status' => $data['payment_method'] === 'cod' ? 'cod_pending' : 'pending', 'order_status' => 'pending_confirmation']);
            foreach ($lines as [$product, $item, $lineTotal]) $order->items()->create(['product_id' => $product->id, 'product_name' => $product->name, 'sku' => $product->sku, 'unit_price' => $product->price, 'quantity' => $item['quantity'], 'size' => $item['size'] ?? null, 'color' => $item['color'] ?? null, 'line_total' => $lineTotal]);
            $order->payments()->create(['method' => $data['payment_method'], 'amount' => $deposit, 'status' => $data['payment_method'] === 'cod' ? 'cod' : 'pending', 'notes' => $data['payment_method'] === 'cod' ? 'Paiement à la livraison.' : 'Acompte de 50 % à régler par lien WhatsApp.']);
            return $order->load('items', 'payments');
        });
        return response()->json(['message' => $data['payment_method'] === 'cod' ? 'Commande enregistrée. Paiement à la livraison.' : 'Commande enregistrée. Le lien de paiement de l’acompte sera envoyé par WhatsApp.', 'order' => $order], 201);
    }

    public function show(Request $request, string $reference)
    {
        $order = Order::where('reference', $reference)->firstOrFail();
        $phone = $this->phoneKey((string) $request->query('phone'));
        abort_if($phone === '' || $phone !== $this->phoneKey($order->phone), 404);
        return response()->json($order->load('items'));
    }

    public function update(Request $request, Order $order)
    {
        $data = $request->validate([
            'order_status' => ['sometimes', Rule::in(['pending_confirmation', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])],
            'payment_status' => ['sometimes', Rule::in(['pending', 'link_sent', 'paid', 'failed'])],
            'payment_reference' => ['nullable', 'string', 'max:120'],
            'payment_link' => ['nullable', 'url', 'max:2000'],
        ]);
        $previousStatus = $order->order_status;
        if ($previousStatus === 'cancelled' && ($data['order_status'] ?? null) && $data['order_status'] !== 'cancelled') abort(422, 'Une commande annulée ne peut pas être réactivée. Créez une nouvelle commande.');
        DB::transaction(function () use ($order, $data, $previousStatus) {
            $order->update(collect($data)->only(['order_status', 'payment_status'])->all());
            if (($data['order_status'] ?? null) === 'cancelled' && $previousStatus !== 'cancelled' && ! $order->stock_restored_at) {
                foreach ($order->items()->lockForUpdate()->get() as $item) {
                    if ($item->product_id) Product::whereKey($item->product_id)->lockForUpdate()->increment('stock', $item->quantity);
                }
                $order->update(['stock_restored_at' => now()]);
            }
        });
        if (!empty($data['payment_reference']) || !empty($data['payment_link'])) {
            $payment = $order->payments()->latest()->first();
            $payment?->update([
                'external_reference' => $data['payment_reference'] ?? $payment->external_reference,
                'payment_link' => $data['payment_link'] ?? $payment->payment_link,
                'status' => $data['payment_status'] ?? (!empty($data['payment_link']) ? 'link_sent' : 'paid'),
                'paid_at' => ($data['payment_status'] ?? '') === 'paid' ? now() : $payment->paid_at,
            ]);
        }
        return response()->json($order->fresh()->load('payments'));
    }

    private function phoneKey(string $phone): string
    {
        $key = preg_replace('/\D+/', '', $phone);
        return strlen($key) === 9 ? '221'.$key : $key;
    }
}
