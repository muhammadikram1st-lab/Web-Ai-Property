<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ModelTrainingRun extends Model
{
    protected $fillable = [
        'version_tag',
        'triggered_by',
        'base_sample_count',
        'added_verified_count',
        'old_r2',
        'new_r2',
        'old_mape',
        'new_mape',
        'artifact_path',
        'snapshot_path',
        'status',
        'notes',
    ];

    protected $casts = [
        'old_r2' => 'float',
        'new_r2' => 'float',
        'old_mape' => 'float',
        'new_mape' => 'float',
    ];

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }
}
