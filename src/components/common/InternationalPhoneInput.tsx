import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CountryCode } from 'libphonenumber-js';
import { Search, ChevronDown, Check, X, Phone } from 'lucide-react';
import { getAllCountries, CountryInfo } from '../../services/phoneUtils';
import { AutoPositionPopover } from './AutoPositionPopover';

interface InternationalPhoneInputProps {
  phone: string;
  onChangePhone: (value: string) => void;
  selectedCountry: CountryCode;
  onSelectCountry: (country: CountryCode) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string | null;
  id?: string;
  className?: string;
}

export const InternationalPhoneInput: React.FC<InternationalPhoneInputProps> = ({
  phone,
  onChangePhone,
  selectedCountry,
  onSelectCountry,
  placeholder,
  disabled = false,
  error,
  id = 'intl-phone-input',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const countries = useMemo(() => getAllCountries(), []);

  const currentCountry = useMemo(() => {
    return countries.find((c) => c.code === selectedCountry) || countries[0];
  }, [countries, selectedCountry]);

  // Filter countries by name (English / Bengali), dial code, or ISO code
  const filteredCountries = useMemo(() => {
    if (!searchQuery.trim()) return countries;
    const q = searchQuery.toLowerCase().trim();
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.bnName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.dialCode.replace('+', '').includes(q)
    );
  }, [countries, searchQuery]);

  // Auto focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  const defaultPlaceholder = currentCountry.code === 'BD'
    ? '017XXXXXXXX'
    : currentCountry.example || 'মোবাইল নম্বর লিখুন';

  return (
    <div className={`relative w-full ${className}`}>
      <div
        ref={anchorRef}
        className={`flex items-center rounded-xl border bg-white transition-all shadow-xs ${
          error
            ? 'border-rose-300 ring-2 ring-rose-500/10'
            : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20'
        } ${disabled ? 'opacity-60 pointer-events-none bg-slate-50' : ''}`}
      >
        {/* Country Selector Trigger */}
        <button
          type="button"
          id={`${id}-country-btn`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`নির্বাচিত দেশ: ${currentCountry.name} (${currentCountry.dialCode})`}
          className="flex items-center gap-1.5 px-3 py-2.5 hover:bg-slate-50 rounded-l-xl border-r border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold select-none cursor-pointer transition-colors shrink-0"
        >
          <span className="text-lg leading-none" role="img" aria-label={currentCountry.name}>
            {currentCountry.flag}
          </span>
          <span className="font-mono text-slate-700 font-bold">{currentCountry.dialCode}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-blue-600' : ''
            }`}
          />
        </button>

        {/* Phone Input */}
        <div className="relative flex-1 flex items-center">
          <Phone className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="tel"
            id={id}
            value={phone}
            onChange={(e) => onChangePhone(e.target.value)}
            placeholder={placeholder || defaultPlaceholder}
            disabled={disabled}
            className="w-full pl-9 pr-3.5 py-2.5 bg-transparent text-slate-900 placeholder:text-slate-400 text-sm font-medium outline-none"
            aria-describedby={error ? `${id}-error` : undefined}
          />
          {phone && !disabled && (
            <button
              type="button"
              onClick={() => onChangePhone('')}
              className="mr-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              aria-label="নম্বর মুছুন"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Country Dropdown Popover (Auto-Positions Up/Down Inside Viewport) */}
      <AutoPositionPopover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        anchorRef={anchorRef}
        preferredPlacement="bottom"
        align="left"
        matchAnchorWidth
        minWidth={260}
        maxWidth={384}
        maxHeight={340}
        className="bg-white rounded-2xl border border-slate-200 shadow-xl animate-in fade-in zoom-in-95 duration-150"
        role="listbox"
        ariaLabel="দেশের তালিকা"
      >
        {/* Search Header */}
        <div className="p-2.5 border-b border-slate-100 bg-slate-50/80 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="দেশ বা ডায়াল কোড খুঁজুন (যেমন: BD, 880, India, US)..."
              className="w-full pl-9 pr-8 py-2 bg-white text-xs sm:text-sm font-medium rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Country List */}
        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 divide-y divide-slate-50 p-1">
          {filteredCountries.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              কোনো দেশ খুঁজে পাওয়া যায়নি
            </div>
          ) : (
            filteredCountries.map((country) => {
              const isSelected = country.code === selectedCountry;
              return (
                <button
                  key={country.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectCountry(country.code);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 text-blue-700 font-semibold'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="text-xl shrink-0" role="img" aria-hidden="true">
                      {country.flag}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold truncate flex items-center gap-1.5">
                        <span>{country.name}</span>
                        {country.bnName && country.bnName !== country.name && (
                          <span className="text-[11px] text-slate-400 font-normal truncate">
                            ({country.bnName})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {country.code} • {country.dialCode}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono font-bold text-slate-600">
                      {country.dialCode}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </AutoPositionPopover>
    </div>
  );
};
