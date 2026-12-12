<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role ?: 'user',
            'avatar_url' => $user->avatar_url,
            'phone_whatsapp' => $user->phone_whatsapp,
            'has_google' => ! empty($user->google_id),
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:180', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
            'phone_whatsapp' => ['nullable', 'string', 'max:30'],
        ], [
            'email.unique' => 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.',
            'password.min' => 'Kata sandi minimal terdiri dari 8 karakter.',
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'role' => 'user',
            'phone_whatsapp' => isset($validated['phone_whatsapp']) ? trim($validated['phone_whatsapp']) : null,
            'password' => Hash::make($validated['password']),
            'email_verified_at' => now(),
        ]);

        $token = $user->createToken('web-auth')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Pendaftaran akun berhasil.',
            'data' => [
                'token' => $token,
                'user' => $this->formatUser($user),
            ],
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower(trim($validated['email'])))->first();

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau kata sandi tidak sesuai.',
            ], 422);
        }

        if (empty($user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun ini terdaftar menggunakan Google. Silakan gunakan tombol Masuk dengan Google.',
            ], 422);
        }

        if (! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau kata sandi tidak sesuai.',
            ], 422);
        }

        $token = $user->createToken('web-auth')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil masuk.',
            'data' => [
                'token' => $token,
                'user' => $this->formatUser($user),
            ],
        ]);
    }

    public function googleLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'credential' => ['required', 'string'],
        ]);

        $caBundle = storage_path('certs/cacert.pem');
        $sslVerify = (ini_get('curl.cainfo') || ini_get('openssl.cafile'))
            ? true
            : (is_file($caBundle) ? $caBundle : ! app()->environment('local'));

        try {
            $verifyRes = Http::withOptions(['verify' => $sslVerify])
                ->timeout(10)
                ->get('https://oauth2.googleapis.com/tokeninfo', [
                    'id_token' => $validated['credential'],
                ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menghubungi server verifikasi Google. Periksa koneksi internet Anda.',
            ], 502);
        }

        if (! $verifyRes->ok()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Token autentikasi Google tidak valid atau telah kedaluwarsa.',
            ], 422);
        }

        $payload = $verifyRes->json();
        $expectedClientId = config('services.google.client_id');

        if (! empty($expectedClientId) && ($payload['aud'] ?? null) !== $expectedClientId) {
            return response()->json([
                'status' => 'error',
                'message' => 'Kredensial Google Client ID tidak cocok dengan konfigurasi aplikasi.',
            ], 422);
        }

        $emailVerified = filter_var($payload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $email = isset($payload['email']) ? strtolower(trim($payload['email'])) : null;
        $googleId = $payload['sub'] ?? null;

        if (! $email || ! $googleId || ! $emailVerified) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun Google harus memiliki alamat email terverifikasi.',
            ], 422);
        }

        $name = trim($payload['name'] ?? explode('@', $email)[0]);
        $picture = $payload['picture'] ?? null;

        $user = User::where('google_id', $googleId)
            ->orWhere('email', $email)
            ->first();

        if ($user) {
            $user->google_id = $user->google_id ?: $googleId;
            if ($picture) {
                $user->avatar_url = $picture;
            }
            if (! $user->email_verified_at) {
                $user->email_verified_at = now();
            }
            $user->save();
        } else {
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'role' => 'user',
                'google_id' => $googleId,
                'avatar_url' => $picture,
                'password' => null,
                'email_verified_at' => now(),
            ]);
        }

        $token = $user->createToken('google-web-auth')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Berhasil masuk dengan akun Google.',
            'data' => [
                'token' => $token,
                'user' => $this->formatUser($user),
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => [
                'user' => $this->formatUser($request->user()),
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'phone_whatsapp' => ['nullable', 'string', 'max:30'],
        ]);

        $user = $request->user();
        $user->update([
            'name' => trim($validated['name']),
            'phone_whatsapp' => isset($validated['phone_whatsapp']) ? trim($validated['phone_whatsapp']) : null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Profil akun berhasil diperbarui.',
            'data' => [
                'user' => $this->formatUser($user),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Sesi akun telah diakhiri.',
        ]);
    }
}
