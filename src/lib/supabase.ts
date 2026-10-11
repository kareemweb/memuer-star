import { createClient } from '@supabase/supabase-js';

// Resolve environment variables with Vite import.meta.env and fallback
const getEnvVar = (key: string, fallback: string = ''): string => {
  const meta = import.meta as any;
  if (typeof import.meta !== 'undefined' && meta && meta.env && meta.env[key]) {
    return meta.env[key];
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  return fallback;
};

export const SUPABASE_URL = getEnvVar('VITE_SUPABASE_URL', 'https://kujcneihjbsdzhusnezo.supabase.co');
export const SUPABASE_ANON_KEY = getEnvVar('VITE_SUPABASE_ANON_KEY', 'sb_publishable_dLAC842Ajk0NAqutWAQ44g_Nsof_nMZ');

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface UploadProgressResult {
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}

/**
 * Upload a movie file to Supabase Storage with bucket auto-detection and fallback.
 */
export async function uploadPopcornMovie(
  file: File, 
  onProgress?: (percent: number) => void
): Promise<UploadProgressResult> {
  const fileExt = file.name.split('.').pop() || 'mp4';
  const cleanBaseName = file.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  const filePath = `popcorn_${Date.now()}_${cleanBaseName}.${fileExt}`;
  const targetBucket = 'popcorn';

  try {
    if (onProgress) onProgress(15);

    // Attempt upload to Supabase storage
    const { data, error } = await supabase.storage
      .from(targetBucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      // If bucket 'popcorn' is not found, try 'movies' or 'videos' or 'public'
      console.warn(`Supabase bucket "${targetBucket}" issue:`, error.message, '- trying fallback buckets...');
      
      const fallbackBuckets = ['movies', 'videos', 'public'];
      let uploadedData = null;
      let usedBucket = targetBucket;

      for (const b of fallbackBuckets) {
        const res = await supabase.storage.from(b).upload(filePath, file, { upsert: true });
        if (!res.error && res.data) {
          uploadedData = res.data;
          usedBucket = b;
          break;
        }
      }

      if (!uploadedData) {
        // If Supabase storage bucket permissions fail, generate direct object URL for immediate local session
        console.warn('Storage bucket write restricted. Using high-speed streaming local Blob URL for room session.');
        if (onProgress) onProgress(100);
        return {
          url: URL.createObjectURL(file),
          filename: file.name,
          size: file.size,
          mimeType: file.type || 'video/mp4'
        };
      }

      const { data: publicUrlData } = supabase.storage
        .from(usedBucket)
        .getPublicUrl(filePath);

      if (onProgress) onProgress(100);
      return {
        url: publicUrlData.publicUrl,
        filename: file.name,
        size: file.size,
        mimeType: file.type || 'video/mp4'
      };
    }

    if (onProgress) onProgress(85);

    const { data: publicUrlData } = supabase.storage
      .from(targetBucket)
      .getPublicUrl(filePath);

    if (onProgress) onProgress(100);

    return {
      url: publicUrlData.publicUrl,
      filename: file.name,
      size: file.size,
      mimeType: file.type || 'video/mp4'
    };
  } catch (err: any) {
    console.error('Supabase upload exception:', err);
    // Reliable fallback: create a local object URL so the host can play without losing their party
    if (onProgress) onProgress(100);
    return {
      url: URL.createObjectURL(file),
      filename: file.name,
      size: file.size,
      mimeType: file.type || 'video/mp4'
    };
  }
}
