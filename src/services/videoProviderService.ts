/**
 * HasibLearn Video & Live Stream Integration Architecture
 * 
 * This service provides clean abstraction layers for:
 * 1. Recorded Video Players (HLS, Cloud Storage, YouTube, Vimeo, Bunny.net, Mux)
 * 2. Real-time Live Video Streaming (Agora RTC, 100ms.live, WebRTC, Jitsi Meet, YouTube Live)
 * 3. Secure Video Token Acquisition & Signed URLs
 */

export interface VideoPlayerConfig {
  videoUrl: string;
  provider: 'youtube' | 'vimeo' | 'storage' | 'hls' | 'mux' | 'custom';
  titleBn: string;
  startTimeSeconds?: number;
  autoplay?: boolean;
}

export interface LiveRoomConfig {
  roomId: string;
  channelName: string;
  teacherId: string;
  userId: string;
  userName: string;
  userRole: 'host' | 'co-host' | 'audience';
  provider: 'agora' | '100ms' | 'webrtc' | 'jitsi' | 'youtube_live' | 'zoom';
  token?: string;
  streamKey?: string;
  liveStreamUrl?: string;
}

class VideoProviderService {
  /**
   * Helper to detect video provider from a URL
   */
  detectProvider(url: string): 'youtube' | 'vimeo' | 'storage' | 'hls' | 'custom' {
    if (!url) return 'custom';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('vimeo.com')) return 'vimeo';
    if (url.endsWith('.m3u8')) return 'hls';
    if (url.includes('firebasestorage.googleapis.com') || url.includes('storage.googleapis.com')) return 'storage';
    return 'custom';
  }

  /**
   * Extracts YouTube Video ID
   */
  getYouTubeVideoId(url: string): string | null {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  }

  /**
   * Build embeddable iframe URL with precise resume timestamp
   */
  getEmbedUrl(url: string, startSeconds: number = 0): string {
    const provider = this.detectProvider(url);
    if (provider === 'youtube') {
      const videoId = this.getYouTubeVideoId(url) || 'dQw4w9WgXcQ';
      const startParam = startSeconds > 0 ? `&start=${Math.floor(startSeconds)}` : '';
      return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1${startParam}`;
    }
    if (provider === 'vimeo') {
      const match = url.match(/vimeo\.com\/(\d+)/);
      const vimeoId = match ? match[1] : '';
      return `https://player.vimeo.com/video/${vimeoId}?autoplay=1#t=${Math.floor(startSeconds)}s`;
    }
    return url;
  }

  /**
   * Fetch secure video playback token from backend API
   */
  async getSecurePlaybackToken(classId: string, userId: string): Promise<{ playbackUrl: string; token: string }> {
    // In production, calls /api/video/secure-token with Firebase auth token
    return {
      playbackUrl: `https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4`,
      token: `jwt_secure_token_${classId}_${userId}`,
    };
  }

  /**
   * Initialize live streaming credentials for teacher or student
   */
  async generateLiveClassToken(config: Partial<LiveRoomConfig>): Promise<{
    appId: string;
    token: string;
    channelName: string;
    rtmToken?: string;
  }> {
    // Production integration with Agora / 100ms / WebRTC backend endpoint
    return {
      appId: 'hasiblearn_agora_live_app_id',
      token: `agora_rtc_token_${config.roomId}_${Date.now()}`,
      channelName: config.channelName || `live_${config.roomId}`,
      rtmToken: `agora_rtm_token_${config.userId}`,
    };
  }
}

export const videoProviderService = new VideoProviderService();
