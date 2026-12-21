import React, { useState } from 'react';
import { Edit2, Eye, EyeOff, Trash2, Copy, RotateCcw } from 'lucide-react';
import { useAdminEdit } from '../../context/AdminEditContext';
import { CmsElementConfig, CmsContentType } from '../../types/cms';
import { cmsService } from '../../services/cmsService';

interface EditableElementProps {
  elementKey: string;
  titleBn?: string;
  type?: CmsContentType;
  initialData?: Partial<CmsElementConfig> & { _isHidden?: boolean };
  children: React.ReactNode;
  className?: string;
  onCustomEdit?: () => void;
  onCustomDelete?: () => void;
  onCustomReorder?: () => void;
  disableDirectClick?: boolean;
}

export const EditableElement: React.FC<EditableElementProps> = ({
  elementKey,
  titleBn,
  type = 'structure',
  initialData,
  children,
  className = '',
  onCustomEdit,
  onCustomDelete,
  onCustomReorder,
  disableDirectClick = false,
}) => {
  const {
    isAdmin,
    isEditModeActive,
    selectedElementKey,
    setSelectedElementKey,
    currentPageContext,
    openEditor,
    openDeleteModal,
    triggerRefresh,
  } = useAdminEdit();

  const [isProcessing, setIsProcessing] = useState(false);

  const customStyle: React.CSSProperties = {};
  if (initialData?.metadata?.customBg) {
    customStyle.backgroundColor = initialData.metadata.customBg;
  }
  if (initialData?.metadata?.customTextColor) {
    customStyle.color = initialData.metadata.customTextColor;
  }

  const customFontSizeMap: Record<string, string> = {
    xs: '12px',
    sm: '13.5px',
    md: '15px',
    lg: '17px',
  };
  if (initialData?.metadata?.customFontSize && customFontSizeMap[initialData.metadata.customFontSize]) {
    customStyle.fontSize = customFontSizeMap[initialData.metadata.customFontSize];
  }

  const formatSizeClass =
    initialData?.metadata?.formatSize === 'compact'
      ? 'text-[13px] [&>*]:leading-snug'
      : initialData?.metadata?.formatSize === 'large'
        ? 'text-[16px] p-1'
        : '';

  // If not admin or edit mode is off, render standard view (or null if hidden)
  if (!isAdmin || !isEditModeActive) {
    if (initialData?.visibility === false || initialData?._isHidden) {
      return null;
    }
    if (Object.keys(customStyle).length > 0 || formatSizeClass) {
      return (
        <div style={customStyle} className={`${formatSizeClass} ${className}`.trim()}>
          {children}
        </div>
      );
    }
    return <>{children}</>;
  }

  const isHidden = initialData?.visibility === false || Boolean(initialData?._isHidden);
  const isSelected = selectedElementKey === elementKey;

  const currentElementData: CmsElementConfig = {
    id: initialData?.id || `elem_${elementKey}`,
    pageKey: currentPageContext.pageKey,
    elementKey,
    type,
    titleBn: titleBn || initialData?.titleBn || elementKey,
    visibility: !isHidden,
    order: initialData?.order ?? 1,
    ...initialData,
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCustomEdit) {
      onCustomEdit();
    } else {
      openEditor(currentElementData);
    }
  };

  const handleContainerClick = (e: React.MouseEvent) => {
    if (disableDirectClick) return;
    e.stopPropagation();
    if (!isSelected) {
      setSelectedElementKey(elementKey);
      return;
    }
    handleEditClick(e);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCustomDelete) {
      onCustomDelete();
    } else {
      openDeleteModal(currentElementData);
    }
  };

  const handleDuplicateClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const dup = await cmsService.duplicateElement(currentElementData, currentPageContext);
      if (dup) {
        triggerRefresh();
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleVisibility = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      await cmsService.toggleVisibility(currentElementData, currentPageContext);
      triggerRefresh();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestoreDefault = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      await cmsService.restoreElementDefault(currentElementData.id, currentPageContext.pageKey);
      triggerRefresh();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      onClick={handleContainerClick}
      style={customStyle}
      className={`relative rounded-xl transition-all cursor-pointer ${formatSizeClass} ${
        isSelected
          ? isHidden
            ? 'border-2 border-dashed border-amber-500 bg-amber-50/20 opacity-80 p-1 z-20'
            : 'border-2 border-dashed border-blue-500 bg-blue-50/10 p-1 z-20 shadow-sm shadow-blue-500/15'
          : isHidden
            ? 'border border-dashed border-amber-400/70 opacity-60'
            : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-400/50 hover:outline-offset-2'
      } ${className}`}
      title={
        isSelected
          ? `"${titleBn || elementKey}" — এডিট বাটনে চাপ দিন`
          : `ট্যাপ করে "${titleBn || elementKey}" নির্বাচন করুন`
      }
    >
      {/* Show compact single-element action bar ONLY when this specific element is selected */}
      {isSelected && (
        <div className="absolute -top-3.5 right-1.5 max-w-[calc(100%-0.5rem)] overflow-x-auto no-scrollbar z-30 flex items-center gap-1 bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-800 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-md shadow-blue-500/30 select-none">
          {isHidden && (
            <span className="bg-amber-500 text-white text-[9px] px-1 rounded-sm mr-0.5">
              লুকানো
            </span>
          )}

          <button
            type="button"
            className="flex items-center gap-0.5 hover:text-blue-200 cursor-pointer whitespace-nowrap"
            onClick={handleEditClick}
            title="এডিট করুন"
          >
            <Edit2 className="w-2.5 h-2.5 stroke-[2.4]" />
            <span>এডিট</span>
          </button>

          <button
            type="button"
            className="pl-1 border-l border-white/30 hover:text-emerald-200 cursor-pointer"
            onClick={handleDuplicateClick}
            title="ডুপ্লিকেট করুন"
          >
            <Copy className="w-2.5 h-2.5" />
          </button>

          <button
            type="button"
            className="pl-1 border-l border-white/30 hover:text-amber-200 cursor-pointer"
            onClick={handleToggleVisibility}
            title={isHidden ? 'দৃশ্যমান করুন (Show)' : 'লুকিয়ে রাখুন (Hide)'}
          >
            {isHidden ? <Eye className="w-2.5 h-2.5 text-amber-300" /> : <EyeOff className="w-2.5 h-2.5" />}
          </button>

          <button
            type="button"
            className="pl-1 border-l border-white/30 hover:text-rose-200 cursor-pointer"
            onClick={handleDeleteClick}
            title="মুছে ফেলুন"
          >
            <Trash2 className="w-2.5 h-2.5" />
          </button>

          {initialData?.id && (
            <button
              type="button"
              className="pl-1 border-l border-white/30 hover:text-cyan-200 cursor-pointer"
              onClick={handleRestoreDefault}
              title="ডিফল্টে রিসেট করুন"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      )}

      {children}
    </div>
  );
};
