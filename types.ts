
export enum AppStatus {
  IDLE = 'IDLE',
  FETCHING = 'FETCHING',
  DOWNLOADING = 'DOWNLOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export enum VideoQuality {
  P720 = '720p',
  P1080 = '1080p'
}

export interface ReelMetadata {
  title: string;
  thumbnail: string;
  duration: string;
  creator: string;
  videoUrl: string;
}

export interface DownloadProgress {
  percentage: number;
  loaded: number;
  total: number;
}
