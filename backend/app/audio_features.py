"""
Upgraded Pure NumPy + SciPy acoustic feature extractor for Speech Emotion Recognition (SER).

Zero heavy external dependencies (no librosa/numba/llvmlite/ffmpeg required for PCM WAV).
Supports 8/16/24/32-bit PCM WAV, stereo->mono, 16 kHz resample, gentle silence trim,
and extracts ~191 speaker-robust acoustic features:
- 20 MFCCs (mean, std, 10th/90th pct) + 20 Delta MFCCs (mean, std)
- 20 Cepstral-Mean-Normalized (CMN) MFCC std/range summary (helps unseen microphones/voices)
- RMS energy stats, Zero-Crossing Rate (ZCR)
- Spectral Centroid, Bandwidth, Rolloff (85%), Flatness
- Pitch / F0 stats (mean, std, IQR, voiced fraction, + semitone variation relative to speaker median!)
- 8-band Log-Mel energy profile (mean, std)
"""

from __future__ import annotations

import io
import math
import wave
from typing import Any

import numpy as np
from scipy.fft import dct, rfft
from scipy.signal import resample_poly

TARGET_SR = 16000
FRAME_LEN = 512      # 32 ms @ 16 kHz
HOP_LEN = 160        # 10 ms @ 16 kHz
N_FFT = 512
N_MELS = 40
N_MFCC = 20
F_MIN = 50.0
F_MAX = 7600.0


def _hz_to_mel(hz: float) -> float:
    return 2595.0 * math.log10(1.0 + hz / 700.0)


def _mel_to_hz(mel: float) -> float:
    return 700.0 * (10.0 ** (mel / 2595.0) - 1.0)


def _build_mel_filterbank(sr: int = TARGET_SR, n_fft: int = N_FFT, n_mels: int = N_MELS) -> np.ndarray:
    low_mel = _hz_to_mel(F_MIN)
    high_mel = _hz_to_mel(min(F_MAX, sr / 2.0 - 1.0))
    mels = np.linspace(low_mel, high_mel, n_mels + 2)
    hz = np.array([_mel_to_hz(m) for m in mels])
    bins = np.floor((n_fft + 1) * hz / sr).astype(int)
    n_freq = n_fft // 2 + 1
    fb = np.zeros((n_mels, n_freq), dtype=np.float32)
    for m in range(1, n_mels + 1):
        left, center, right = bins[m - 1], bins[m], bins[m + 1]
        if center <= left:
            center = left + 1
        if right <= center:
            right = center + 1
        for k in range(max(0, left), min(center, n_freq)):
            fb[m - 1, k] = (k - left) / max(center - left, 1)
        for k in range(max(0, center), min(right, n_freq)):
            fb[m - 1, k] = (right - k) / max(right - center, 1)
    return fb


MEL_FB = _build_mel_filterbank()
FREQ_BINS = np.fft.rfftfreq(N_FFT, d=1.0 / TARGET_SR).astype(np.float32)
WINDOW = np.hanning(FRAME_LEN).astype(np.float32)


