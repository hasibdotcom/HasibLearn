import React from 'react';

interface LiveNoticeBannerProps {
  onNavigate?: (screen: any) => void;
}

/**
 * In-app screen banners are intentionally disabled.
 * All live notices are dispatched strictly to the device/OS notification screen via systemNotificationService.
 */
export const LiveNoticeBanner: React.FC<LiveNoticeBannerProps> = () => null;
