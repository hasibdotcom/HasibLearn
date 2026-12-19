import React from 'react';
import * as LucideIcons from 'lucide-react';

export const SAFE_CMS_ICON_NAMES: string[] = [
  'BookOpen',
  'FileText',
  'Video',
  'Award',
  'Trophy',
  'Sparkles',
  'CheckCircle2',
  'Layers',
  'Briefcase',
  'GraduationCap',
  'Flame',
  'Star',
  'Compass',
  'Clock',
  'HelpCircle',
  'AlertCircle',
  'Shield',
  'Brain',
  'Calendar',
  'Sliders',
  'Zap',
  'Bookmark',
  'Hash',
  'Users',
  'Target',
  'TrendingUp',
  'Folder',
  'FileCheck',
  'PenTool',
  'Calculator',
  'Globe',
  'Activity',
  'Lightbulb',
  'ListTree',
  'ListChecks',
  'Crown',
];

interface DynamicCmsIconProps {
  iconName?: string;
  defaultIcon?: React.ElementType;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | string;
  color?: string;
}

const SIZE_MAP: Record<string, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

const COLOR_MAP: Record<string, string> = {
  blue: 'text-blue-600 dark:text-blue-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  purple: 'text-purple-600 dark:text-purple-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  default: '',
};

export const DynamicCmsIcon: React.FC<DynamicCmsIconProps> = ({
  iconName,
  defaultIcon: DefaultIcon,
  className = 'w-4 h-4',
  size,
  color,
}) => {
  const sizeClass = size && SIZE_MAP[size] ? SIZE_MAP[size] : '';
  const colorClass = color && COLOR_MAP[color] ? COLOR_MAP[color] : '';
  const finalClass = `${sizeClass ? sizeClass : className} ${colorClass}`.trim();
  const customStyle: React.CSSProperties =
    color && color.startsWith('#') ? { color } : {};

  if (
    iconName &&
    iconName !== 'none' &&
    Object.prototype.hasOwnProperty.call(LucideIcons, iconName)
  ) {
    const IconComponent = (LucideIcons as Record<string, any>)[iconName];
    const isValidReactComponent =
      typeof IconComponent === 'function' ||
      (typeof IconComponent === 'object' &&
        IconComponent !== null &&
        '$$typeof' in IconComponent);
    if (isValidReactComponent) {
      return <IconComponent className={finalClass} style={customStyle} />;
    }
  }

  if (DefaultIcon) {
    return <DefaultIcon className={finalClass} style={customStyle} />;
  }

  return <LucideIcons.Sparkles className={finalClass} style={customStyle} />;
};
