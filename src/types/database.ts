export type TrackRole =
  | 'voz_principal'
  | 'backing_vocals'
  | 'instrumental'
  | 'vocais_completos'
  | 'outro';

export type SeparationJobStatus =
  | 'not_configured'
  | 'uploading'
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface SongGuide {
  id: string;
  song_id: string;
  name: string;
  track_role?: TrackRole | null;
  audio_path: string;
  audio_filename: string;
  sort_order: number;
  created_at: string;
}

export interface Song {
  id: string;
  title: string;
  artist_or_version: string | null;
  original_key: string | null;
  bpm: number | null;
  duration_seconds: number | null;
  lyrics: string | null;
  main_audio_path: string | null;
  main_audio_filename: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SeparationJob {
  id: string;
  song_id: string;
  source_audio_path: string;
  provider: string | null;
  external_job_id: string | null;
  status: SeparationJobStatus;
  error_message: string | null;
  result_summary: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SongWithGuides extends Song {
  song_guides: SongGuide[];
}