def read_wav_bytes(data: bytes) -> tuple[np.ndarray, int]:
    """Reads PCM WAV bytes safely into mono float32 array in [-1, 1]."""
    with wave.open(io.BytesIO(data), "rb") as wf:
        channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        if sr <= 0 or n_frames <= 0:
            raise ValueError("WAV file contains no audio samples.")
        raw = wf.readframes(n_frames)

    if sampwidth == 1:
        audio = (np.frombuffer(raw, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
    elif sampwidth == 2:
        audio = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    elif sampwidth == 3:
        arr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3)
        signed = (
            arr[:, 0].astype(np.int32)
            | (arr[:, 1].astype(np.int32) << 8)
            | (arr[:, 2].astype(np.int32) << 16)
        )
        signed = np.where(signed & 0x800000, signed - 0x1000000, signed)
        audio = signed.astype(np.float32) / 8388608.0
    elif sampwidth == 4:
        audio = np.frombuffer(raw, dtype="<i4").astype(np.float32) / 2147483648.0
    else:
        raise ValueError(f"Unsupported WAV bit depth ({sampwidth * 8}-bit PCM).")

    if channels > 1:
        audio = audio.reshape(-1, channels).mean(axis=1)
    return audio.astype(np.float32), int(sr)


def preprocess_audio(audio: np.ndarray, sr: int) -> np.ndarray:
    if audio.size == 0:
        raise ValueError("Empty audio signal.")
    audio = audio - float(np.mean(audio))
    if sr != TARGET_SR:
        g = math.gcd(TARGET_SR, sr)
        audio = resample_poly(audio, TARGET_SR // g, sr // g).astype(np.float32)
    max_len = TARGET_SR * 12
    if audio.size > max_len:
        audio = audio[:max_len]
    peak = float(np.max(np.abs(audio)))
    if peak < 1e-4:
        raise ValueError("Audio clip appears to be silent.")
    audio = audio / peak
    mask = np.abs(audio) > 0.03
    if np.any(mask):
        idx = np.where(mask)[0]
        start = max(0, int(idx[0]) - 800)
        end = min(audio.size, int(idx[-1]) + 800)
        if end - start >= FRAME_LEN * 2:
            audio = audio[start:end]
    if audio.size < FRAME_LEN * 2:
        audio = np.pad(audio, (0, FRAME_LEN * 2 - audio.size))
    return audio.astype(np.float32)


def _estimate_pitch_stats(frames: np.ndarray) -> tuple[float, float, float, float, float]:
    """Estimates voiced F0 stats plus gender-independent semitone spread."""
    min_lag = int(TARGET_SR / 450.0)
    max_lag = int(TARGET_SR / 65.0)
    pitches: list[float] = []
    step = max(1, frames.shape[0] // 55)
    for frame in frames[::step]:
        energy = float(np.dot(frame, frame))
        if energy < 0.05:
            continue
        f_centered = frame - float(np.mean(frame))
        corr = np.correlate(f_centered, f_centered, mode="full")[len(f_centered) - 1 :]
        if corr[0] <= 1e-8:
            continue
        corr = corr / corr[0]
        segment = corr[min_lag : min(max_lag, len(corr))]
        if segment.size == 0:
            continue
        peak_idx = int(np.argmax(segment))
        if float(segment[peak_idx]) >= 0.35:
            pitches.append(TARGET_SR / float(min_lag + peak_idx))

    total_checked = max(1, len(frames[::step]))
    voiced_ratio = len(pitches) / total_checked
    if not pitches:
        return 0.0, 0.0, 0.0, 0.0, 0.0
    p_arr = np.array(pitches, dtype=np.float32)
    median_p = max(float(np.median(p_arr)), 1.0)
    semitones = 12.0 * np.log2(np.maximum(p_arr, 1.0) / median_p)
    return (
        float(np.mean(p_arr)),
        float(np.std(p_arr)),
        float(np.percentile(p_arr, 90) - np.percentile(p_arr, 10)),
        float(np.std(semitones)),
        float(voiced_ratio),
    )


def extract_from_array(audio: np.ndarray) -> tuple[np.ndarray, dict[str, Any]]:
    duration_sec = round(float(audio.size) / TARGET_SR, 2)
    pre = np.append(audio[0], audio[1:] - 0.97 * audio[:-1]).astype(np.float32)
    n_frames = 1 + (pre.size - FRAME_LEN) // HOP_LEN
    idx = np.arange(FRAME_LEN)[None, :] + (np.arange(n_frames) * HOP_LEN)[:, None]
    frames = pre[idx] * WINDOW[None, :]
    raw_frames = audio[idx]

    mag = np.abs(rfft(frames, n=N_FFT, axis=1)).astype(np.float32)
    power = (mag ** 2) / N_FFT

    mel_energy = np.maximum(power @ MEL_FB.T, 1e-10)
    log_mel = np.log(mel_energy)
    mfcc = dct(log_mel, type=2, axis=1, norm="ortho")[:, :N_MFCC]
    delta_mfcc = np.diff(mfcc, axis=0) if mfcc.shape[0] > 1 else np.zeros_like(mfcc)

    # Utterance-level Cepstral Mean Normalization (CMN) helps mic & speaker invariance
    mfcc_cmn = mfcc - np.mean(mfcc, axis=0, keepdims=True)
    cmn_iqr = np.percentile(mfcc_cmn, 90, axis=0) - np.percentile(mfcc_cmn, 10, axis=0)

    rms = np.sqrt(np.mean(raw_frames ** 2, axis=1) + 1e-10)
    zcr = np.mean(np.abs(np.diff(np.sign(raw_frames), axis=1)) > 0, axis=1).astype(np.float32)

    mag_sum = np.sum(mag, axis=1, keepdims=True) + 1e-10
    centroid = np.sum(mag * FREQ_BINS[None, :], axis=1) / mag_sum[:, 0]
    bandwidth = np.sqrt(np.sum(mag * ((FREQ_BINS[None, :] - centroid[:, None]) ** 2), axis=1) / mag_sum[:, 0] + 1e-10)
    cumsum_power = np.cumsum(power, axis=1)
    total_power = cumsum_power[:, -1:] + 1e-10
    rolloff = FREQ_BINS[np.argmax(cumsum_power >= 0.85 * total_power, axis=1)]
    flatness = np.exp(np.mean(np.log(power + 1e-10), axis=1)) / (np.mean(power, axis=1) + 1e-10)

    pitch_mean, pitch_std, pitch_range, pitch_semi_std, voiced_ratio = _estimate_pitch_stats(raw_frames)

    parts = [
        np.mean(mfcc, axis=0),
        np.std(mfcc, axis=0),
        np.percentile(mfcc, 10, axis=0),
        np.percentile(mfcc, 90, axis=0),
        np.mean(delta_mfcc, axis=0),
        np.std(delta_mfcc, axis=0),
        cmn_iqr,
        np.array(
            [
                float(np.mean(rms)),
                float(np.std(rms)),
                float(np.max(rms)),
                float(np.percentile(rms, 90) - np.percentile(rms, 10)),
                float(np.mean(zcr)),
                float(np.std(zcr)),
                float(np.mean(centroid)),
                float(np.std(centroid)),
                float(np.mean(bandwidth)),
                float(np.std(bandwidth)),
                float(np.mean(rolloff)),
                float(np.std(rolloff)),
                float(np.mean(flatness)),
                float(np.std(flatness)),
                pitch_mean,
                pitch_std,
                pitch_range,
                pitch_semi_std,
                voiced_ratio,
                duration_sec,
            ],
            dtype=np.float32,
        ),
        np.mean(log_mel.reshape(log_mel.shape[0], 8, -1).mean(axis=2), axis=0),
        np.std(log_mel.reshape(log_mel.shape[0], 8, -1).mean(axis=2), axis=0),
    ]
    vec = np.nan_to_num(np.concatenate(parts).astype(np.float32), nan=0.0, posinf=0.0, neginf=0.0)

    energy_mean = float(np.mean(rms))
    summary = {
        "duration_seconds": duration_sec,
        "pitch_mean_hz": round(pitch_mean, 1) if pitch_mean > 0 else None,
        "pitch_variation_hz": round(pitch_std, 1) if pitch_std > 0 else None,
        "energy_level": "high" if energy_mean >= 0.22 else ("moderate" if energy_mean >= 0.11 else "soft"),
        "voiced_ratio": round(voiced_ratio, 2),
    }
    return vec, summary


def extract_features_and_summary(wav_bytes: bytes) -> tuple[np.ndarray, dict[str, Any]]:
    audio_raw, sr = read_wav_bytes(wav_bytes)
    audio = preprocess_audio(audio_raw, sr)
    return extract_from_array(audio)
